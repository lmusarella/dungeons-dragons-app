function buildShortcutPanel(modifier, content, { actions = '', bodyClass = '' } = {}) {
  return `
    <section class="card home-card home-section home-feature-panel home-feature-panel--${modifier}">
      ${actions ? `<header class="card-header"><div class="actions">${actions}</div></header>` : ''}
      <div class="home-scroll-body ${bodyClass}">${content}</div>
    </section>
  `;
}

export function buildHomeShortcutSources({
  savingThrows, skills, specialSkills, attacks, spells = '', resources,
  canPrepareSpells = false, canAddSpells = false, canSyncResources = false, canAddResources = false
}) {
  const spellActions = [
    canPrepareSpells ? '<button class="icon-button icon-button--spell-prepare" type="button" data-open-prepared-spells aria-label="Prepara incantesimi" title="Prepara incantesimi"><span aria-hidden="true">📖</span></button>' : '',
    canAddSpells ? '<button class="icon-button icon-button--add icon-button--section-add" type="button" data-add-spell aria-label="Aggiungi incantesimo"><span aria-hidden="true">+</span></button>' : ''
  ].join('');
  const resourceActions = [
    canSyncResources ? '<button class="icon-button" data-sync-catalog-resources aria-label="Sincronizza risorse dal catalogo" title="Sincronizza risorse dal catalogo"><span aria-hidden="true">⟳</span></button>' : '',
    canAddResources ? '<button class="icon-button icon-button--add" data-add-resource aria-label="Nuova risorsa"><span aria-hidden="true">+</span></button>' : ''
  ].join('');

  return `<div data-home-shortcut-sources hidden>
    ${buildShortcutPanel('saves', savingThrows)}
    ${buildShortcutPanel('skills', skills)}
    ${buildShortcutPanel('special-skills', specialSkills)}
    ${buildShortcutPanel('attacks', attacks)}
    ${spells ? buildShortcutPanel('spells', spells, { actions: spellActions }) : ''}
    ${buildShortcutPanel('resources', resources, { actions: resourceActions, bodyClass: 'home-scroll-body--resources' })}
  </div>`;
}
