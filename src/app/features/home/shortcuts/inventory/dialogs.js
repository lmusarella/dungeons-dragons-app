import { createToast, openFormModal } from '../../../../shared/ui/components.js';
import { escapeHtml, sanitizeImageUrl } from '../../../../shared/utils/html.js';
import { getCategoryLabel } from './utils.js';

export async function chooseContainerDeleteMode(containerItem, containedItems) {
  const content = document.createElement('div');
  content.className = 'condition-modal__section container-delete-choice';
  content.innerHTML = `
    <p class="muted">Il contenitore “${escapeHtml(containerItem.name)}” contiene ${containedItems.length} ${containedItems.length === 1 ? 'oggetto' : 'oggetti'}, inclusi quelli negli eventuali sotto-contenitori.</p>
    <div class="container-delete-choice__options">
      <label class="condition-modal__item container-delete-choice__card is-selected"><input type="radio" name="container_delete_mode" value="keep" checked /><span class="container-delete-choice__icon" aria-hidden="true">↗</span><span class="condition-modal__item-label"><strong>Conserva il contenuto</strong><small>Gli oggetti resteranno nell’inventario; quelli al primo livello diventeranno sfusi.</small></span></label>
      <label class="condition-modal__item container-delete-choice__card container-delete-choice__card--danger"><input type="radio" name="container_delete_mode" value="delete" /><span class="container-delete-choice__icon" aria-hidden="true">×</span><span class="condition-modal__item-label"><strong>Elimina anche il contenuto</strong><small>Elimina definitivamente tutti gli oggetti e i sotto-contenitori presenti.</small></span></label>
    </div>`;
  const formData = await openFormModal({
    title: 'Elimina contenitore', content, submitLabel: 'Elimina contenitore', cancelLabel: 'Annulla',
    cardClass: 'modal-card--quick-action',
    onOpen: ({ fieldsEl }) => {
      const syncSelection = () => fieldsEl?.querySelectorAll('.condition-modal__item').forEach((label) => label.classList.toggle('is-selected', Boolean(label.querySelector('input')?.checked)));
      fieldsEl?.querySelectorAll('input[name="container_delete_mode"]').forEach((input) => input.addEventListener('change', syncSelection));
      syncSelection();
    }
  });
  return formData?.get('container_delete_mode')?.toString() || null;
}

export async function openLooseItemsPicker(containerItem, items) {
  const looseItems = items.filter((item) => !item.container_item_id && item.category !== 'container');
  if (!looseItems.length) {
    createToast('Non ci sono oggetti sfusi da inserire');
    return [];
  }
  const content = document.createElement('div');
  content.className = 'inventory-insert-picker';
  content.innerHTML = `<p class="muted inventory-insert-picker__intro">Seleziona uno o più oggetti da spostare in <strong>${escapeHtml(containerItem.name)}</strong>.</p><div class="inventory-insert-picker__list"></div>`;
  const list = content.querySelector('.inventory-insert-picker__list');
  looseItems.forEach((item) => {
    const option = document.createElement('label');
    option.className = 'inventory-insert-picker__item';
    const image = sanitizeImageUrl(item.image_url);
    option.innerHTML = `<span class="inventory-insert-picker__visual">${image ? `<img src="${image}" alt="" loading="lazy" />` : '<span aria-hidden="true">◇</span>'}</span><span class="inventory-insert-picker__details"><strong>${escapeHtml(item.name)}</strong><span class="muted">${escapeHtml(getCategoryLabel(item.category))} · Quantità ${escapeHtml(item.qty)}</span></span><input type="checkbox" name="item_ids" value="${escapeHtml(item.id)}" />`;
    const input = option.querySelector('input');
    input.addEventListener('change', () => option.classList.toggle('is-selected', input.checked));
    list.appendChild(option);
  });
  const formData = await openFormModal({ title: `Inserisci in ${containerItem.name}`, submitLabel: 'Inserisci selezionati', content, cardClass: 'modal-card--inventory-insert' });
  return formData ? formData.getAll('item_ids') : [];
}
