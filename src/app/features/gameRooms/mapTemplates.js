const asset = (file) => `${import.meta.env.BASE_URL}img/map-templates/${file}`;

export const GAME_MAP_TEMPLATES = Object.freeze([
  {
    id: 'forest-clearing',
    kind: 'single',
    title: 'Foresta',
    description: 'Una radura boscosa pronta per incontri, esplorazione e accampamenti.',
    maps: [{ id: 'clearing', title: 'Radura nella foresta', imageUrl: asset('forest-clearing.svg'), fileName: 'foresta-radura.svg', width: 1600, height: 1024, gridCellSize: 64, connectors: [] }]
  },
  {
    id: 'ancient-dungeon',
    kind: 'dungeon',
    title: 'Dungeon antico modulare',
    description: 'Tre ambienti indipendenti da usare insieme o singolarmente. Altri pezzi possono essere caricati in seguito.',
    maps: [
      { id: 'entrance', title: 'Ingresso del dungeon', imageUrl: asset('dungeon-entrance.svg'), fileName: 'dungeon-ingresso.svg', width: 1600, height: 1024, gridCellSize: 64, connectors: ['Est'] },
      { id: 'crossroads', title: 'Corridoio degli incroci', imageUrl: asset('dungeon-crossroads.svg'), fileName: 'dungeon-incroci.svg', width: 1600, height: 1024, gridCellSize: 64, connectors: ['Nord', 'Est', 'Sud', 'Ovest'] },
      { id: 'crypt', title: 'Cripta terminale', imageUrl: asset('dungeon-crypt.svg'), fileName: 'dungeon-cripta.svg', width: 1600, height: 1024, gridCellSize: 64, connectors: ['Ovest'] }
    ]
  }
]);

export function getMapTemplate(templateId) {
  return GAME_MAP_TEMPLATES.find((template) => template.id === String(templateId || '')) || null;
}

export function buildMapTemplatePicker({ templateField = 'map_template', pieceField = 'map_template_piece', includeEmpty = true, emptyLabel = 'Nessun template' } = {}) {
  const cards = [includeEmpty ? `<label class="game-map-template-card game-map-template-card--empty" data-map-template-slide><input type="radio" name="${templateField}" value="" checked><span><i aria-hidden="true">＋</i><strong>${emptyLabel}</strong><small>Puoi caricare le immagini anche in seguito.</small></span></label>` : '', ...GAME_MAP_TEMPLATES.map((template) => `
    <label class="game-map-template-card" data-map-template-slide>
      <input type="radio" name="${templateField}" value="${template.id}" ${!includeEmpty && template === GAME_MAP_TEMPLATES[0] ? 'checked' : ''}>
      <span class="game-map-template-card__body">
        <img src="${template.maps[0].imageUrl}" alt="">
        <span><em>${template.kind === 'single' ? 'Mappa singola' : 'Dungeon modulare'}</em><strong>${template.title}</strong><small>${template.description}</small><b>${template.maps.length} ${template.maps.length === 1 ? 'mappa' : 'pezzi'}</b></span>
      </span>
    </label>`)].join('');
  const pieces = GAME_MAP_TEMPLATES.filter((template) => template.kind === 'dungeon').map((template) => `
    <fieldset class="game-map-template-pieces" data-template-pieces="${template.id}" hidden disabled>
      <legend>Pezzi da creare</legend>
      ${template.maps.map((map) => `<label><input type="checkbox" name="${pieceField}" value="${template.id}:${map.id}" checked disabled><span><img src="${map.imageUrl}" alt=""><span><strong>${map.title}</strong><small>${map.connectors.length ? `Incastri: ${map.connectors.join(' · ')}` : 'Pezzo indipendente'}</small></span></span></label>`).join('')}
    </fieldset>`).join('');
  return `<section class="game-map-template-picker" data-map-template-picker><header><strong>Template iniziale</strong><small>Scegli una mappa pronta o un dungeon composto da più ambienti.</small></header><div class="game-map-template-slider cb-slider"><button type="button" class="game-map-template-slider__nav cb-slider__nav" data-map-template-prev aria-label="Template precedente">‹</button><div class="game-map-template-grid cb-slider__track" data-map-template-track>${cards}</div><span class="game-map-template-slider__count cb-slider__count" data-map-template-count aria-live="polite"></span><button type="button" class="game-map-template-slider__nav cb-slider__nav" data-map-template-next aria-label="Template successivo">›</button></div>${pieces}</section>`;
}

