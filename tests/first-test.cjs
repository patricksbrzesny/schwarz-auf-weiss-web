const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../js/saw-progress.js'), 'utf8');
const scenario = source.match(/var GHERKIN = `([^`]+)`;/)[1];

function browser(blockCookies = false) {
  let cookie = '', section, action, writes = 0;
  const link = { style: {}, addEventListener(_, fn) { action = fn; } };
  const status = { style: {}, textContent: '' };
  const document = {
    readyState: 'complete',
    get cookie() { return cookie; },
    set cookie(value) { writes++; if (!blockCookies) cookie = value.split(';')[0]; },
    getElementById() { return section; },
    createElement() {
      return {
        setAttribute() {},
        querySelector(selector) { return selector === 'a' ? link : status; },
        remove() { section = undefined; }
      };
    },
    querySelector() { return { appendChild(value) { section = value; } }; },
    addEventListener() {}
  };
  const window = { location: { protocol: 'https:' } };
  const open = () => { status.textContent = ''; vm.runInNewContext(source, { window, document }); };
  return { open, click: () => action({ preventDefault() {} }), status,
    cookie: () => cookie, writes: () => writes, html: () => section.innerHTML };
}

test('the exact Gherkin shown on the page passes through its defined steps', () => {
  const page = browser();
  const steps = {
    'Given this website is open in my browser': () => {
      page.open();
      assert.equal(page.writes(), 0);
      assert.equal(page.status.textContent, '');
    },
    'When I click the first test link': () => page.click(),
    'Then a browser cookie records that the first test passed': () => assert.equal(page.cookie(), 'saw_first_test=passed'),
    'And the test is shown as passed': () => assert.equal(page.status.textContent, 'Passed')
  };
  const lines = scenario.split('\n').map(line => line.trim()).filter(line => /^(Given|When|Then|And) /.test(line));
  assert.equal(lines.length, 4);
  for (const step of lines) {
    assert.equal(typeof steps[step], 'function', 'Undefined Gherkin step: ' + step);
    steps[step]();
  }
  assert(page.html().includes('Feature: First Acceptance Test'));
  page.open();
  assert.equal(page.status.textContent, 'Passed');
  assert(page.html().includes('Feature: First Acceptance Test'));
});

test('blocked cookies cannot produce a passed result', () => {
  const page = browser(true);
  page.open();
  page.click();
  assert.equal(page.cookie(), '');
  assert.equal(page.status.textContent, '');
});
