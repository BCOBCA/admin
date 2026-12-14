import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchWalletBanks, selectedWalletBank } from '../src/features/wallet-bank-selection.ts';
import { withdrawalBanks } from '../src/data/withdrawal-banks.ts';

test('empty search offers the existing bank directory without duplicate choices', () => {
  const choices = searchWalletBanks('  ');
  assert.equal(choices.length, withdrawalBanks.length);
  assert.equal(new Set(choices.map(bank => bank.bin)).size, choices.length);
});

test('bank search accepts codes, names without accents and BIN', () => {
  assert.ok(searchWalletBanks(' vcb ').some(bank => bank.shortName === 'Vietcombank'));
  assert.ok(searchWalletBanks('ngoai thuong').some(bank => bank.shortName === 'Vietcombank'));
  assert.ok(searchWalletBanks('970436').some(bank => bank.shortName === 'Vietcombank'));
  assert.deepEqual(searchWalletBanks('ngan hang khong ton tai xyz'), []);
});

test('saved bank aliases resolve without replacing an unknown saved bank', () => {
  for (const alias of ['VCB', 'Vietcombank', '970436']) {
    assert.equal(selectedWalletBank(alias)?.shortName, 'Vietcombank');
  }
  assert.equal(selectedWalletBank(''), undefined);
  assert.equal(selectedWalletBank('Ngân hàng cũ chưa có trong danh sách'), undefined);
});

test('bank choices include the existing directory logos, including special filenames', () => {
  assert.equal(selectedWalletBank('VCB')?.logo, 'https://cdn.vietqr.io/img/VCB.png');
  assert.equal(selectedWalletBank('STB')?.logo, 'https://cdn.vietqr.io/img/SACOMBANK.png');
  assert.equal(selectedWalletBank('Vikki')?.logo, 'https://cdn.vietqr.io/img/DOB.png');
  assert.ok(searchWalletBanks('').every(bank => /^https:\/\/cdn\.vietqr\.io\/img\/.+\.png$/.test(bank.logo)));
});
