#!/usr/bin/env python3
"""Audit an offline Pathfinder CIC Pages deployment. No HTTP requests.

python3 tests/validate-cic.py [cic-out] [--verbose]
"""
import argparse
import datetime
import fnmatch
import json
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote

SITE = "https://pathfindertherapy.org.uk"
HOSTS = {"pathfindertherapy.org.uk", "www.pathfindertherapy.org.uk"}
NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
CSS_URL = re.compile(r"""url\(\s*['"]?([^'"()\s]+)['"]?\s*\)""", re.I)
BLOCKED = re.compile(r"\b(?:noindex|none|nofollow)\b", re.I)


def compact(s):
    return " ".join(s.split())


def canonical(path):
    if path.endswith("/index.html"):
        return path[:-10]
    return path.removesuffix(".html")


class Robots:
    """Keep groups across blank lines and prefer the most specific matching rule."""
    def __init__(self, source):
        self.maps = set()
        self.rules = defaultdict(list)
        agents, had_rule = [], False
        for line in source.splitlines():
            field, _, value = line.split("#", 1)[0].partition(":")
            field, value = field.lower().strip(), value.strip()
            if field == "sitemap":
                self.maps.add(value)
            elif field == "user-agent":
                if had_rule:
                    agents, had_rule = [], False
                agents.append(value.lower())
            elif field in {"allow", "disallow"}:
                had_rule = True
                if not value:
                    continue
                pattern = re.escape(value.removesuffix("$")).replace(r"\*", ".*")
                if value.endswith("$"):
                    pattern += "$"
                for agent in agents:
                    self.rules[agent].append((re.compile(pattern), len(value), field == "allow"))

    def can_fetch(self, agent, url):
        rules = self.rules.get(agent.lower(), self.rules.get("*", []))
        path = urlsplit(url).path
        return max(((length, allow) for pattern, length, allow in rules if pattern.match(path)),
                   default=(0, True))[1]


class Document(HTMLParser):
    def __init__(self, path, source, issue):
        super().__init__()
        self.path = path
        self.refs = []
        self.ids = set()
        self.values = defaultdict(list)
        self.issue = issue
        self.collecting = None
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        line = self.getpos()[0]
        if a.get("id"):
            if a["id"] in self.ids:
                self.issue("duplicate ID", self.path, a["id"])
            self.ids.add(a["id"])
        if tag == "a" and a.get("name"):
            self.ids.add(a["name"])
        if tag == "img" and "alt" not in a:
            self.issue("missing alt", self.path, a.get("src", line))
        if tag in {"title", "h1", "style"} or (tag == "script" and a.get("type") == "application/ld+json"):
            if tag != "title" or not self.collecting:
                self.collecting = tag
                self.text = []
        if tag == "meta":
            key = (a.get("name") or a.get("property", "")).lower()
            val = a.get("content", "")
            if key in {"description", "og:url"}:
                self.values[key].append(compact(val))
            if key in {"robots", "googlebot", "bingbot", "adsbot-google"} and BLOCKED.search(val):
                self.issue("blocked by meta", self.path, val)
            if key in {"og:image", "twitter:image"}:
                self.refs.append(("image", val, line))
        if tag == "link" and "canonical" in a.get("rel", "").lower().split():
            self.values["canonical"].append(a.get("href", ""))
        else:
            for name in ("href", "src", "action", "poster", "data-src"):
                if name in a:
                    self.refs.append((tag, a[name], line))
        for name in ("srcset", "imagesrcset"):
            if name in a and "data:" not in a[name]:
                self.refs.extend((name, s.split()[0], line) for s in a[name].split(",") if s.strip())
        self.refs.extend(("css", url, line) for url in CSS_URL.findall(a.get("style", "")))

    def handle_data(self, data):
        if self.collecting:
            self.text.append(data)

    def handle_endtag(self, tag):
        if tag != self.collecting:
            return
        self.collecting = None
        raw = "".join(self.text)
        if tag == "script":
            try:
                obj = json.loads(raw)
                if not isinstance(obj, (dict, list)):
                    raise ValueError("JSON-LD must be an object or array")
                self.values["ld"].append(obj)
            except ValueError as ex:
                self.issue("cannot parse JSON-LD", self.path, str(ex))
        elif tag == "style":
            self.refs.extend(("css", url, self.getpos()[0]) for url in CSS_URL.findall(raw))
        else:
            self.values[tag].append(compact(raw))