export function bindMapTemplatePicker(root, { templateField = 'map_template', onChange = null } = {}) {
  const picker = root?.querySelector('[data-map-template-picker]');
  if (!picker) return;
  const track = picker.querySelector('[data-map-template-track]');
  const slides = [...picker.querySelectorAll('[data-map-template-slide]')];
  const centerOf = (slide) => slide.offsetLeft + slide.offsetWidth / 2;
  const goTo = (slide, behavior = 'smooth') => track?.scrollTo({ left: centerOf(slide) - track.clientWidth / 2, behavior });
  const focusNearest = () => {
    if (!track || !slides.length) return;
    const center = track.scrollLeft + track.clientWidth / 2;
    const nearest = slides.reduce((best, slide) => (!best || Math.abs(centerOf(slide) - center) < Math.abs(centerOf(best) - center) ? slide : best), null);
    slides.forEach((slide) => slide.classList.toggle('is-focused', slide === nearest));
    const count = picker.querySelector('[data-map-template-count]');
    if (count) count.textContent = nearest ? `${slides.indexOf(nearest) + 1} / ${slides.length}` : '0';
  };
  const refresh = () => {
    const selected = picker.querySelector(`input[name="${templateField}"]:checked`)?.value || '';
    picker.querySelectorAll('[data-template-pieces]').forEach((fieldset) => {
      const active = fieldset.dataset.templatePieces === selected;
      fieldset.hidden = !active;
      fieldset.disabled = !active;
      fieldset.querySelectorAll('input').forEach((input) => { input.disabled = !active; });
    });
    onChange?.(getMapTemplate(selected));
  };
  picker.querySelectorAll(`input[name="${templateField}"]`).forEach((input) => input.addEventListener('change', () => {
    refresh();
    const slide = input.closest('[data-map-template-slide]');
    if (slide) goTo(slide);
  }));
  let scrollTimer = null;
  track?.addEventListener('scroll', () => {
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(focusNearest, 80);
  }, { passive: true });
  const step = (direction) => {
    const focused = slides.findIndex((slide) => slide.classList.contains('is-focused'));
    const next = slides[Math.max(0, Math.min(slides.length - 1, focused + direction))];
    if (next) goTo(next);
  };
  picker.querySelector('[data-map-template-prev]')?.addEventListener('click', () => step(-1));
  picker.querySelector('[data-map-template-next]')?.addEventListener('click', () => step(1));
  refresh();
  window.requestAnimationFrame(() => {
    const checkedSlide = picker.querySelector(`input[name="${templateField}"]:checked`)?.closest('[data-map-template-slide]') || slides[0];
    if (checkedSlide) goTo(checkedSlide, 'auto');
    window.setTimeout(focusNearest, 30);
  });
}

export function selectedTemplateMaps(formData, { templateField = 'map_template', pieceField = 'map_template_piece' } = {}) {
  const template = getMapTemplate(formData?.get(templateField));
  if (!template) return [];
  if (template.kind === 'single') return template.maps;
  const selected = new Set(formData.getAll(pieceField).map(String));
  return template.maps.filter((map) => selected.has(`${template.id}:${map.id}`));
}

export async function createMapsFromTemplate(roomId, maps, createMap) {
  const created = [];
  for (const map of maps) {
    const response = await fetch(map.imageUrl, { cache: 'force-cache' });
    if (!response.ok) throw new Error(`Template non disponibile: ${map.title}`);
    const sourceBlob = await response.blob();
    const objectUrl = URL.createObjectURL(sourceBlob);
    const image = new Image();
    try {
      await new Promise((resolve, reject) => {
        image.addEventListener('load', resolve, { once: true });
        image.addEventListener('error', () => reject(new Error(`Anteprima non valida: ${map.title}`)), { once: true });
        image.src = objectUrl;
      });
      const canvas = document.createElement('canvas');
      canvas.width = map.width;
      canvas.height = map.height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error(`Impossibile preparare il template: ${map.title}`);
      context.drawImage(image, 0, 0, map.width, map.height);
      const pngBlob = await new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error(`Conversione non riuscita: ${map.title}`)), 'image/png'));
      const fileName = map.fileName.replace(/\.svg$/i, '.png');
      const file = new File([pngBlob], fileName, { type: 'image/png' });
      created.push(await createMap({ roomId, title: map.title, file, width: map.width, height: map.height, gridCellSize: map.gridCellSize, gridVisible: true }));
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }
  return created;
}
