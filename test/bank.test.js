'use strict';
// ChartFables checks: the content reader, the content rules, the charts and their claims, the two
// banks, the seed questions from ResearchFables, and the published site (reviewed questions only).
const test = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, writeFileSync, readFileSync, cpSync, existsSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const Fables = require('../fables-core/fables.js');
const { parseYaml } = require('../tools/yaml.js');
const { loadContent, checkArithmetic } = require('../tools/content.js');
const { renderChart, checkQuestion } = require('../tools/chart.js');
const { build, buildBank, intoDays, loadBank, FILES } = require('../tools/build-bank.js');

const ROOT = join(__dirname, '..');
const load = (root = ROOT) => loadContent(root, { checkQuestion });

test('the content reader handles what the content files use, and names the line of a mistake', () => {
  const text = [
    '# a comment',
    '- id: q-1',
    '  tags: [a, "b, c"]',
    '  prompt: "Say \\"hi\\"" # trailing comment',
    '  long: >',
    '    one line',
    '    and the next',
    '  chart:',
    '    kind: tiles',
    '    regions:',
    '      - name: North',
    '        value: 3',
    '- id: q-2',
    '  empty: ""',
  ].join('\n');
  assert.deepEqual(parseYaml(text), [
    { id: 'q-1', tags: ['a', 'b, c'], prompt: 'Say "hi"', long: 'one line and the next', chart: { kind: 'tiles', regions: [{ name: 'North', value: 3 }] } },
    { id: 'q-2', empty: '' },
  ]);
  assert.throws(() => parseYaml('- id: a\n  prompt: "unclosed', 'x.yml'), /x\.yml:2:/);
});

test('the committed content passes every check, charts included', () => {
  assert.deepEqual(load().errors, []);
});

// A copy of the content with one question's YAML edited as text, to check each rule catches its problem.
function withEdit(file, id, edit) {
  const root = mkdtempSync(join(tmpdir(), 'chartfables-'));
  cpSync(join(ROOT, 'content'), join(root, 'content'), { recursive: true });
  const path = join(root, 'content', 'questions', file);
  const text = readFileSync(path, 'utf8');
  const start = text.indexOf(`- id: ${id}\n`);
  const end = text.indexOf('\n- id: ', start + 1);
  const block = text.slice(start, end < 0 ? undefined : end);
  writeFileSync(path, text.replace(block, edit(block)));
  try { return load(root).errors; } finally { rmSync(root, { recursive: true }); }
}

test('the shared rules: a source, one best answer, a known type, a reviewer, verified sources', () => {
  assert.deepEqual(withEdit('honest-scales.yml', 'hs-006', (b) => b), []);
  assert.ok(withEdit('honest-scales.yml', 'hs-006', (b) => b.replace('sources: [wilke-no-3d]', 'sources: []')).some((e) => /no source/.test(e)));
  assert.ok(withEdit('honest-scales.yml', 'hs-006', (b) => b.replace('sources: [wilke-no-3d]', 'sources: [nowhere-2020]')).some((e) => /unknown source/.test(e)));
  assert.ok(withEdit('honest-scales.yml', 'hs-006', (b) => b.replace('    - text: "Yes. The slices', '    - best: true\n      text: "Yes. The slices')).some((e) => /exactly one choice/.test(e)));
  assert.ok(withEdit('honest-scales.yml', 'hs-006', (b) => b.replace('type: honest-scales', 'type: astrology')).some((e) => /unknown type/.test(e)));
  assert.ok(withEdit('honest-scales.yml', 'hs-006', (b) => b.replace('reviewed_by: MAH', 'reviewed_by: ""')).some((e) => /needs reviewed_by/.test(e)));
});

