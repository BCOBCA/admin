import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);
let press;
let width = 390;
const container = tag => function Container({ children }) { return React.createElement(tag, null, children); };
function load(name) {
  const source = readFileSync(new URL(`../src/components/system-error/${name}.tsx`, import.meta.url), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const module = { exports: {} };
  function mockedRequire(id) {
    if (id === 'react-native') return {
      View: container('div'), Text: container('span'), ScrollView: container('main'),
      ActivityIndicator: () => React.createElement('span', { 'data-loading': true }),
      StyleSheet: { create: value => value }, useWindowDimensions: () => ({ width }),
      Pressable: ({ children, onPress, disabled, accessibilityLabel }) => {
        press = onPress;
        return React.createElement('button', { disabled, 'aria-label': accessibilityLabel }, children);
      },
    };
    if (id === 'react-native-svg') return { __esModule: true, default: container('svg'), ...Object.fromEntries(['Path', 'Circle', 'Ellipse', 'G', 'Rect'].map(shape => [shape, container('g')])) };
    if (id === './SystemErrorIllustration') return load('SystemErrorIllustration');
    return require(id);
  }
  new Function('require', 'module', 'exports', code)(mockedRequire, module, module.exports);
  return module.exports;
}
const { SystemErrorScreen, SystemErrorBoundary } = load('SystemErrorScreen');

test('root layout installs the custom boundary', () => {
  const layout = readFileSync(new URL('../app/_layout.tsx', import.meta.url), 'utf8');
  assert.match(layout, /export \{ SystemErrorBoundary as ErrorBoundary \} from ['"]\.\.\/src\/components\/system-error\/SystemErrorScreen['"]/);
});

test('mobile and desktop show illustration, concise copy and recovery action', () => {
  for (width of [320, 390, 1365]) {
    const html = renderToStaticMarkup(React.createElement(SystemErrorScreen, { onRetry() {} }));
    for (const text of ['<svg', 'Hệ thống đang gặp sự cố nghiêm trọng', 'Thử lại']) assert.ok(html.includes(text));
    assert.doesNotMatch(html, /SNAF|Đội ngũ kỹ thuật|stack trace/i);
  }
});

test('the boundary never displays private exception details', () => {
  const html = renderToStaticMarkup(React.createElement(SystemErrorBoundary, { error: new Error('private connection string'), retry() {} }));
  assert.ok(!html.includes('private connection string'));
});

test('retry runs once while pending and can run again after resolution', async () => {
  let calls = 0;
  let resolve;
  renderToStaticMarkup(React.createElement(SystemErrorScreen, { onRetry: () => { calls++; return new Promise(done => { resolve = done; }); } }));
  const action = press;
  const attempt = action();
  await action();
  assert.equal(calls, 1);
  resolve();
  await attempt;
  const second = action();
  assert.equal(calls, 2);
  resolve();
  await second;
});

test('a rejected retry leaves recovery available without an unhandled rejection', async () => {
  let calls = 0;
  renderToStaticMarkup(React.createElement(SystemErrorScreen, { onRetry: async () => { calls++; throw new Error('still unavailable'); } }));
  const action = press;
  await assert.doesNotReject(action);
  await assert.doesNotReject(action);
  assert.equal(calls, 2);
});
