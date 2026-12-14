import { withdrawalBanks } from '../data/withdrawal-banks.ts';
import { bankLogos } from '../data/bank-logos.ts';

const banks = withdrawalBanks.map(bank => ({ ...bank, logo: bankLogos[bank.code] }));

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]/g, '');
const terms = (bank: (typeof withdrawalBanks)[number]) => [bank.code, bank.shortName, bank.name, bank.bin];

export function searchWalletBanks(query: string) {
  const search = normalize(query.trim());
  return banks.filter(bank => terms(bank).some(value => normalize(value).includes(search)));
}

export function selectedWalletBank(value: string) {
  const name = normalize(value.trim());
  return name ? banks.find(bank => terms(bank).some(term => normalize(term) === name)) : undefined;
}
