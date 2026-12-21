'use strict';
(() => {
  const bar = $('pcBar'), panel = $('panel');
  const keysButton = bar.querySelector('[data-cmd=keys]');
  const fullButton = bar.querySelector('[data-cmd=full]');
  const host = window.webkit?.messageHandlers?.desktop;
  function refreshPlot() {
    if (paint && $('graph')) xy = plot($('graph'), paint);
  }
  window.addEventListener('resize', refreshPlot);
  function toggleKeys() {
    const wide = panel.classList.toggle('wide');
    keysButton.setAttribute('aria-expanded', String(!wide));
    keysButton.querySelector('span').textContent = wide ? 'Pokaż klawiaturę' : 'Ukryj klawiaturę';
    refreshPlot();
  }
  window.trenerFullscreen = active => {
    fullButton.querySelector('span').textContent = active ? 'Wróć do okna' : 'Pełny ekran';
  };
  document.addEventListener('fullscreenchange', () => window.trenerFullscreen(!!document.fullscreenElement));
  async function toggleFull() {
    if (host) return host.postMessage('fullscreen');
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      fullButton.querySelector('span').textContent = 'Naciśnij F11';
    }
  }
  function command(id) {
    if (id === 'keys') toggleKeys();
    else if (id === 'full') toggleFull();
    else act(id);
  }
  bar.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    e.stopPropagation();
    command(button.dataset.cmd);
    button.blur();
  });
  document.addEventListener('keydown', e => {
    if ($('files').open || $('selector').open) return;
    const editingText = e.target.tagName === 'TEXTAREA';
    if (e.altKey || e.metaKey) return;
    let id;
    if (e.ctrlKey) {
      if (e.key === 'Enter') id = 'store';
    } else if (e.key === 'F9') id = 'keys';
    else if (e.key === 'F10') id = 'start';
    else if (e.key === 'F11' && host) id = 'full';
    else if (e.key === 'Pause' || (e.key === ' ' && !editingText)) id = 'stop';
    else if (!editingText && e.key.toLowerCase() === 't') id = 'confirm';
    if (!id) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) command(id);
  }, true);
  // W edytorze DIN można od razu pisać na klawiaturze komputera.
  new MutationObserver(() => {
    const editor = $('editor');
    if (editor && document.activeElement !== editor) editor.focus({preventScroll:true});
  }).observe($('work'), {childList:true});
})();
