import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WebAppInstallController, installationHelp } from '../src/features/web-app-install.ts';

function deferred(outcome = 'accepted') {
  let calls=0, prevented=0;
  return { prompt:async()=>{calls++;}, userChoice:Promise.resolve({outcome}), preventDefault:()=>{prevented++;}, get calls(){return calls;},get prevented(){return prevented;} };
}
test('unsupported browser offers instructions instead of pretending to install',async()=>{
  const app=new WebAppInstallController();assert.equal(await app.install(),'guide');assert.equal(app.getSnapshot().installed,false);
});
test('captures prompt before UI subscribes and consumes it only once',async()=>{
  const app=new WebAppInstallController();const prompt=deferred();app.capture(prompt);
  assert.equal(prompt.prevented,1);assert.equal(app.getSnapshot().canPrompt,true);
  assert.equal(await app.install(),'accepted');assert.equal(prompt.calls,1);
  assert.equal(app.getSnapshot().installed,false);assert.equal(await app.install(),'guide');
});
test('dismissal never marks installation successful',async()=>{
  const app=new WebAppInstallController();app.capture(deferred('dismissed'));
  assert.equal(await app.install(),'dismissed');assert.equal(app.getSnapshot().installed,false);assert.equal(app.getSnapshot().busy,false);
});
test('prompt failures become a recoverable safe error',async()=>{
  const app=new WebAppInstallController();const prompt=deferred();prompt.prompt=async()=>{throw new Error('internal detail');};app.capture(prompt);
  assert.equal(await app.install(),'error');assert.equal(app.getSnapshot().installed,false);assert.equal(app.getSnapshot().busy,false);
  assert.doesNotMatch(app.getSnapshot().error,/internal detail/);assert.equal(await app.install(),'guide');
});
test('duplicate clicks cannot open two native prompts and activation is preserved',async()=>{
  let finish;let calls=0;
  const app=new WebAppInstallController(()=>{calls++;return new Promise(resolve=>{finish=resolve;});});
  const pending=app.install();assert.equal(calls,1);assert.equal(await app.install(),'busy');finish({});
  assert.equal(await pending,'installed');assert.equal(app.getSnapshot().installed,true);
});
test('native cancellation does not install and allows another user attempt',async()=>{
  const app=new WebAppInstallController(async()=>{throw Object.assign(new Error(),{name:'AbortError'});});
  assert.equal(await app.install(),'dismissed');assert.equal(app.getSnapshot().installed,false);assert.equal(app.getSnapshot().busy,false);
});
test('appinstalled or standalone state disables further installation',async()=>{
  const app=new WebAppInstallController();app.markInstalled();app.capture(deferred());
  assert.equal(app.getSnapshot().installed,true);assert.equal(await app.install(),'installed');assert.equal(app.getSnapshot().canPrompt,false);
});
test('subscribers receive state transitions and unsubscribe cleanly',async()=>{
  const app=new WebAppInstallController();let changes=0;const off=app.subscribe(()=>changes++);
  app.capture(deferred());assert.equal(changes,1);off();await app.install();assert.equal(changes,1);
});
test('iPhone and touch-enabled Mac iPad get Safari home-screen guidance',()=>{
  for(const [ua,touch] of [['iPhone Safari',1],['Macintosh Safari',5]]) {
    const help=installationHelp(ua,touch);assert.match(help.steps.join(' '),/Safari/);assert.match(help.steps.join(' '),/màn hình chính/);
  }
});
test('Android and desktop receive their own installation menu instructions',()=>{
  assert.match(installationHelp('Android Chrome',1).steps.join(' '),/Chrome/);
  assert.match(installationHelp('Windows Chrome',0).steps.join(' '),/Chrome|Edge/);
  assert.match(installationHelp('Macintosh Version/18 Safari',0).steps.join(' '),/Dock/);
});
