import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readBankAccounts,readTransferHistory,readTransferContext} from '../src/features/finance-banking.ts';

const bank={id:'bank',ownerAccountId:'owner',storeId:'shop',purpose:'SHOP_WITHDRAWAL',bankName:'Test Bank',maskedAccountNumber:'****9012',status:'PENDING',reviewReason:'Requested',createdAt:'2026-11-30T09:00:00Z',verifiedAt:null,revision:'revision',verificationProofId:null,verifiedByAccountId:null};
const transfer={id:'transfer',subjectType:'WITHDRAWAL',subjectId:'withdrawal',ownerAccountId:'owner',bankAccountId:'bank',bankName:'Test Bank',maskedAccountNumber:'****9012',amount:50000.5,expectedCashAmount:50001,actualCashAmount:null,roundingDifference:null,status:'UNKNOWN',bankReference:'',executedAt:null,createdAt:'2026-11-30T09:00:00Z',checkedAt:'2026-11-30T09:01:00Z',preparedByAccountId:'admin',checkedByAccountId:'admin',proofId:null,reason:'Checking bank',revision:'revision'};
test('beneficiary ownership and verification facts are required before showing verified bank',()=>{
  assert.equal(readBankAccounts([bank])[0].status,'PENDING');
  assert.throws(()=>readBankAccounts([{...bank,status:'VERIFIED'}]));
  assert.equal(readBankAccounts([{...bank,status:'VERIFIED',verifiedAt:bank.createdAt,verificationProofId:'proof',verifiedByAccountId:'admin'}])[0].status,'VERIFIED');
  assert.throws(()=>readBankAccounts([{...bank,purpose:'CUSTOMER_REFUND'}]));
});
test('unknown execution cannot masquerade as actual cash; completed cash must reconcile to book and variance',()=>{
  assert.equal(readTransferHistory([transfer])[0].status,'UNKNOWN');
  assert.throws(()=>readTransferHistory([{...transfer,actualCashAmount:50001}]));
  const paid={...transfer,status:'SUCCEEDED',actualCashAmount:50001,roundingDifference:-.5,bankReference:'BANK-1',executedAt:transfer.checkedAt,proofId:'proof'};
  assert.equal(readTransferHistory([paid])[0].actualCashAmount,50001);
  assert.throws(()=>readTransferHistory([{...paid,roundingDifference:0}]));
  assert.throws(()=>readTransferHistory([{...paid,proofId:null}]));
});
test('obligation context preserves cents but expected bank cash is whole dong',()=>{
  assert.equal(readTransferContext({ownerAccountId:'owner',storeId:'shop',purpose:'SHOP_WITHDRAWAL',bookAmount:50000.5,expectedCashAmount:50001,status:'APPROVED'}).bookAmount,50000.5);
  assert.throws(()=>readTransferContext({ownerAccountId:'owner',storeId:'shop',purpose:'SHOP_WITHDRAWAL',bookAmount:50000.5,expectedCashAmount:50000.5,status:'APPROVED'}));
});
