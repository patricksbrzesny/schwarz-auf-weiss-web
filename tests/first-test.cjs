const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../js/saw-progress.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const scenario = html.match(/<pre>([\s\S]*?)<\/pre>/)[1].replace(/<[^>]*>/g, '');

function browser(blockCookies = false) {
  let cookie = '', writes = 0, click, reset;
  const result = { textContent: '' };
  const classes = new Set();
  const action = { addEventListener(_, fn) { click = fn; } };
  const recovery = {
    hidden: true,
    querySelector() { return { addEventListener(_, fn) { reset = fn; } }; }
  };
  const section = {
    classList: {
      toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); },
      remove(name) { classes.delete(name); }
    },
    querySelector(selector) { return selector === '.test-action' ? action : result; }
  };
  const document = {
    get cookie() { return cookie; },
    set cookie(value) { writes++; if (!blockCookies) cookie = value.includes('Max-Age=0') ? '' : value.split(';')[0]; },
    getElementById(id) { return id === 'recovery' ? recovery : section; },
    querySelector() { return { addEventListener() {} }; }
  };
  const window = { location: { protocol: 'https:' } };
  return {
    open() { vm.runInNewContext(source, { window, document }); },
    click() { click({ preventDefault() {} }); },
    reset() { reset({ preventDefault() {} }); },
    cookie: () => cookie, writes: () => writes, result, recovery
  };
}

test('the Gherkin written in index.html executes its defined steps', () => {
  const page = browser();
  const steps = {
    'Given this website is open in my browser': () => {
      page.open();
      assert.equal(page.writes(), 0);
      assert.equal(page.result.textContent, '');
    },
    'When I click the first test link': () => page.click(),
    'Then a browser cookie records that the first test passed': () => assert.equal(page.cookie(), 'saw_first_test=passed'),
    'And the test is shown as passed': () => assert.equal(page.result.textContent, 'Passed')
  };
  const lines = scenario.split('\n').map(line => line.trim()).filter(line => /^(Given|When|Then|And) /.test(line));
  assert.equal(lines.length, 4);
  for (const step of lines) {
    assert.equal(typeof steps[step], 'function', 'Undefined Gherkin step: ' + step);
    steps[step]();
  }
  page.open();
  assert.equal(page.result.textContent, 'Passed');
});

test('blocked cookies cannot produce a passed result', () => {
  const page = browser(true);
  page.open();
  page.click();
  assert.equal(page.cookie(), '');
  assert.equal(page.result.textContent, '');
  assert.equal(page.recovery.hidden, true);
});

test('recovery unlocks after passing and the reset scenario is repeatable', () => {
  const page = browser();
  page.open();
  assert.equal(page.recovery.hidden, true);
  page.reset();
  assert.equal(page.writes(), 0);
  const recoveryScenario = [...html.matchAll(/<pre>([\s\S]*?)<\/pre>/g)][1][1].replace(/<[^>]*>/g, '');
  const steps = {
    'Given the first acceptance test has passed': () => {
      page.click();
      assert.equal(page.result.textContent, 'Passed');
      assert.equal(page.recovery.hidden, false);
      page.open();
      assert.equal(page.recovery.hidden, false);
    },
    'When I click the reset link': () => page.reset(),
    'Then the saved first-test result is removed': () => assert.equal(page.cookie(), ''),
    'And the first test returns to its initial state': () => {
      assert.equal(page.result.textContent, '');
      assert.equal(page.recovery.hidden, true);
      page.open();
      assert.equal(page.recovery.hidden, true);
    },
    'And I can pass the first test again': () => {
      page.click();
      assert.equal(page.result.textContent, 'Passed');
      assert.equal(page.recovery.hidden, false);
    }
  };
  const lines = recoveryScenario.split('\n').map(line => line.trim()).filter(line => /^(Given|When|Then|And) /.test(line));
  assert.equal(lines.length, 5);
  for (let cycle = 0; cycle < 2; cycle++) {
    for (const step of lines) {
      assert.equal(typeof steps[step], 'function', 'Undefined Gherkin step: ' + step);
      steps[step]();
    }
  }
});
