import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readWithdrawals, withdrawalQR, vietqrChecksum, canCompleteWithdrawal, canRejectWithdrawal, readWithdrawalProof, readReceiptFile, rejectionInput, withdrawalConfirmationTime } from '../src/features/user-withdrawals.ts';
test('matches the CRC16 reference check and published NAPAS checksum bytes',()=>{
  assert.equal(vietqrChecksum('123456789'),'29B1');
  const payload='00020101021138570010A00000072701270006970403011200110123456780208QRIBFTTA53037045802VN6304';
  assert.equal(vietqrChecksum(payload),'F4E5');
});
test('generates a local VietQR payload using net amount and validated recipient, with CRC', () => {
  const qr=withdrawalQR({bankName:'MB bank',accountNumber:'0123456789',accountHolder:'NGUYEN VAN A'},49000,'12345678-1111-1111-1111-111111111111');
  assert(qr.startsWith('000201010212'));assert(qr.includes('0006970422'));assert(qr.includes('01100123456789'));assert(qr.includes('540549000'));assert(!qr.includes('50000'));
  let crc=0xffff;for(const c of qr.slice(0,-4)){crc^=c.charCodeAt(0)<<8;for(let n=0;n<8;n++)crc=crc&0x8000?(crc<<1)^0x1021:crc<<1;crc&=0xffff;}assert.equal(qr.slice(-4),crc.toString(16).toUpperCase().padStart(4,'0'));
  assert.equal(withdrawalQR({bankName:'Unknown bank',accountNumber:'0123456789',accountHolder:'Name'},49000,'id'),null);
  assert.equal(withdrawalQR({bankName:'MB',accountNumber:'****6789',accountHolder:'N***'},49000,'id'),null);
});
test('requires approved state, server-confirmed proof and real bank reference for completion', () => {
  assert(canCompleteWithdrawal({status:'APPROVED',hasProof:true,canProcessPayout:true},' BANK-123 ',false));
  assert(!canCompleteWithdrawal({status:'PENDING',hasProof:true},'BANK-123',false));
  assert(!canCompleteWithdrawal({status:'APPROVED',hasProof:false},'BANK-123',false));
  assert(!canCompleteWithdrawal({status:'APPROVED',hasProof:true},'',false));
  assert(!canCompleteWithdrawal({status:'APPROVED',hasProof:true},'BANK-123',true));
  assert.throws(()=>rejectionInput('   '));assert.deepEqual(rejectionInput(' Sai tài khoản '),{status:'REJECTED',rejectionReason:'Sai tài khoản'});
});

test('payout completion uses server-saved proof without a manual timestamp parameter', () => {
  assert.equal(canCompleteWithdrawal({status:'APPROVED',hasProof:true,canProcessPayout:true},'BANK-123',false),true);
  assert.equal(canCompleteWithdrawal({status:'APPROVED',hasProof:false,canProcessPayout:true},'BANK-123',false),false);
});

test('approved bank processing belongs to its operator and successful proof prevents rejection',()=>{
  assert.equal(canRejectWithdrawal({status:'APPROVED',hasProof:false,canProcessPayout:false}),false);
  assert.equal(canRejectWithdrawal({status:'APPROVED',hasProof:false,canProcessPayout:true}),true);
  assert.equal(canRejectWithdrawal({status:'APPROVED',hasProof:true,canProcessPayout:true}),false);
  assert.equal(canCompleteWithdrawal({status:'APPROVED',hasProof:true,canProcessPayout:false},'BANK-123',false),false);
  assert.equal(canRejectWithdrawal({status:'PENDING',hasProof:false}),true);
});

test('automatic server confirmation timestamps display in Vietnam timezone',()=>{
  assert.equal(withdrawalConfirmationTime('2026-11-30T16:50:00.000Z'),'2026-11-30 23:50:00');
});

test('approved rejection records explicit verification that no bank payment succeeded', () => {
  assert.deepEqual(rejectionInput(' Chuyển khoản thất bại ',true),{
    status:'REJECTED',rejectionReason:'Chuyển khoản thất bại',bankPaymentFailedVerified:true
  });
});
test('rejects malformed API payloads and arbitrary receipt URLs',()=>{
  assert.throws(()=>readWithdrawals({items:[{id:'bad'}]}));assert.throws(()=>readWithdrawalProof({imageBase64:'https://example.com/receipt',contentType:'text/html'}));
});
test('reads selected private images and rejects oversized or unsupported attachments before upload',async()=>{
  const original=globalThis.FileReader;
  globalThis.FileReader=class { result='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0e8AAAAASUVORK5CYII=';readAsDataURL(){this.onload();} };
  try{
    const image=await readReceiptFile({type:'image/png',size:68});assert.equal(image.contentType,'image/png');assert(!image.imageBase64.includes('data:'));
    await assert.rejects(()=>readReceiptFile({type:'image/png',size:5242881}));
    await assert.rejects(()=>readReceiptFile({type:'image/svg+xml',size:128}));
    await assert.rejects(()=>readReceiptFile({type:'image/png',size:0}));
  }finally{globalThis.FileReader=original;}
});
