import { getState, updateCache } from '../../../../core/state/state.js';
import { createToast, openFormModal } from '../../../../shared/ui/components.js';
import { bindMoneyReasonPicker, moneyBundleFields } from '../../shortcuts/inventory/inventoryFields.view.js';
import { buildCoinBundleMovement } from '../../shortcuts/inventory/wallet/coinMovements.js';
import { createTransaction, fetchWallet } from '../../shortcuts/inventory/wallet/services/wallet.repository.js';
import { attachModalValueStepper } from '../../modals/hp/hpModal.controller.js';

export async function handleWalletShortcut(direction, { activeCharacter, canEditCharacter, onRefresh }) {
  if (!activeCharacter) return;
  if (!canEditCharacter) {
    createToast('Azioni denaro disponibili solo con profilo online', 'error');
    return;
  }
  const state = getState();
  let wallet = state.cache.wallet;
  if (!wallet && !state.offline) {
    try {
      wallet = await fetchWallet(activeCharacter.id);
      updateCache('wallet', wallet);
    } catch {
      createToast('Errore caricamento wallet', 'error');
    }
  }
  const title = direction === 'pay' ? 'Paga monete' : 'Ricevi monete';
  const formData = await openFormModal({
    title,
    submitLabel: direction === 'pay' ? 'Paga' : 'Ricevi',
    cardClass: 'modal-card--quick-action',
    content: moneyBundleFields({ direction, wallet, showDate: false }),
    onOpen: ({ fieldsEl }) => {
      bindMoneyReasonPicker(fieldsEl);
      fieldsEl?.querySelectorAll('.money-bundle__coin input[type="number"]').forEach((input) => {
        attachModalValueStepper(input, { min: 0, max: input.max === '' ? null : Number(input.max) });
      });
    }
  });
  if (!formData) return;
  wallet ||= { user_id: activeCharacter.user_id, character_id: activeCharacter.id, cp: 0, sp: 0, gp: 0, pp: 0 };
  let signedDelta;
  try {
    signedDelta = buildCoinBundleMovement(wallet, {
      pp: formData.get('amount_pp'), gp: formData.get('amount_gp'),
      sp: formData.get('amount_sp'), cp: formData.get('amount_cp')
    }, direction);
  } catch (error) {
    createToast(error.message, 'error');
    return;
  }
  try {
    const saved = await createTransaction({
      user_id: wallet.user_id,
      character_id: wallet.character_id,
      direction,
      amount: signedDelta,
      reason: formData.get('reason'),
      occurred_on: formData.get('occurred_on')
    });
    updateCache('wallet', saved);
    createToast('Wallet aggiornato');
    await onRefresh?.();
  } catch {
    createToast('Errore aggiornamento denaro', 'error');
  }
}
