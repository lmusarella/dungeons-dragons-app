import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { describeMoneyTrade } from '../../../../src/app/features/home/shortcuts/inventory/wallet/moneyTrade.controller.js';
import { buildMoneyTradeSection, MONEY_TRADE_MODES } from '../../../../src/app/features/home/shortcuts/inventory/wallet/moneyTrade.view.js';

describe('money movements linked to inventory items', () => {
  it('summarises purchases and sales for the transaction reason', () => {
    expect(describeMoneyTrade(null)).toBe('');
    expect(describeMoneyTrade({ mode: 'buy', entries: [{ item: { name: 'Spada' }, quantity: 1 }, { item: { name: 'Frecce' }, quantity: 20 }] }))
      .toBe('Acquisto: Spada, Frecce ×20');
    expect(describeMoneyTrade({ mode: 'sell', entries: [{ item: { name: 'Corda' }, quantity: 2 }] })).toBe('Vendita: Corda ×2');
  });

  it('binds purchases to the pay preset and sales to the receive preset', () => {
    expect(MONEY_TRADE_MODES.buy).toMatchObject({ direction: 'pay', preset: 'Acquisto' });
    expect(MONEY_TRADE_MODES.sell).toMatchObject({ direction: 'receive', preset: 'Vendita' });
    expect(buildMoneyTradeSection()).toContain('data-money-trade');
  });

  it('offers the linking section only inside the wallet shortcut dialog', () => {
    const fields = readFileSync('src/app/features/home/shortcuts/inventory/inventoryFields.view.js', 'utf8');
    const controller = readFileSync('src/app/features/home/shortcuts/inventory/inventory.controller.js', 'utf8');
    expect(fields).toContain('${trade ? buildMoneyTradeSection()');
    expect(controller).toContain('trade: openedFromShortcut');
    expect(controller).toContain('applyMoneyTrade(tradeSelection');
  });
});
