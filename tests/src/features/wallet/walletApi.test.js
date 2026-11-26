import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createWalletRepository } from '../../../../src/app/features/home/shortcuts/inventory/wallet/services/wallet.repository.js';

function extractNamedExports(source) {
  const names = new Set();
  const functionRegex = /export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g;
  const constRegex = /export\s+const\s+([A-Za-z_$][\w$]*)\s*=/g;
  let match;
  while ((match = functionRegex.exec(source)) !== null) names.add(match[1]);
  while ((match = constRegex.exec(source)) !== null) names.add(match[1]);
  return [...names];
}

describe('src/app/features/home/shortcuts/inventory/wallet/walletApi.js', () => {
  it('defines module-level API surface', () => {
    const source = readFileSync('src/app/features/home/shortcuts/inventory/wallet/walletApi.js', 'utf8');
    const exports = extractNamedExports(source);
    expect(source.trim().length).toBeGreaterThan(40);
    expect(exports.length).toBeGreaterThan(0);
    exports.forEach((name) => {
      expect(source).toContain(`export`);
      expect(source).toContain(name);
    });
  });

  it('uses database RPCs for atomic ledger mutations', async () => {
    const single = vi.fn(async () => ({ data: { ok: true }, error: null }));
    const rpc = vi.fn(() => ({ single }));
    const repository = createWalletRepository({ rpc });
    await repository.createTransaction({ character_id: 7, direction: 'credit', amount: { gp: 2 }, reason: '' });
    await repository.updateTransaction(8, { direction: 'debit', amount: { gp: 1 } });
    await repository.deleteTransaction(9);
    expect(rpc.mock.calls.map(([name]) => name)).toEqual([
      'apply_money_transaction', 'update_money_transaction_atomic', 'delete_money_transaction_atomic'
    ]);
    expect(rpc.mock.calls[0][1]).toMatchObject({ p_character_id: '7', p_reason: null });
  });
});
