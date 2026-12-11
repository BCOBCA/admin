import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { caseQuery, readCasePage, readCase, readComplaint } from '../src/features/complaints.ts';

test('complaints keep pagination, search and status filters after finance is removed', () => {
  const query = new URLSearchParams(caseQuery({from:'2026-11-01',to:'2026-12-01'},2,' ORDER ','OPEN'));
  assert.equal(query.get('page'),'2');assert.equal(query.get('search'),'ORDER');assert.equal(query.get('status'),'OPEN');
  const row={id:'case',type:'COMPLAINT',code:'ORDER',orderId:'order',storeId:null,storeName:'Shop',amount:100000,feeAmount:0,secondaryAmount:0,status:'OPEN',reference:'',reason:'Wrong item',createdAt:'2026-12-01T01:00:00Z'};
  assert.equal(readCasePage({items:[row],page:2,pageSize:10,totalItems:11}).items[0].orderId,'order');
  assert.throws(()=>readCasePage({items:[{...row,amount:NaN}],page:1,pageSize:10,totalItems:1}));
});

test('complaint and return evidence validation remains intact', () => {
  assert.equal(readComplaint({complaint:{id:'case',subject:'Wrong item',resolution:''},evidence:['https://example.test/proof.jpg'],history:[]}).complaint.id,'case');
  assert.throws(()=>readComplaint({complaint:{id:'case',subject:'Wrong item'},evidence:['javascript:alert(1)'],history:[]}));
  const returned={id:'return',orderCode:'ORDER',mode:'RETURN_REFUND',returnStage:'RECEIVED',status:'PENDING',amount:100000,evidence:[],items:[{productName:'Item',quantity:1,amount:100000}],history:[]};
  assert.equal(readCase(returned).returnStage,'RECEIVED');assert.throws(()=>readCase({...returned,items:[{productName:'Item',quantity:0,amount:100000}]}));
});

test('complaints stay independent of the new read-only finance overview', () => {
  assert.match(readFileSync(new URL('../app/finance.tsx',import.meta.url),'utf8'),/screens\/FinanceOverviewScreen/);
  assert.equal(existsSync(new URL('../src/screens/FinanceScreen.tsx',import.meta.url)),false);
  assert.match(readFileSync(new URL('../src/services/finance-export.ts',import.meta.url),'utf8'),/\/admin\/marketplace-finance\/reports\//);
  assert.equal(existsSync(new URL('../src/components/finance/FinanceSettings.tsx',import.meta.url)),false);
  assert.match(readFileSync(new URL('../app/complaints.tsx',import.meta.url),'utf8'),/screens\/ComplaintsScreen/);
});
