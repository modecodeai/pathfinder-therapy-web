(() => {
  const status = document.getElementById('ve-copy-status');
  document.querySelectorAll('[data-ve-copy]').forEach((button) => {
    button.hidden = false;
    button.addEventListener('click', async () => {
      const node = document.getElementById(button.dataset.veCopy);
      status.textContent = '';
      if (!node) return;
      try {
        await navigator.clipboard.writeText(node.textContent.trim());
        status.textContent = button.dataset.veCopy === 've-public-link' ? 'Page link copied.' : 'Wording copied.';
      } catch {
        status.textContent = 'Could not copy automatically. You can select and copy the text above.';
      }
    });
  });
})();