test('chart rules catch a claim the drawing does not bear out', () => {
  // The headline question: drawn 4 times as tall, from an axis at 100.
  const block = (e) => withEdit('honest-scales.yml', 'hs-002', e);
  assert.ok(block((b) => b.replace('      equals: 4\n', '      equals: 6\n')).some((e) => /chart claim is wrong: drawn_ratio/.test(e)), 'a wrong drawn ratio');
  assert.ok(block((b) => b.replace('axis: [100, 110]', 'axis: [0, 110]')).some((e) => /chart claim is wrong/.test(e)), 'the axis moved under the claim');
  assert.ok(block((b) => b.replace('values: [102, 108]', 'values: [102, 109]')).some((e) => /109 is not in its words/.test(e)), 'a value not said in words');
  assert.ok(block((b) => b.replace(/  chart_claims:[\s\S]*?equals: 1\.06\n/, '')).some((e) => /needs chart_claims/.test(e)), 'a chart with no claims');
  assert.ok(block((b) => b.replace('values: [102, 108]', 'values: [102, 118]').replace('and 108', 'and 118')).some((e) => /outside the axis/.test(e)), 'a value off the axis');
  assert.ok(block((b) => b.replace('drawn_ratio: [After, Before]', 'drawn_ratio: [After, During]')).some((e) => /"During", which is not in the chart/.test(e)));
  assert.ok(withEdit('maps-and-rates.yml', 'mr-001', (b) => b.replace('darkest: Northgate', 'darkest: Eastfield')).some((e) => /darkest/.test(e)), 'the wrong darkest region');
  assert.ok(withEdit('right-chart.yml', 'rc-005', (b) => b.replace('slice_percent: Apples\n      equals: 18', 'slice_percent: Apples\n      equals: 17')).some((e) => /slice_percent/.test(e)));
  assert.ok(withEdit('honest-scales.yml', 'hs-004', (b) => b.replace('lie_factor: [2020, 2025]\n      equals: 3', 'lie_factor: [2020, 2025]\n      equals: 1')).some((e) => /lie_factor/.test(e)));
});

test('arithmetic is checked on every type, with every number in the question text', () => {
  assert.ok(withEdit('maps-and-rates.yml', 'mr-001', (b) => b.replace('equals: 12', 'equals: 11')).some((e) => /arithmetic is wrong/.test(e)));
  assert.ok(withEdit('maps-and-rates.yml', 'mr-001', (b) => b.replace('ratio: [240, 20000]', 'ratio: [250, 20000]')).some((e) => /250/.test(e)));
});

test('the drawing measures what it draws', () => {
  const bar = renderChart({ kind: 'bar', title: 't', labels: ['A', 'B'], values: [102, 108], axis: [100, 110] });
  assert.equal(Math.round((bar.marks.B.drawn / bar.marks.A.drawn) * 100) / 100, 4);
  assert.equal(bar.baseline, 100);
  const sq = renderChart({ kind: 'squares', title: 't', labels: ['A', 'B'], values: [2, 4], sized_by: 'area' });
  assert.equal(Math.round((sq.marks.B.drawn / sq.marks.A.drawn) * 100) / 100, 2, 'sized by area, the area tracks the value');
  const pie = renderChart({ kind: 'pie', title: 't', labels: ['A', 'B'], values: [1, 3] });
  assert.equal(pie.marks.B.drawn, 75);
  // Labels are text, never markup.
  const sneaky = renderChart({ kind: 'bar', title: '<b>', labels: ['<script>x</script>'], values: [1] });
  assert.ok(!sneaky.svg.includes('<script>') && !sneaky.svg.includes('<b>'));
});

test('the seeds from ResearchFables keep their wording, sources and morals, each with its origin', () => {
  const seeds = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'seeds-from-researchfables.json'), 'utf8'));
  const withOrigin = load().questions.filter((q) => q.origin);
  assert.equal(withOrigin.length, 26);
  assert.deepEqual(withOrigin.map((q) => q.origin.split('/')[1]).sort(), Object.keys(seeds).sort());
  for (const q of withOrigin) {
    const s = seeds[q.origin.split('/')[1]];
    for (const k of ['prompt', 'choices', 'research_shows', 'moral', 'sources', 'style']) assert.deepEqual(q[k], s[k], `${q.id} ${k}`);
    for (const k of ['ask', 'table', 'arithmetic', 'kind']) assert.deepEqual(q[k] ?? null, s[k], `${q.id} ${k}`);
    assert.equal(q.review, 'reviewed', q.id);
  }
});

