import { COIN_KEYS, COIN_LABELS } from './coin.constants.js';
import { coinIcons } from './coinAssets.constants.js';
export function renderWalletSummary(wallet) {
  return `
    <div class="wallet-summary">     
      <div class="wallet-list">
        ${COIN_KEYS.map((coin) => `
          <div class="stat-card wallet-card" data-wallet-coin="${coin}">
            <div class="wallet-card__info">
              <span class="coin-avatar coin-avatar--${coin}" aria-hidden="true">
                <img src="${coinIcons[coin]}" alt="" loading="lazy" />
              </span>
              <strong>${COIN_LABELS[coin]}</strong>
            </div>
            <strong>${wallet?.[coin] ?? 0}</strong>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}
