const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../js/saw-progress.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const scenario = html.match(/<pre>([\s\S]*?)<\/pre>/)[1].replace(/<[^>]*>/g, '');

function browser(blockCookies = false, initialCookies = '') {
  const cookies = new Map(initialCookies.split(';').filter(Boolean).map(part => part.trim().split('=')));
  let writes = 0, click, reset, navigate, supporting = false;
  const result = { textContent: '' };
  const events = {};
  const storage = new Map([['saw_bi_events', 'old events'], ['saw-analytics-consent', 'granted']]);
  const attributes = new Map([['data-version-link', 'versions.html']]);
  const versionLink = {
    setAttribute(name, value) { attributes.set(name, value); },
    getAttribute(name) { return attributes.get(name) ?? null; },
    removeAttribute(name) { attributes.delete(name); },
    addEventListener(_, fn) { navigate = fn; }
  };
  const classes = new Set();
  const action = { addEventListener(_, fn) { click = fn; } };
  const recovery = {
    hidden: true,
    querySelector() { return { addEventListener(_, fn) { reset = fn; } }; }
  };
  const section = {
    classList: {
      toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); }
    },
    querySelector(selector) { return selector === '.test-action' ? action : result; }
  };
  const document = {
    get cookie() { return [...cookies].map(([key, value]) => key + '=' + value).join('; '); },
    set cookie(value) {
      writes++;
      if (blockCookies) return;
      const [key, data] = value.split(';')[0].split('=');
      if (value.includes('Max-Age=0')) cookies.delete(key);
      else cookies.set(key, data);
    },
    getElementById(id) { return supporting ? null : id === 'recovery' ? recovery : section; },
    querySelectorAll() { return [versionLink]; }
  };
  const window = {
    location: { protocol: 'https:', hostname: 'www.schwarz-auf-weiss.net' },
    localStorage: { removeItem(key) { storage.delete(key); } },
    addEventListener(name, fn) { events[name] = fn; }
  };
  return {
    open(supportingPage = false) { supporting = supportingPage; vm.runInNewContext(source, { window, document }); },
    click() { click({ preventDefault() {} }); },
    reset() { reset({ preventDefault() {} }); },
    navigate() { let prevented = false; navigate({ preventDefault() { prevented = true; } }); return prevented; },
    clearProgress() { cookies.delete('saw_first_test'); },
    fire(name) { events[name](); },
    cookie: () => document.cookie, writes: () => writes, result, recovery, versionLink, storage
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
  assert.equal(page.versionLink.getAttribute('href'), null);
});

test('Versions navigation unlocks after passing and locks again after reset', () => {
  const page = browser();
  page.open();
  assert.equal(page.versionLink.getAttribute('href'), null);
  assert.equal(page.versionLink.getAttribute('aria-disabled'), 'true');
  assert.equal(page.navigate(), true);
  page.click();
  assert.equal(page.versionLink.getAttribute('href'), 'versions.html');
  assert.equal(page.versionLink.getAttribute('aria-disabled'), null);
  assert.equal(page.navigate(), false);
  page.reset();
  assert.equal(page.versionLink.getAttribute('href'), null);
  assert.equal(page.navigate(), true);
});

test('supporting pages read progress and recheck it after back navigation or another tab reset', () => {
  const page = browser(false, 'saw_first_test=passed');
  page.open(true);
  assert.equal(page.versionLink.getAttribute('href'), 'versions.html');
  page.clearProgress();
  page.fire('pageshow');
  assert.equal(page.versionLink.getAttribute('href'), null);
  page.open();
  page.click();
  page.open(true);
  page.clearProgress();
  page.fire('focus');
  assert.equal(page.versionLink.getAttribute('href'), null);
});

test('old analytics data is removed without removing learning progress', () => {
  const page = browser(false, 'saw_first_test=passed;saw_consent=granted;saw_vid=old;saw_sid=old');
  page.open(true);
  assert.equal(page.cookie(), 'saw_first_test=passed');
  assert.equal(page.storage.size, 0);
  assert.equal(page.versionLink.getAttribute('href'), 'versions.html');
});

test('all pages use the shared script, contain no old popup, and default Versions links to disabled', () => {
  for (const file of fs.readdirSync(path.join(__dirname, '..')).filter(file => file.endsWith('.html'))) {
    const page = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    assert(/<script src="js\/saw-progress\.js\?v=\d+" defer><\/script>/.test(page), file);
    assert(!/saw-consent\.js|saw-bi\.js|<button[^>]*>\s*(Accept|Decline|Cookie Settings)/.test(page), file);
    assert(!/href="versions\.html"/.test(page), file);
    for (const link of page.matchAll(/<a[^>]*data-version-link="versions.html"[^>]*>/g)) {
      assert(link[0].includes('aria-disabled="true"'), file);
    }
  }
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
