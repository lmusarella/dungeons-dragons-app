export function buildHomeLayout(overview, shortcutSources) {
  return `
    <div class="home-layout">
      <main class="home-column home-column--center">
        <section class="card home-card home-section character-sheet-card">${overview}</section>
      </main>
      ${shortcutSources}
    </div>
  `;
}
