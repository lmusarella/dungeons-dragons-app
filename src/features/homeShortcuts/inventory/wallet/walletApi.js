import { walletRepository } from './services/wallet.repository.js';

export const fetchWallet = (characterId) => walletRepository.fetchWallet(characterId);
export const upsertWallet = (payload) => walletRepository.upsertWallet(payload);
export const createTransaction = (payload) => walletRepository.createTransaction(payload);
export const fetchTransactions = (characterId) => walletRepository.fetchTransactions(characterId);
export const updateTransaction = (id, payload) => walletRepository.updateTransaction(id, payload);
export const deleteTransaction = (id) => walletRepository.deleteTransaction(id);

