// PC-PTSD-5, Prins et al. (2015), National Center for PTSD. Public domain.
// Nothing is submitted. Rebuild the controls at each step so the browser
// never needs to keep a previous selection in a hidden field.
(() => {
  'use strict';
  const panel = document.getElementById('panel');
  const initial = panel.cloneNode(true);
  const instrument = {
  "intro": "Sometimes things happen to people that are unusually or especially frightening, horrible, or traumatic.  For example:",
  "examples": [
    "a serious accident or fire",
    "a physical or sexual assault or abuse",
    "an earthquake or flood",
    "a war",
    "seeing someone be killed or seriously injured",
    "having a loved one die through homicide or suicide."
  ],
  "gate": "Have you ever experienced this kind of event?",
  "stem": "In the past month, have you...",
  "questions": [
    "Had nightmares about the event(s) or thought about the event(s) when you did not want to?",
    "Tried hard not to think about the event(s) or went out of your way to avoid situations that reminded you of the event(s)?",
    "Been constantly on guard, watchful, or easily startled?",
    "Felt numb or detached from people, activities, or your surroundings?",
    "Felt guilty or unable to stop blaming yourself or others for the event(s) or any problems the event(s) may have caused?"
  ]
};
  const answers = [];
  const find = id => panel.querySelector('#' + id);
  const yes = 'yes';

  function present(content) {
    panel.innerHTML = content;
    const title = panel.querySelector('h2');
    title.focus({preventScroll: true});
    const bounds = panel.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight - 8) {
      panel.scrollIntoView({block: 'start'});
    }
  }

  function clear(focus) {
    answers.length = 0;
    panel.replaceChildren(...initial.cloneNode(true).childNodes);
    find('alternative').hidden = true;
    const start = find('start');
    start.hidden = false;
    start.onclick = () => ask(0);
    if (focus) {
      start.focus({preventScroll: true});
      panel.scrollIntoView({block: 'nearest'});
    }
  }

  function controls(step) {
    find('clear').onclick = () => clear(true);
    find('back').onclick = () => step === 0 ? clear(true) : ask(step - 1);
  }

  const reset = '<button class="text" type="button" id="clear">Clear answers and exit</button>';
  function ask(step) {
    const heading = step ? 'Question ' + step + ' of 5' : 'Opening question';
    const lead = step
      ? '<p class="stem">' + instrument.stem + '</p>'
      : '<p>' + instrument.intro + '</p><ul>' + instrument.examples.map(example => '<li>' + example + '</li>').join('') + '</ul>';
    present('<h2 class="tag" tabindex="-1">' + heading + '</h2>' +
      (step ? '<progress aria-label="Question number" value="' + step + '" max="5"></progress>' : '') +
      lead + '<fieldset><legend>' + (step ? '<span class="sr">' + instrument.stem + ' </span>' + instrument.questions[step - 1] : instrument.gate) +
      '</legend><div class="choices">' + ['yes','no'].map(key =>
        '<label><input autocomplete="off" type="radio" name="choice" value="' + key + '">' +
        (key === yes ? 'Yes' : 'No') + '</label>').join('') + '</div></fieldset>' +
      '<div class="actions"><button type="button" id="back">Back</button>' +
      '<button class="primary" type="button" id="next" disabled>Continue</button></div>' + reset);
    const next = find('next');
    const refresh = () => {
      next.disabled = !answers[step];
      next.textContent = step === 5 || (step === 0 && answers[0] === 'no') ? 'See result' : 'Continue';
    };
    for (const radio of panel.querySelectorAll('input')) {
      radio.checked = answers[step] === radio.value;
      radio.onchange = () => {
        answers[step] = radio.value;
        if (step === 0 && answers[0] !== yes) answers.length = 1;
        refresh();
      };
    }
    refresh();
    next.onclick = () => {
      if (!answers[step]) return;
      if (step === 5 || answers[0] === 'no') result(step);
      else ask(step + 1);
    };
    controls(step);
  }

  function result(step) {
    const total = answers.slice(1).filter(answer => answer === yes).length;
    const review = step ? '<details id="review"><summary>Review your five answers</summary>' +
      '<p>' + instrument.stem + '</p><ol>' + instrument.questions.map((text, index) =>
        '<li>' + text + ' <strong>' + (answers[index+1] === yes ? 'Yes (+1)' : 'No (0)') + '</strong></li>').join('') +
      '</ol></details>' : '';
    present('<h2 tabindex="-1">Your result</h2>' +
      '<p class="result"><strong id="score">' + total + '</strong> out of 5</p>' +
      (step ? '<p>You answered yes to <strong>' + total + ' of the 5</strong> questions about the past month. Each yes counts as one point.</p>' +
        '<p><strong>A score of 3 to 5</strong> suggests possible PTSD. Talk to a GP or qualified mental health professional about an assessment.</p>' +
        '<p><strong>A score of 0 to 2</strong> is below the screening threshold. It cannot rule out PTSD or other difficulties.</p>'
        : '<p>You answered no to the opening question. The self-test ends here with a score of zero. You haven’t answered any questions about symptoms.</p>') +
      '<p><strong>This self-test cannot diagnose PTSD.</strong> Whatever your score, you can ask for support if something is affecting your life.</p>' +
      review + '<div class="actions"><button type="button" id="back">Back</button>' + reset + '</div>');
    controls(step + 1);
  }

  window.addEventListener('pagehide', () => clear(false));
  window.addEventListener('pageshow', event => { if (event.persisted) clear(false); });
  clear(false);
})();
