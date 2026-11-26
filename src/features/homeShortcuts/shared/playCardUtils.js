export function textElement(tag, className, value) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = value;
  return element;
}
export function action(button, label, primary = false) {
  if (!button) return null;
  button.className = 'play-card__button' + (primary ? ' play-card__button--primary' : '');
  button.replaceChildren(document.createTextNode(label));
  return button;
}

export function actionWithValue(button, label, value, primary = false) {
  if (!button) return null;
  button.className = 'play-card__button play-card__button--with-value' + (primary ? ' play-card__button--primary' : '');
  button.replaceChildren(textElement('span', 'play-card__button-label', label));
  if (value) button.append(textElement('strong', 'play-card__button-value', value));
  return button;
}

export function appendDamageTypeLabel(button, damageType) {
  if (!button || !damageType) return button;
  button.append(textElement('small', 'play-card__button-damage-type', damageType));
  button.setAttribute('aria-label', `${button.getAttribute('aria-label') || button.textContent.trim()} · danno ${damageType}`);
  return button;
}

const savingThrowShortLabels = { str: 'FOR', dex: 'DES', con: 'COS', int: 'INT', wis: 'SAG', cha: 'CAR' };

export function savingThrowInfo(ability) {
  const value = savingThrowShortLabels[ability];
  if (!value) return null;
  const info = document.createElement('span');
  info.className = 'play-card__saving-throw';
  info.setAttribute('aria-label', `Tiro salvezza ${value}`);
  info.append(textElement('small', 'play-card__saving-throw-label', 'TS'), textElement('strong', 'play-card__saving-throw-value', value));
  return info;
}

export function weaponFact(label, value) {
  if (!value) return null;
  const fact = document.createElement('span');
  fact.className = 'play-card__weapon-fact';
  fact.append(textElement('small', 'play-card__weapon-fact-label', label), textElement('strong', 'play-card__weapon-fact-value', value));
  return fact;
}

export function detailSurface(header, content, { spellId, itemId, customAttackIndex, label } = {}) {
  if (!spellId && !itemId && customAttackIndex === undefined) return null;
  const surface = document.createElement('button');
  surface.type = 'button';
  surface.className = 'play-card__surface';
  if (spellId) surface.dataset.spellQuickOpen = spellId;
  if (itemId) surface.dataset.itemPreview = itemId;
  if (customAttackIndex !== undefined) surface.dataset.customAttackPreview = customAttackIndex;
  surface.setAttribute('aria-label', label);
  surface.append(header, content);
  return surface;
}

