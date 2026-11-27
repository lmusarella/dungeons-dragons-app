import { supabase } from '../../../../../../core/database/supabase.js';

export function createWalletRepository(client = supabase) {
  return {
    async fetchWallet(characterId) {
      const { data, error } = await client.from('wallets').select('*').eq('character_id', characterId).single();
      if (error && error.code !== 'PGRST116') throw error;
      return data ?? null;
    },

    async upsertWallet(payload) {
      const { data, error } = await client.from('wallets').upsert(payload).select('*').single();
      if (error) throw error;
      return data;
    },

    async createTransaction(payload) {
      const { data, error } = await client.rpc('apply_money_transaction', {
        p_character_id: String(payload.character_id),
        p_direction: payload.direction,
        p_amount: payload.amount,
        p_reason: payload.reason || null,
        p_occurred_on: payload.occurred_on || null
      }).single();
      if (error) throw error;
      return data;
    },

    async fetchTransactions(characterId) {
      const { data, error } = await client.from('money_transactions').select('*')
        .eq('character_id', characterId).order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },

    async updateTransaction(id, payload) {
      const { data, error } = await client.rpc('update_money_transaction_atomic', {
        p_transaction_id: String(id),
        p_direction: payload.direction,
        p_amount: payload.amount,
        p_reason: payload.reason || null,
        p_occurred_on: payload.occurred_on || null
      }).single();
      if (error) throw error;
      return data;
    },

    async deleteTransaction(id) {
      const { data, error } = await client.rpc('delete_money_transaction_atomic', {
        p_transaction_id: String(id)
      }).single();
      if (error) throw error;
      return data;
    }
  };
}

export const walletRepository = createWalletRepository();

export const fetchWallet = characterId => walletRepository.fetchWallet(characterId);
export const upsertWallet = payload => walletRepository.upsertWallet(payload);
export const createTransaction = payload => walletRepository.createTransaction(payload);
export const fetchTransactions = characterId => walletRepository.fetchTransactions(characterId);
export const updateTransaction = (id, payload) => walletRepository.updateTransaction(id, payload);
export const deleteTransaction = id => walletRepository.deleteTransaction(id);

