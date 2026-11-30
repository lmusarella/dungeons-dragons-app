export function demo(markup = '', className = '') {
  const host = document.createElement('div');
  host.className = ['uikit-demo', className].filter(Boolean).join(' ');
  host.innerHTML = markup;
  return host;
}

export function demoWith(builder, className = '') {
  const host = demo('', className);
  builder(host);
  return host;
}

export function actionButton(label, onClick, className = 'cb__primary') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

/* Collega i pulsanti −/+ di uno stepper statico al suo input numerico. */
export function wireStaticSteppers(root, { button, input, stepOf, container = null }) {
  root.querySelectorAll(button).forEach((control) => control.addEventListener('click', () => {
    const scope = container ? control.closest(container) : control.parentElement;
    const target = scope?.querySelector(input);
    if (!target) return;
    const isInput = target.tagName === 'INPUT';
    const delta = Number(stepOf(control)) || 0;
    const min = isInput && target.min !== '' ? Number(target.min) : 0;
    const max = isInput && target.max !== '' ? Number(target.max) : Infinity;
    const current = Number(isInput ? target.value : target.textContent) || 0;
    const next = Math.min(max, Math.max(min, current + delta));
    if (isInput) target.value = String(next);
    else target.textContent = String(next);
  }));
}

/* Rende selezionabili gruppi statici: data-uikit-pick="single|multi", data-uikit-class = classe di stato (default is-active). */
export function wirePickGroups(root) {
  root.querySelectorAll('[data-uikit-pick]').forEach((group) => {
    const single = group.dataset.uikitPick === 'single';
    const stateClass = group.dataset.uikitClass || 'is-active';
    const apply = (node, on) => {
      node.classList.toggle(stateClass, on);
      ['aria-pressed', 'aria-selected', 'aria-checked'].forEach((attribute) => {
        if (node.hasAttribute(attribute)) node.setAttribute(attribute, String(on));
      });
    };
    group.addEventListener('click', (event) => {
      const item = event.target.closest('button');
      if (!item || !group.contains(item) || item.disabled) return;
      if (single) group.querySelectorAll('button').forEach((node) => apply(node, node === item));
      else apply(item, !item.classList.contains(stateClass));
    });
  });
}

export const SAMPLE_CHARACTER = {
  id: 'uikit-sample',
  name: 'Aria Lunargento',
  data: {
    level: 5,
    class_name: 'Druido',
    race: 'Elfo',
    alignment: 'Neutrale buono',
    background: 'Eremita',
    ac: 15,
    speed: 9,
    proficiency_bonus: 3,
    initiative: 2,
    hp: { current: 24, max: 38, temp: 0 },
    hit_dice: { die: 'd8', max: 5, used: 1 },
    abilities: { str: 10, dex: 14, con: 13, int: 12, wis: 18, cha: 10 }
  }
};

export const SAMPLE_WALLET = { pp: 2, gp: 35, sp: 12, cp: 80 };
