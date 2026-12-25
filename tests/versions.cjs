const { test } = require('node:test');
const assert = require('node:assert/strict');
const { versionEntries, renderHistory, renderIndex } = require('../scripts/build.cjs');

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
  assert.equal(renderIndex('Version 34 · Versions', [directEdit, automation]), 'Version 36 · Versions');
});

test('missing source markers fail the build rather than publishing an incomplete history', () => {
  assert.throws(() => renderHistory('<ul></ul>', [directEdit]));
  assert.throws(() => renderIndex('No version label', [directEdit]));
});
