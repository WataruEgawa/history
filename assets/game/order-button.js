// The historical portrait is a still command button. Each new attempt
// grants one discretionary use, independent of the chapter's scripted cues.
export function orderButton(signal, chief, playing, invoke) {
  const button = document.getElementById('orderButton');
  button.title = chief.name + '「' + chief.order + '」　号令を出す（一戦に一度・Q）';
  button.setAttribute('aria-label', button.title);
  const reset = () => {
    button.disabled = false;
    button.lastElementChild.textContent = '号令';
  };
  reset();
  const issue = () => {
    if (button.disabled || !playing() || document.querySelector('dialog[open]')) return;
    button.disabled = true;
    button.lastElementChild.textContent = '発動済';
    invoke();
  };
  button.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button === 0) issue();
    },
    { signal },
  );
  // Keyboard/assistive clicks have no associated pointerdown.
  button.addEventListener(
    'click',
    (e) => {
      if (e.detail === 0) issue();
    },
    { signal },
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.code === 'KeyQ' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) issue();
    },
    { signal },
  );
  return reset;
}
