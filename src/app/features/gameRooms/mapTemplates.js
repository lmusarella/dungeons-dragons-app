const asset = (file) => `${import.meta.env.BASE_URL}img/map-templates/${file}`;

const map = (folder, id, title, file, width, height, index = 0) => ({
  id,
  title,
  imageUrl: asset(`${folder}/${file}`),
  assetPath: `img/map-templates/${folder}/${file}`,
  width,
  height,
  gridCellSize: 64,
  connectors: [],
  puzzleX: index,
  puzzleY: 0
});

const template = (id, title, description, maps, overviewMapId = null) => ({
  id,
  kind: maps.length > 1 ? 'dungeon' : 'single',
  title,
  description,
  overviewImageUrl: (maps.find((entry) => entry.id === overviewMapId) || maps[0])?.imageUrl || '',
  maps
});

export const GAME_MAP_TEMPLATES = Object.freeze([
  template('bosco', 'Bosco', 'Una mappa boschiva pronta per esplorazione e incontri.', [
    map('template-bosco', 'bosco', 'Bosco', 'mappa_bosco_1.png', 1254, 1254)
  ]),
  template('castello', 'Castello', 'Un castello modulare composto da ambienti interni indipendenti.', [
    map('template-castello', 'armeria-caserma', 'Armeria e caserma', 'armeria_caserma.png', 1774, 887, 0),
    map('template-castello', 'castello', 'Castello', 'castello.png', 1536, 1024, 1),
    map('template-castello', 'cucina', 'Cucina del castello', 'cucina_castello.png', 1536, 1024, 2),
    map('template-castello', 'prigione', 'Prigione', 'prigione.png', 1774, 887, 3),
    map('template-castello', 'sala-trono', 'Sala del trono', 'sala_trono.png', 1536, 1024, 4),
    map('template-castello', 'stanze', 'Stanze del castello', 'stanze_castello.png', 1536, 1024, 5)
  ], 'castello'),
  template('cripta', 'Cripta', 'Una cripta pronta per esplorazioni sotterranee.', [
    map('template-cripta', 'cripta', 'Cripta', 'mappa_cripta_1.png', 1536, 1024)
  ]),
  template('deserto', 'Deserto', 'Una mappa desertica per viaggi e scontri all’aperto.', [
    map('template-deserto', 'deserto', 'Deserto', 'mappa_deserto_1.png', 1254, 1254)
  ]),
  template('grotta', 'Grotta', 'Un complesso modulare di sei ambienti sotterranei.', [
    map('template-grotta', 'grotta-1', 'Grotta · stanza 1', 'grotta_stanza_1.png', 1254, 1254, 0),
    map('template-grotta', 'grotta-2', 'Grotta · stanza 2', 'grotta_stanza_2.png', 1254, 1254, 1),
    map('template-grotta', 'grotta-3', 'Grotta · stanza 3', 'grotta_stanza_3.png', 1254, 1254, 2),
    map('template-grotta', 'grotta-4', 'Grotta · stanza 4', 'grotta_stanza_4.png', 1254, 1254, 3),
    map('template-grotta', 'grotta-5', 'Grotta · stanza 5', 'grotta_stanza_5.png', 1254, 1254, 4),
    map('template-grotta', 'grotta-6', 'Grotta · stanza 6', 'grotta_stanza_6.png', 1254, 1254, 5)
  ]),
  template('montagna', 'Montagna', 'Una mappa montana per percorsi e incontri in quota.', [
    map('template-montagna', 'montagna', 'Montagna', 'mappa_montagna_1.png', 1254, 1254)
  ]),
  template('villaggio', 'Villaggio', 'Un villaggio modulare con edifici e luoghi caratteristici.', [
    map('template-villaggio', 'bottega-fabbro', 'Bottega del fabbro', 'bottega_fabbro.png', 1448, 1086, 0),
    map('template-villaggio', 'cappella', 'Cappella del villaggio', 'cappella_villaggio.png', 1199, 1312, 1),
    map('template-villaggio', 'casa-contadina', 'Casa contadina', 'casa_contadina.png', 1458, 1079, 2),
    map('template-villaggio', 'emporio', 'Emporio del villaggio', 'emporio_villaggio.png', 1312, 1199, 3),
    map('template-villaggio', 'locanda', 'Locanda del villaggio', 'locanda_villaggio.png', 1536, 1024, 4),
    map('template-villaggio', 'stalla', 'Stalla del villaggio', 'stalla_vilaggio.png', 1672, 941, 5),
    map('template-villaggio', 'villaggio', 'Villaggio', 'villaggio.png', 1536, 1024, 6)
  ], 'villaggio')
]);

export function getMapTemplate(templateId) {
  return GAME_MAP_TEMPLATES.find((template) => template.id === String(templateId || '')) || null;
}

export function buildMapTemplatePicker({ templateField = 'map_template', pieceField = 'map_template_piece', includeEmpty = true, emptyLabel = 'Nessun template' } = {}) {
  const cards = [includeEmpty ? `<label class="game-map-template-card game-map-template-card--empty" data-map-template-slide><input type="radio" name="${templateField}" value="" checked><span><i aria-hidden="true">＋</i><strong>${emptyLabel}</strong><small>Puoi caricare le immagini anche in seguito.</small></span></label>` : '', ...GAME_MAP_TEMPLATES.map((template) => `
    <label class="game-map-template-card" data-map-template-slide>
      <input type="radio" name="${templateField}" value="${template.id}" ${!includeEmpty && template === GAME_MAP_TEMPLATES[0] ? 'checked' : ''}>
      <span class="game-map-template-card__body">
        <img src="${template.overviewImageUrl}" alt="">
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

export async function createMapsFromTemplate(roomId, maps, createMap, { initialFog = true } = {}) {
  return Promise.all(maps.map(async (map, mapIndex) => {
    return createMap({ roomId, title: map.title, assetPath: map.assetPath, width: map.width, height: map.height, gridCellSize: map.gridCellSize, gridVisible: true, activate: mapIndex === 0, playerVisible: false, initialFog, puzzleX: map.puzzleX || 0, puzzleY: map.puzzleY || 0, puzzleRotation: 0 });
  }));
}
