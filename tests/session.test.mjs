import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AdminApi, ApiError } from '../src/services/client.ts';

const reply = (data, status = 200) => new Response(JSON.stringify({ success: status < 400, data, message: 'Rejected' }), { status, headers: { 'Content-Type': 'application/json' } });
const session = (token = 'old', roles = ['Admin'], expiresAt = new Date(Date.now() + 60000).toISOString()) => ({ accessToken: token, expiresAt, user: { id: 'admin-1', fullName: 'Admin', roles } });
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };

test('temporary proactive refresh failure retains the user and sends a still-valid access token', async context => {
  context.mock.timers.enable({apis:['Date'],now:Date.now()});
  let refreshes=0;let protectedCalls=0;
  const api=new AdminApi('http://test/api',async(url,init)=>{
    if(url.endsWith('/login'))return reply(session('old',['Admin'],new Date(Date.now()+30000).toISOString()));
    if(url.endsWith('/refresh')){refreshes++;return reply(null,503);}
    protectedCalls++;assert.equal(new Headers(init.headers).get('Authorization'),'Bearer old');return reply('ok');
  });
  await api.login('admin','password');
  context.mock.timers.tick(15001);
  await assert.rejects(api.ensureFresh(),e=>e.status===503);
  assert.ok(api.getSnapshot().user);
  assert.equal(await api.get('/admin/orders'),'ok');
  assert.equal(refreshes,1);assert.equal(protectedCalls,1);
});

test('offline refresh retains the expired session so a later retry can recover without logging in', async context => {
  context.mock.timers.enable({apis:['Date'],now:Date.now()});
  let offline=true;
  const api=new AdminApi('http://test/api',async url=>{
    if(url.endsWith('/login'))return reply(session('old',['Admin'],new Date(Date.now()-1000).toISOString()));
    if(offline)throw new Error('offline');return reply(session('new'));
  });
  await api.login('admin','password');await assert.rejects(api.ensureFresh());
  assert.ok(api.getSnapshot().user);offline=false;
  context.mock.timers.tick(30001);await api.ensureFresh();assert.ok(api.getSnapshot().user);assert.equal(api.getSnapshot().error,'');
});

test('refresh respects Retry-After and never sends an expired access token while waiting', async context => {
  context.mock.timers.enable({apis:['Date'],now:Date.now()});
  let refreshes=0;let protectedCalls=0;
  const api=new AdminApi('http://test/api',async url=>{
    if(url.endsWith('/login'))return reply(session('old',['Admin'],new Date(Date.now()-1000).toISOString()));
    if(url.endsWith('/refresh')){
      refreshes++;
      return refreshes===1?new Response(JSON.stringify({success:false}),{status:429,headers:{'Content-Type':'application/json','Retry-After':'60'}}):reply(session('new'));
    }
    protectedCalls++;return reply('ok');
  });
  await api.login('admin','password');await assert.rejects(api.get('/admin/orders'),e=>e.status===429);
  context.mock.timers.tick(30001);await assert.rejects(api.get('/admin/orders'),e=>e.status===429);
  assert.equal(refreshes,1);assert.equal(protectedCalls,0);assert.ok(api.getSnapshot().user);
  context.mock.timers.tick(30001);assert.equal(await api.get('/admin/orders'),'ok');assert.equal(refreshes,2);assert.equal(protectedCalls,1);
});

test('multipart uploads preserve the browser boundary and retry after token renewal', async () => {
  const form = new FormData(); form.append('file', new Blob(['image'], { type: 'image/png' }), 'banner.png');
  let calls = 0;
  const api = new AdminApi('http://test/api', async (url, init) => {
    if (url.endsWith('/login')) return reply(session());
    if (url.endsWith('/refresh')) return reply(session('new'));
    calls++; assert.equal(init.body, form); assert.equal(new Headers(init.headers).has('Content-Type'), false);
    assert.equal(new Headers(init.headers).get('Authorization'), calls === 1 ? 'Bearer old' : 'Bearer new');
    return calls === 1 ? new Response(null, { status: 401 }) : reply({ url: 'https://example.test/banner.png' });
  });
  await api.login('admin', 'password');
  assert.deepEqual(await api.request('/admin/uploads/images', 'POST', form), { url: 'https://example.test/banner.png' });
  assert.equal(calls, 2);
});

test('browser fetch is called without binding it to the API client', async () => {
  const api = new AdminApi('http://test/api', async function () { assert.equal(this, undefined); return reply(session()); });
  await api.login('admin', 'password'); assert.ok(api.getSnapshot().user);
});

