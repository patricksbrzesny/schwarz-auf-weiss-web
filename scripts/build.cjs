// Keep the handwritten history through Version 34; number later main commits.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const baseline = 'b9bf077';
const firstVersion = 35;
const start = '<!-- automatic-versions:start -->';
const end = '<!-- automatic-versions:end -->';
const repository = 'https://github.com/patricksbrzesny/schwarz-auf-weiss-web';

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function versionEntries(commits) {
  return commits.map((commit, index) => {
    const version = firstVersion + index;
    const date = commit.date.split('-').reverse().join('.');
    return `    <li><a href="${repository}/commit/${commit.sha}">Version ${version}</a> ` +
      `<span class="date">(${date})</span>: ${escapeHtml(commit.subject)}</li>`;
  }).join('\n');
}

function renderHistory(html, commits) {
  const beginning = html.indexOf(start);
  const ending = html.indexOf(end);
  if (beginning < 0 || ending < beginning) throw new Error('Missing automatic version markers');
  return html.slice(0, beginning + start.length) + '\n' + versionEntries(commits) +
    '\n    ' + html.slice(ending);
}

function renderHeader(html, file, commits) {
  const marker = '<!-- application-header -->';
  if (!html.includes(marker)) throw new Error('Missing header marker: ' + file);
  const version = firstVersion - 1 + commits.length;
  const revision = commits.length ? commits[commits.length - 1].sha : baseline;
  const source = repository + '/blob/' + revision + '/' + encodeURIComponent(file);
  const header = `<nav class="application-header" aria-label="Application">
    <a href="${source}">Version ${version}</a>
    <a href="architecture.html">System Architecture</a>
  </nav>`;
  return html.replace(marker, header);
}

function build() {
  const root = path.resolve(__dirname, '..');
  const output = path.join(root, '_site');
  const log = execFileSync('git', [
    'log', '--first-parent', '--reverse', '--format=%H%x00%cs%x00%s', `${baseline}..HEAD`
  ], { cwd: root, encoding: 'utf8' }).trim();
  const commits = log ? log.split('\n').map(line => {
    const [sha, date, subject] = line.split('\0');
    return { sha, date, subject };
  }) : [];

  fs.mkdirSync(output, { recursive: true });
  const excluded = new Set(['_site', 'scripts', 'tests', 'README.md', 'AGENTS.md', 'node_modules']);
  for (const entry of fs.readdirSync(root)) {
    if (entry.startsWith('.') || excluded.has(entry)) continue;
    fs.cpSync(path.join(root, entry), path.join(output, entry), { recursive: true });
  }
  fs.writeFileSync(path.join(output, 'versions.html'), renderHistory(
    fs.readFileSync(path.join(root, 'versions.html'), 'utf8'), commits
  ));
  for (const file of fs.readdirSync(root).filter(name => name.endsWith('.html'))) {
    fs.writeFileSync(path.join(output, file), renderHeader(
      fs.readFileSync(path.join(output, file), 'utf8'), file, commits
    ));
  }
  console.log(`Built Version ${firstVersion - 1 + commits.length} with ${commits.length} automatic history entries.`);
}

module.exports = { versionEntries, renderHistory, renderHeader };
if (require.main === module) build();
