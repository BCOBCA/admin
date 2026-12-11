import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feePercent, parseFeePercent, platformFeeInput, readPlatformFee } from '../src/features/settings.ts';

const config={platformFeeRate:0.0525,revision:'f98510ae-83dc-4a77-b93b-a328d97ec544',updatedAt:null,updatedByAccountId:null};

test('percent entry converts exactly to the API rate, including comma decimals and zero',()=>{
  for(const [input,rate] of [['0',0],['0,01',0.0001],['5',0.05],['5.25',0.0525],[' 5,25 ',0.0525],['100.00',1]])assert.equal(parseFeePercent(input),rate);
  assert.equal(feePercent(0.0525),'5,25');assert.equal(feePercent(0),'0');assert.equal(feePercent(1),'100');
});
test('rejects empty, negative, excessive precision, out of range and ambiguous entries',()=>{
  for(const value of ['', ' ', '-1','100.01','1.001','1e1','NaN','Infinity','1,000.00','5%','5.','0x10'])assert.throws(()=>parseFeePercent(value));
});
test('save uses the loaded revision and never sends percent units as decimal rate',()=>{
  assert.deepEqual(platformFeeInput('6,75',config),{platformFeeRate:0.0675,expectedRevision:config.revision});
  assert.throws(()=>platformFeeInput('5',{...config,revision:''}));
});
test('validates configuration and concurrency token before using the API response',()=>{
  assert.deepEqual(readPlatformFee(config),config);
  for(const value of [null,{}, {...config,platformFeeRate:'0.05'}, {...config,platformFeeRate:1.01}, {...config,platformFeeRate:0.00001}, {...config,platformFeeRate:NaN}, {...config,revision:'00000000-0000-0000-0000-000000000000'}, {...config,updatedAt:'invalid'}, {...config,updatedByAccountId:'admin'}])assert.throws(()=>readPlatformFee(value));
});