test('login accepts admin roles and rejects buyer accounts and malformed sessions', async () => {
  for (const roles of [['Admin'], ['SuperAdmin']]) {
    const api = new AdminApi('http://test/api', async () => reply(session('token', roles)));
    await api.login('admin', 'password'); assert.equal(api.getSnapshot().user.id, 'admin-1');
  }
  for (const data of [session('token', ['Buyer']), session('', ['Admin']), session('token', ['Admin'], 'invalid')]) {
    const api = new AdminApi('http://test/api', async () => reply(data));
    await assert.rejects(api.login('buyer', 'password')); assert.equal(api.getSnapshot().user, null);
  }
});

test('restore shares one cookie request and accepts an anonymous session', async () => {
  let calls = 0;
  const api = new AdminApi('http://test/api', async (url, init) => {
    calls++; assert.ok(url.endsWith('/auth/session')); assert.equal(init.credentials, 'include');
    assert.deepEqual(JSON.parse(init.body), { refreshToken: null }); return reply(session());
  });
  await Promise.all([api.restore(), api.restore()]); assert.equal(calls, 1);
  const anonymous = new AdminApi('http://test/api', async () => reply(null));
  await anonymous.restore(); assert.equal(anonymous.getSnapshot().user, null);
});

test('expired token is refreshed before the protected request, without logging out', async () => {
  const paths = [];
  const api = new AdminApi('http://test/api', async (url, init) => {
    paths.push(url);
    if (url.endsWith('/login')) return reply(session('old', ['Admin'], new Date(Date.now() - 1000).toISOString()));
    if (url.endsWith('/refresh')) return reply(session('new'));
    assert.equal(new Headers(init.headers).get('Authorization'), 'Bearer new'); return reply('ok');
  });
  await api.login('admin', 'password'); assert.equal(await api.get('/admin/orders'), 'ok');
  assert.equal(paths.filter(p => p.endsWith('/refresh')).length, 1); assert.ok(api.getSnapshot().user);
});

test('concurrent 401 responses share one refresh and retry with the new token', async () => {
  let refreshes = 0;
  const api = new AdminApi('http://test/api', async (url, init) => {
    if (url.endsWith('/login')) return reply(session());
    if (url.endsWith('/refresh')) { refreshes++; await new Promise(resolve => setImmediate(resolve)); return reply(session('new')); }
    return new Headers(init.headers).get('Authorization') === 'Bearer old' ? new Response(null, { status: 401 }) : reply('ok');
  });
  await api.login('admin', 'password');
  assert.deepEqual(await Promise.all([api.get('/one'), api.get('/two')]), ['ok', 'ok']); assert.equal(refreshes, 1);
});

test('definitively rejected or malformed refresh responses clear the session', async () => {
  for (const failure of [() => new Response(null, { status: 401 }), () => reply(null, 403), () => reply({})]) {
    const api = new AdminApi('http://test/api', async url => url.endsWith('/login') ? reply(session('old', ['Admin'], new Date(Date.now() - 1000).toISOString())) : failure());
    await api.login('admin', 'password'); await assert.rejects(api.ensureFresh()); assert.equal(api.getSnapshot().user, null);
  }
});

test('retried 401 expires session without a refresh loop; ordinary 403/500 preserve it', async () => {
  for (const status of [401, 403, 500]) {
    let refreshes = 0;
    const api = new AdminApi('http://test/api', async url => {
      if (url.endsWith('/login')) return reply(session());
      if (url.endsWith('/refresh')) { refreshes++; return reply(session('new')); }
      return reply(null, status);
    });
    await api.login('admin', 'password'); await assert.rejects(api.get('/admin/orders'));
    assert.equal(refreshes, status === 401 ? 1 : 0); assert.equal(!!api.getSnapshot().user, status !== 401);
  }
});

test('logout prevents an in-flight refresh from reviving the session', async () => {
  const refresh = deferred(); const started = deferred();
  const api = new AdminApi('http://test/api', async url => {
    if (url.endsWith('/login')) return reply(session('old', ['Admin'], new Date(Date.now() - 1000).toISOString()));
    if (url.endsWith('/refresh')) { started.resolve(); return refresh.promise; }
    return reply(null);
  });
  await api.login('admin', 'password'); const pending = api.ensureFresh(); const rejected = assert.rejects(pending);
  await started.promise; const logout = api.logout(); assert.equal(api.getSnapshot().user, null);
  refresh.resolve(reply(session('new'))); await rejected; await logout; assert.equal(api.getSnapshot().user, null);
});

