const { test } = require('node:test');
const assert = require('node:assert/strict');
const { versionEntries, renderHistory, renderHeader } = require('../scripts/build.cjs');

const directEdit = { sha: 'a091798', date: '2026-12-22', subject: 'Update text for clarity in index.html' };
const automation = { sha: 'abc123', date: '2026-12-22', subject: 'Automate history <safely> & publish' };

test('direct edits get consecutive versions and links to their own commits', () => {
  const entries = versionEntries([directEdit, automation]);
  assert(entries.includes('/commit/a091798">Version 35</a>'));
  assert(entries.includes('/commit/abc123">Version 36</a>'));
  assert(entries.includes('22.12.2026'));
  assert(entries.includes('Automate history &lt;safely&gt; &amp; publish'));
});

test('generation preserves old history and is safe to rerun without duplicates', () => {
  const before = '<ul><li>Version 34</li><!-- automatic-versions:start --><!-- automatic-versions:end --></ul>';
  const once = renderHistory(before, [directEdit]);
  assert(once.includes('<li>Version 34</li>'));
  assert.equal(renderHistory(once, [directEdit]), once);
  const header = renderHeader('<!-- application-header -->', 'index.html', [directEdit, automation]);
  assert(header.includes('Version 36</a>'));
  assert(header.includes('/blob/abc123/index.html'));
  assert(header.includes('href="architecture.html"'));
});

test('missing source markers fail the build rather than publishing an incomplete history', () => {
  assert.throws(() => renderHistory('<ul></ul>', [directEdit]));
  assert.throws(() => renderHeader('No header', 'index.html', [directEdit]));
});

test('every page gets one header with its own source and the shared version', () => {
  const fs = require('node:fs');
  for (const file of fs.readdirSync('.').filter(name => name.endsWith('.html'))) {
    const html = fs.readFileSync(file, 'utf8');
    const rendered = renderHeader(html, file, [directEdit, automation]);
    assert.equal((rendered.match(/class="application-header"/g) || []).length, 1);
    assert(rendered.includes('/blob/abc123/' + file));
    assert(rendered.includes('Version 36</a>'));
  }
});