test('the committed banks are what the builder makes', () => {
  const built = JSON.parse(JSON.stringify(build()));
  assert.deepEqual(loadBank(FILES.bank.file, FILES.bank.variable), built.bank);
  assert.deepEqual(loadBank(FILES.preview.file, FILES.preview.variable), built.preview);
});

test('the published bank holds reviewed questions only; the preview holds every question', () => {
  const { content } = build();
  const bank = loadBank(FILES.bank.file, FILES.bank.variable);
  const preview = loadBank(FILES.preview.file, FILES.preview.variable);
  const parts = (b) => [...b.daily.flatMap((d) => d.parts), ...b.unlimited];
  assert.ok(parts(bank).every((p) => p.review === 'reviewed'));
  assert.equal(preview.unlimited.length, content.questions.length);
  for (const d of preview.daily) assert.ok(d.parts.length >= 3 && d.parts.length <= 4, d.id);
  for (const p of parts(preview)) {
    assert.ok(p.researchShows && p.moral && p.sources.length, p.id);
    assert.ok(p.sources.every((s) => s.citation && /^https:\/\//.test(s.url)), p.id);
    assert.ok(Number.isInteger(p.answer) && p.answer < p.choices.length, p.id);
    if (p.chart) assert.ok(p.chart.svg.startsWith('<svg') && p.chart.words && p.chart.title, p.id);
  }
});

test('days take three or four questions; a remainder waits', () => {
  const sizes = (n) => intoDays(Array.from({ length: n }, (_, i) => i)).map((d) => d.length);
  assert.deepEqual(sizes(7), [4, 3]);
  assert.deepEqual(sizes(12), [3, 3, 3, 3]);
  assert.deepEqual(sizes(2), []);
});

test('at launch, reviewed questions make a valid bank, and a played day never changes', () => {
  const { content } = build();
  const reviewed = content.questions.map((q) => ({ ...q, review: 'reviewed', reviewed_by: 'test' }));
  const opts = { firstDay: '2027-01-04', committed: null, name: 'test' };
  const first = buildBank(reviewed, content, { ...opts, today: '2027-01-04' });
  assert.deepEqual(Fables.validateBank(first), { ok: true, errors: [] });
  const tomorrow = buildBank(reviewed, content, { ...opts, today: '2027-01-05', committed: first });
  assert.deepEqual(tomorrow, first);
  const gone = first.daily[3].parts[0].qid;
  const fewer = buildBank(reviewed.filter((q) => q.id !== gone), content, { ...opts, today: '2027-01-05', committed: first });
  assert.deepEqual(fewer.daily.slice(0, 3), first.daily.slice(0, 3));
  assert.ok(fewer.daily.every((d) => d.parts.every((p) => p.qid !== gone)));
});

test('the published site holds reviewed puzzles only, never the preview, the review page or the content', () => {
  const out = mkdtempSync(join(tmpdir(), 'chartfables-site-'));
  try {
    const { siteBuilder } = require('../fables-core/build-site.js');
    siteBuilder({ root: ROOT, bank: 'CHARTFABLES_BANK' }).buildSite('2026-12-14', out);
    assert.ok(existsSync(join(out, 'index.html')));
    for (const f of ['preview.html', 'review.html', join('puzzles', 'preview.js'), 'content']) assert.ok(!existsSync(join(out, f)), f);
    assert.ok(!readFileSync(join(out, 'puzzles', 'bank.js'), 'utf8').includes('"draft"'));
  } finally {
    rmSync(out, { recursive: true });
  }
});

test('the arithmetic checker computes each operation', () => {
  const ok = (c) => checkArithmetic(c).ok === true;
  assert.ok(ok({ sum: [58, 60], equals: 118 }));
  assert.ok(!ok({ sum: [58, 60], equals: 120 }));
  assert.ok(ok({ percent: [30, 120], equals: 25 }));
  assert.ok(ok({ percent_change: [80, 100], equals: 25 }));
  assert.ok(ok({ ratio: [3, 1000], scale: 1000, equals: 3 }));
  assert.ok(ok({ contains: [8, 20], value: 14, is: true }));
});

test('the vendored core matches its VERSION', () => {
  assert.equal(Fables.VERSION, readFileSync(join(ROOT, 'fables-core', 'VERSION'), 'utf8').trim());
});