test('a late old-token 401 reuses the token already renewed by another request', async () => {
  const late = deferred(); let refreshes = 0;
  const api = new AdminApi('http://test/api', async (url, init) => {
    if (url.endsWith('/login')) return reply(session());
    if (url.endsWith('/refresh')) { refreshes++; return reply(session('new')); }
    if (new Headers(init.headers).get('Authorization') === 'Bearer old') return url.endsWith('/late') ? late.promise : new Response(null, { status: 401 });
    return reply('ok');
  });
  await api.login('admin', 'password'); const pending = api.get('/late'); await api.get('/first');
  late.resolve(new Response(null, { status: 401 })); assert.equal(await pending, 'ok'); assert.equal(refreshes, 1);
});

test('anonymous requests never call protected APIs', async () => {
  let calls = 0;
  const api = new AdminApi('http://test/api', async () => { calls++; return reply(null); });
  await assert.rejects(api.get('/admin/orders')); assert.equal(calls, 0);
});

test('financial idempotency key survives a session refresh retry', async () => {
  const keys=[];let attempt=0;
  const api=new AdminApi('http://test/api',async(url,init)=>{
    if(url.endsWith('/login'))return reply(session());
    if(url.endsWith('/refresh'))return reply(session('new'));
    keys.push(new Headers(init.headers).get('Idempotency-Key'));
    return attempt++===0?new Response(null,{status:401}):reply('created');
  });
  await api.login('admin','password');
  assert.equal(await api.request('/admin/marketplace-finance/orders/order/exception-refund','POST',{reason:'Verified exception'},'finance-once'),'created');
  assert.deepEqual(keys,['finance-once','finance-once']);
});

test('logout also prevents a late login response from reviving the session', async () => {
  const response = deferred(); const started = deferred();
  const api = new AdminApi('http://test/api', async url => {
    if (url.endsWith('/login')) { started.resolve(); return response.promise; }
    return reply(null);
  });
  const login = api.login('admin', 'password'); const rejected = assert.rejects(login);
  await started.promise; const logout = api.logout(); response.resolve(reply(session()));
  await rejected; await logout; assert.equal(api.getSnapshot().user, null);
});

test('failed restore stays anonymous and role removal during refresh expires the session', async () => {
  const anonymous = new AdminApi('http://test/api', async () => { throw new Error('offline'); });
  await anonymous.restore(); assert.equal(anonymous.getSnapshot().user, null); assert.ok(anonymous.getSnapshot().error);
  const api = new AdminApi('http://test/api', async url => reply(url.endsWith('/login') ? session('old', ['Admin'], new Date(Date.now() - 1000).toISOString()) : session('new', ['Buyer'])));
  await api.login('admin', 'password'); await assert.rejects(api.ensureFresh()); assert.equal(api.getSnapshot().user, null);
});

test('slow read-only report can finish after the normal 15-second deadline', async context => {
  const started=deferred();let requestSignal;let finish;
  const api=new AdminApi('http://test/api',async(url,init)=>{
    if(url.endsWith('/login'))return reply(session());
    requestSignal=init.signal;started.resolve();
    return new Promise((resolve,reject)=>{finish=()=>resolve(reply({cashIncoming:100}));init.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true});});
  });
  await api.login('admin','password');context.mock.timers.enable({apis:['setTimeout']});
  const pending=api.request('/admin/marketplace-finance/insights','GET',undefined,undefined,{timeoutMs:60000});
  const outcome=pending.catch(error=>error);await started.promise;
  context.mock.timers.tick(16000);
  assert.equal(requestSignal.aborted,false);finish();assert.deepEqual(await outcome,{cashIncoming:100});
});

test('timeout is reported separately from a failed network connection', async context => {
  const started=deferred();
  const api=new AdminApi('http://test/api',async(url,init)=>{
    if(url.endsWith('/login'))return reply(session());started.resolve();
    return new Promise((resolve,reject)=>init.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}));
  });
  await api.login('admin','password');context.mock.timers.enable({apis:['setTimeout']});
  const pending=api.request('/admin/orders');
  const rejected=assert.rejects(pending,error=>error instanceof ApiError&&error.status===408&&/thời gian|quá lâu/.test(error.message));
  await started.promise;context.mock.timers.tick(15000);await rejected;
});