def run(root, verbose):
    errors = defaultdict(list)
    stats = Counter()
    def issue(kind, path, detail=""):
        errors[kind].append(f"{path} {detail}".rstrip())

    files = {"/" + p.relative_to(root).as_posix(): p for p in root.rglob("*") if p.is_file()}
    if not {"/index.html", "/robots.txt", "/sitemap.xml"} <= files.keys():
        sys.exit(f"Missing index, robots or sitemap in {root}")
    pages = {canonical(path): Document(canonical(path), p.read_text(), issue)
             for path, p in files.items() if path.endswith(".html") and path != "/404.html"}
    robots = Robots(files["/robots.txt"].read_text())
    if SITE + "/sitemap.xml" not in robots.maps:
        issue("robots missing sitemap", "/robots.txt")
    if robots.can_fetch("SiteAudit", SITE + "/cdn-cgi/l/email-protection"):
        issue("robots missing general /cdn-cgi/ exclusion", "/robots.txt")
    blocked = []
    if "/_headers" in files:
        selector = ""
        for line in files["/_headers"].read_text().splitlines():
            if line.startswith(("/", "https://")):
                selector = line.strip().removeprefix(SITE)
            if re.match(r"\s*X-Robots-Tag:", line, re.I) and BLOCKED.search(line):
                blocked.append(selector)
    sitemap = ET.parse(files["/sitemap.xml"])
    listed = set()
    for row in sitemap.findall(NS + "url"):
        loc = row.findtext(NS + "loc", "")
        when = row.findtext(NS + "lastmod")
        if when:
            try:
                datetime.datetime.fromisoformat(when.replace("Z", "+00:00"))
            except ValueError:
                issue("invalid lastmod", loc, when)
        if loc in listed:
            issue("duplicate sitemap URL", loc)
        listed.add(loc)
        route = canonical(urlsplit(loc).path)
        if route not in pages or loc != SITE + route:
            issue("noncanonical or unknown sitemap URL", loc)
    values = defaultdict(list)
    graph = defaultdict(set)
    crawled = set()
    def check(origin, refs):
        for tag, ref, line in refs:
            dest = urlsplit(urljoin(SITE + origin, ref))
            if dest.hostname not in HOSTS or dest.scheme not in ("http", "https"):
                continue
            path = unquote(dest.path or "/")
            route = canonical(path)
            stats["refs"] += 1
            if dest.scheme != "https" or dest.hostname != "pathfindertherapy.org.uk":
                issue("mixed host or protocol", origin, ref)
            if route in pages:
                if path != route:
                    stats["redirects"] += 1
                    issue("redirecting internal link", f"{origin}:{line}", ref)
                if tag == "a":
                    graph[origin].add(route)
                    stats["links"] += 1
                frag = unquote(dest.fragment).split(":~:")[0]
                if frag and frag.lower() != "top":
                    stats["fragments"] += 1
                    if frag not in pages[route].ids:
                        issue("broken fragment", f"{origin}:{line}", ref)
            elif tag == "form" and "/functions" + path + ".js" in files:
                stats["functions"] += 1
            elif path not in files:
                issue("missing local target", f"{origin}:{line}", ref)
            elif not robots.can_fetch("Googlebot", SITE + path):
                issue("asset blocked for Google", origin, ref)
            else:
                crawled.add(path)

    for path, doc in pages.items():
        url = SITE + path
        for agent in ("Googlebot", "AdsBot-Google", "Bingbot", "SiteAudit"):
            if not robots.can_fetch(agent, url):
                issue("robots blocks page", path, agent)
        if any(fnmatch.fnmatch(path, s) for s in blocked):
            issue("blocked by X-Robots-Tag", path)
        if doc.values["canonical"] != [url]:
            issue("canonical mismatch", path, doc.values["canonical"])
        if doc.values["og:url"] and doc.values["og:url"] != [url]:
            issue("og:url mismatch", path, doc.values["og:url"])
        if not any(loc in listed for loc in doc.values["canonical"]):
            issue("canonical missing from sitemap", path)
        if not any(canonical(urlsplit(s).path) == path for s in listed):
            issue("page absent from sitemap", path)
        for field in ("title", "h1", "description"):
            entries = doc.values[field]
            if len(entries) != 1 or not entries[0]:
                issue("missing or multiple " + field, path, entries)
            else:
                values[field, entries[0].casefold()].append(path)
        stats["jsonld"] += len(doc.values["ld"])
        if not doc.values["ld"]:
            stats["no_ld"] += 1
            if verbose:
                print("No structured data", path)
        check(path, doc.refs)
    for (field, val), locations in values.items():
        if len(locations) > 1:
            issue("duplicate " + field, ", ".join(locations), val)
    for path, file in files.items():
        if path.endswith(".css"):
            check(path, [("css", url, "css") for url in CSS_URL.findall(file.read_text())])
    visited, pending = set(), {"/"}
    while pending:
        current = pending.pop()
        visited.add(current)
        pending.update(graph[current] - visited)
    for path in sorted(pages.keys() - visited):
        issue("unreachable from homepage", path)
    print(f"{len(pages)} pages, {len(listed)} sitemap URLs, {stats['links']} internal links "
          f"({stats['redirects']} redirecting references), {stats['fragments']} fragments, "
          f"{len(crawled)} distinct assets, {stats['functions']} form targets, "
          f"{stats['jsonld']} JSON-LD blocks ({stats['no_ld']} pages without JSON-LD).")
    for kind, details in sorted(errors.items()):
        print(f"{kind} ({len(details)}):")
        for row in sorted(set(details))[:None if verbose else 6]:
            print("  " + row)
    if not errors:
        print("Offline checks passed.")
    return bool(errors)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("site", type=Path, default=Path(__file__).resolve().parents[1] / "cic-out", nargs="?")
    cli.add_argument("--verbose", "-v", action="store_true")
    opts = cli.parse_args()
    sys.exit(run(opts.site.resolve(), opts.verbose))
