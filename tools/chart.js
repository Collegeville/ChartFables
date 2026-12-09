// Draws ChartFables charts and checks what questions claim about them.
//
// A question's `chart:` is a small data table; renderChart draws it as an inline SVG and returns
// what it drew: for each label, the drawn height, area or angle, measured from the drawing itself.
// A question's `chart_claims:` say what the explanation claims about the picture (how many times
// taller one bar is drawn, where the axis starts, which region is darkest), and checkQuestion
// stops the build on any claim the drawing doesn't bear out. No images of real charts: every
// chart is drawn here from numbers in the question.
//
// Chart kinds (every value must also appear in `words`, the same chart said in a sentence):
//   bar      labels, values, axis: [from, to], ticks, errors (half-widths), highlight (a label),
//            log: true (a log axis; heights are measured in powers of ten from `from`)
//   line     labels (x), series: [{name, values}], axis, ticks, fill: true (shade under one series)
//   dots     groups: [{name, values}], axis, ticks, mean: true (draw each group's mean)
//   pie      labels, values
//   squares  labels, values, sized_by: side | area (side: the side grows with the value, so the
//            area grows with its square; area: the area grows with the value)
//   tiles    a map of invented regions: regions: [{name, value, row, col}], bins: [b1, b2, ...]
//            (a region is shaded by the bin its value falls in; darker is more)
//
// Chart claims, each with equals: / not: (rounded to `round` places, default 2) or is: true/false:
//   drawn_ratio: [A, B]     drawn height (bar, line point) or area (squares) of A over B's
//   value_ratio: [A, B]     the data value of A over B's
//   lie_factor: [A, B]      Tufte's lie factor from A to B: the change as drawn over the change
//                           in the data, each relative to A
//   baseline: x             the axis starts at x (is: true or false)
//   slice_percent: A        the share of the circle A's slice takes, in percent
//   darkest: A              A is drawn in the darkest shade, alone (is: true or false)
'use strict';
const { checkArithmetic, numbersIn } = require('./content.js');

const W = 320;
const H = 200;
const M = { top: 12, right: 12, bottom: 30, left: 44 };
const PW = W - M.left - M.right;
const PH = H - M.top - M.bottom;
const KINDS = ['bar', 'line', 'dots', 'pie', 'squares', 'tiles'];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r1 = (x) => Math.round(x * 10) / 10;
const fmt = (x) => (Number.isInteger(x) ? x.toLocaleString('en-US') : String(x));

function axisOf(spec, values) {
  const [from, to] = spec.axis ?? [0, Math.max(...values)];
  const ticks = spec.ticks ?? [from, to];
  const f = spec.log ? Math.log10 : (v) => v;
  const y = (v) => M.top + PH - ((f(v) - f(from)) / (f(to) - f(from))) * PH;
  const lines = ticks.map((t) => `<line class="cf-grid" x1="${M.left}" x2="${W - M.right}" y1="${r1(y(t))}" y2="${r1(y(t))}"/><text class="cf-tick" x="${M.left - 6}" y="${r1(y(t)) + 4}" text-anchor="end">${esc(fmt(t))}${esc(spec.unit ?? '')}</text>`).join('');
  return { from, to, y, svg: lines + `<line class="cf-axis" x1="${M.left}" x2="${W - M.right}" y1="${M.top + PH}" y2="${M.top + PH}"/>` };
}
// An x label; with many labels, alternate two rows so they don't overlap.
const xLabel = (x, text, i = 0, n = 1) => `<text class="cf-label" x="${r1(x)}" y="${n > 5 && i % 2 ? H - 2 : H - 14}" text-anchor="middle">${esc(text)}</text>`;

const DRAW = {
  bar(spec) {
    const ax = axisOf(spec, spec.values);
    const n = spec.labels.length;
    const slot = PW / n;
    const bw = Math.min(56, slot * 0.6);
    const marks = {};
    let body = '';
    spec.labels.forEach((label, i) => {
      const v = spec.values[i];
      const x = M.left + slot * i + (slot - bw) / 2;
      const top = ax.y(v);
      const h = M.top + PH - top;
      marks[label] = { value: v, drawn: h };
      body += `<rect class="cf-bar${String(spec.highlight) === String(label) ? ' cf-hi' : ''}" x="${r1(x)}" y="${r1(top)}" width="${r1(bw)}" height="${r1(h)}"/>`;
      if (spec.errors) {
        const e = spec.errors[i];
        const cx = x + bw / 2;
        body += `<path class="cf-err" d="M${r1(cx)} ${r1(ax.y(v + e))}V${r1(ax.y(v - e))}M${r1(cx - 6)} ${r1(ax.y(v + e))}h12M${r1(cx - 6)} ${r1(ax.y(v - e))}h12"/>`;
      }
      body += xLabel(x + bw / 2, label);
    });
    return { svg: ax.svg + body, marks, baseline: ax.from };
  },
  line(spec) {
    const all = spec.series.flatMap((s) => s.values);
    const ax = axisOf(spec, all);
    const n = spec.labels.length;
    const x = (i) => M.left + 14 + (i * (PW - 28)) / Math.max(1, n - 1);
    const marks = {};
    let body = spec.labels.map((l, i) => xLabel(x(i), l, i, n)).join('');
    spec.series.forEach((s, k) => {
      const pts = s.values.map((v, i) => [x(i), ax.y(v)]);
      if (spec.fill && k === 0) body += `<polygon class="cf-area" points="${r1(pts[0][0])},${M.top + PH} ${pts.map(([a, b]) => `${r1(a)},${r1(b)}`).join(' ')} ${r1(pts.at(-1)[0])},${M.top + PH}"/>`;
      body += `<polyline class="cf-line cf-s${k}" points="${pts.map(([a, b]) => `${r1(a)},${r1(b)}`).join(' ')}"/>`;
      body += pts.map(([a, b]) => `<circle class="cf-pt cf-s${k}" cx="${r1(a)}" cy="${r1(b)}" r="3"/>`).join('');
      if (spec.series.length > 1) {
        // Label each line at the end where the lines are farthest apart, so labels don't collide.
        const spread = (i) => Math.max(...spec.series.map((t) => t.values[i])) - Math.min(...spec.series.map((t) => t.values[i]));
        const atEnd = spread(n - 1) >= spread(0);
        const [px, py] = atEnd ? pts.at(-1) : pts[0];
        body += `<text class="cf-key cf-s${k}" x="${r1(px)}" y="${r1(py) - 8}" text-anchor="${atEnd ? 'end' : 'start'}">${esc(s.name)}</text>`;
      }
      s.values.forEach((v, i) => { marks[spec.series.length > 1 ? `${s.name} ${spec.labels[i]}` : String(spec.labels[i])] = { value: v, drawn: M.top + PH - ax.y(v) }; });
    });
    return { svg: ax.svg + body, marks, baseline: ax.from };
  },
  dots(spec) {
    const ax = axisOf(spec, spec.groups.flatMap((g) => g.values));
    const slot = PW / spec.groups.length;
    const marks = {};
    let body = '';
    spec.groups.forEach((g, i) => {
      const cx = M.left + slot * i + slot / 2;
      // Spread the points side by side, so every one shows even when values are close.
      g.values.forEach((v, k) => {
        const dx = (k - (g.values.length - 1) / 2) * 9;
        body += `<circle class="cf-dot" cx="${r1(cx + dx)}" cy="${r1(ax.y(v))}" r="3.5"/>`;
      });
      const mean = g.values.reduce((s, v) => s + v, 0) / g.values.length;
      const half = Math.max(18, g.values.length * 5 + 6);
      if (spec.mean) body += `<line class="cf-mean" x1="${r1(cx - half)}" x2="${r1(cx + half)}" y1="${r1(ax.y(mean))}" y2="${r1(ax.y(mean))}"/>`;
      marks[g.name] = { value: mean, drawn: M.top + PH - ax.y(mean) };
      body += xLabel(cx, g.name);
    });
    return { svg: ax.svg + body, marks, baseline: ax.from };
  },
  pie(spec) {
    const total = spec.values.reduce((s, v) => s + v, 0);
    const cx = W / 2;
    const cy = H / 2;
    const R = 78;
    let a0 = -Math.PI / 2;
    const marks = {};
    let body = '';
    spec.labels.forEach((label, i) => {
      const v = spec.values[i];
      const a1 = a0 + (v / total) * 2 * Math.PI;
      const p = (a, r = R) => `${r1(cx + r * Math.cos(a))} ${r1(cy + r * Math.sin(a))}`;
      body += `<path class="cf-slice cf-s${i}" d="M${cx} ${cy}L${p(a0)}A${R} ${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)}Z"/>`;
      const mid = (a0 + a1) / 2;
      const [lx, ly] = p(mid, R + 14).split(' ').map(Number);
      body += `<text class="cf-label" x="${lx}" y="${ly + 4}" text-anchor="${Math.cos(mid) > 0.2 ? 'start' : Math.cos(mid) < -0.2 ? 'end' : 'middle'}">${esc(label)}</text>`;
      marks[label] = { value: v, drawn: ((a1 - a0) / (2 * Math.PI)) * 100 };
      a0 = a1;
    });
    return { svg: body, marks, baseline: null };
  },
  squares(spec) {
    const max = Math.max(...spec.values);
    const slot = PW / spec.labels.length;
    const maxSide = Math.min(PH - 6, slot * 0.9);
    const marks = {};
    let body = '';
    spec.labels.forEach((label, i) => {
      const v = spec.values[i];
      const side = spec.sized_by === 'area' ? maxSide * Math.sqrt(v / max) : maxSide * (v / max);
      const x = M.left + slot * i + (slot - side) / 2;
      body += `<rect class="cf-bar${String(spec.highlight) === String(label) ? ' cf-hi' : ''}" x="${r1(x)}" y="${r1(M.top + PH - side)}" width="${r1(side)}" height="${r1(side)}"/>`;
      body += xLabel(M.left + slot * i + slot / 2, label);
      marks[label] = { value: v, drawn: side * side };
    });
    return { svg: `<line class="cf-axis" x1="${M.left}" x2="${W - M.right}" y1="${M.top + PH}" y2="${M.top + PH}"/>` + body, marks, baseline: null };
  },
  tiles(spec) {
    const rows = Math.max(...spec.regions.map((r) => r.row)) + 1;
    const cols = Math.max(...spec.regions.map((r) => r.col)) + 1;
    const size = Math.min((H - 40) / rows, (W - 20) / cols);
    const x0 = (W - size * cols) / 2;
    const shade = (v) => spec.bins.filter((b) => v >= b).length; // 0 = lightest
    const marks = {};
    let body = '';
    for (const r of spec.regions) {
      const s = shade(r.value);
      const x = x0 + r.col * size;
      const y = 6 + r.row * size;
      body += `<rect class="cf-tile cf-b${s}" x="${r1(x + 2)}" y="${r1(y + 2)}" width="${r1(size - 4)}" height="${r1(size - 4)}" rx="4"/>`;
      body += `<text class="cf-tile-label cf-lb${s}" x="${r1(x + size / 2)}" y="${r1(y + size / 2 + 4)}" text-anchor="middle">${esc(r.name)}</text>`;
      marks[r.name] = { value: r.value, shade: s };
    }
    const keyY = 6 + rows * size + 12;
    const edges = [null, ...spec.bins];
    const lx = 14;
    const step = (W - 2 * lx) / edges.length;
    body += edges.map((b, i) => `<rect class="cf-tile cf-b${i}" x="${r1(lx + i * step)}" y="${r1(keyY)}" width="12" height="12" rx="2"/><text class="cf-tick" x="${r1(lx + i * step + 16)}" y="${r1(keyY + 10)}">${i === 0 ? `under ${fmt(spec.bins[0])}` : `${fmt(b)}+`}</text>`).join('');
    return { svg: body, marks, baseline: null, height: keyY + 20 };
  },
};

function renderChart(spec) {
  const drawn = DRAW[spec.kind](spec);
  const h = drawn.height ?? H;
  const svg = `<svg class="cf-chart" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(spec.title)}" xmlns="http://www.w3.org/2000/svg">${drawn.svg}</svg>`;
  return { svg, marks: drawn.marks, baseline: drawn.baseline };
}

// Every value the chart holds, for the "said in words" rule.
function valuesOf(spec) {
  switch (spec.kind) {
    case 'line': return spec.series.flatMap((s) => s.values);
    case 'dots': return spec.groups.flatMap((g) => g.values);
    case 'tiles': return spec.regions.map((r) => r.value);
    default: return spec.values ?? [];
  }
}

function shapeProblems(spec) {
  const p = [];
  if (!KINDS.includes(spec.kind)) return [`chart kind must be one of ${KINDS.join(', ')}`];
  if (!spec.title) p.push('a chart needs a title');
  if (!spec.words) p.push('a chart needs words: the same chart said in a sentence');
  const nums = (xs) => Array.isArray(xs) && xs.length && xs.every((x) => typeof x === 'number');
  if (['bar', 'pie', 'squares'].includes(spec.kind)) {
    if (!Array.isArray(spec.labels) || !nums(spec.values) || spec.labels.length !== spec.values.length) p.push('a chart needs labels and values, one value per label');
  }
  if (spec.kind === 'line' && (!Array.isArray(spec.labels) || !Array.isArray(spec.series) || spec.series.some((s) => !nums(s.values) || s.values.length !== spec.labels.length))) p.push('a line chart needs labels and series, each with one value per label');
  if (spec.kind === 'dots' && (!Array.isArray(spec.groups) || spec.groups.some((g) => !g.name || !nums(g.values)))) p.push('a dot chart needs groups, each with a name and values');
  if (spec.kind === 'tiles' && (!Array.isArray(spec.regions) || !nums(spec.bins) || spec.regions.some((r) => !r.name || typeof r.value !== 'number' || !Number.isInteger(r.row) || !Number.isInteger(r.col)))) p.push('a tile map needs regions (name, value, row, col) and bins');
  if (spec.errors && (!nums(spec.errors) || spec.errors.length !== spec.values?.length)) p.push('errors needs one number per value');
  if (spec.axis && (!nums(spec.axis) || spec.axis.length !== 2 || spec.axis[0] >= spec.axis[1])) p.push('axis is [from, to], with from below to');
  if (spec.log && !(spec.axis?.[0] > 0)) p.push('a log axis needs an axis starting above zero');
  if (p.length) return p;
  if (spec.axis) {
    const [from, to] = spec.axis;
    const all = [...valuesOf(spec), ...(spec.errors ? spec.values.flatMap((v, i) => [v - spec.errors[i], v + spec.errors[i]]) : [])];
    if (all.some((v) => v < from || v > to)) p.push(`a value falls outside the axis [${from}, ${to}]`);
    for (const t of spec.ticks ?? []) if (t < from || t > to) p.push(`the tick ${t} falls outside the axis`);
  }
  return p;
}

function checkClaim(claim, drawing, spec) {
  const ops = ['drawn_ratio', 'value_ratio', 'lie_factor', 'baseline', 'slice_percent', 'darkest'].filter((k) => k in claim);
  if (ops.length !== 1) return { problem: 'a chart claim needs exactly one of drawn_ratio, value_ratio, lie_factor, baseline, slice_percent, darkest' };
  const op = ops[0];
  const mark = (label) => drawing.marks[String(label)];
  const labels = Array.isArray(claim[op]) ? claim[op] : [claim[op]];
  if (op !== 'baseline') for (const l of labels) if (!mark(l)) return { problem: `${op} names "${l}", which is not in the chart (${Object.keys(drawing.marks).join(', ')})` };
  let got;
  if (op === 'drawn_ratio') got = mark(labels[0]).drawn / mark(labels[1]).drawn;
  if (op === 'value_ratio') got = mark(labels[0]).value / mark(labels[1]).value;
  if (op === 'lie_factor') {
    const [a, b] = labels.map(mark);
    got = ((b.drawn - a.drawn) / a.drawn) / ((b.value - a.value) / a.value);
  }
  if (op === 'slice_percent') got = mark(labels[0]).drawn;
  if (op === 'baseline') got = drawing.baseline === claim.baseline;
  if (op === 'darkest') {
    const top = Math.max(...Object.values(drawing.marks).map((m) => m.shade));
    got = mark(labels[0]).shade === top && Object.values(drawing.marks).filter((m) => m.shade === top).length === 1;
  }
  const numbers = op === 'baseline' ? [claim.baseline] : [];
  if (typeof got === 'boolean') {
    if (typeof claim.is !== 'boolean') return { problem: `${op} needs is: true or is: false` };
    return { ok: got === claim.is, numbers, said: `${op} ${JSON.stringify(claim[op])} is ${got}, not ${claim.is}` };
  }
  const places = claim.round ?? 2;
  const r = Math.round(got * 10 ** places) / 10 ** places;
  if ('equals' in claim) return { ok: r === claim.equals, numbers: [...numbers, claim.equals], said: `${op} ${JSON.stringify(claim[op])} comes to ${r} in the drawing, not ${claim.equals}` };
  if ('not' in claim) return { ok: r !== claim.not, numbers: [...numbers, claim.not], said: `${op} ${JSON.stringify(claim[op])} does come to ${claim.not}` };
  return { problem: `${op} needs equals:, not:, or is:` };
}

// The ChartFables checks for one question, beyond the shared ones in content.js: a chart's shape,
// its values said in words, every chart claim true of the drawing, and arithmetic on any type.
// Every number a claim uses must appear in the question's own text.
function checkQuestion(q, { passageTypes }) {
  const errors = [];
  const shown = new Set(numbersIn([
    q.prompt, q.research_shows, q.note, ...(q.choices ?? []).map((c) => c?.text),
    ...(q.chart ? [q.chart.words, q.chart.title] : []),
    ...(q.table ? [q.table.words, q.table.caption, ...(q.table.rows ?? []).flat()] : []),
  ].filter(Boolean).join(' ')));
  if (q.chart) {
    const shape = shapeProblems(q.chart);
    if (shape.length) return shape;
    const words = new Set(numbersIn(q.chart.words));
    for (const v of valuesOf(q.chart)) if (!words.has(v)) errors.push(`the chart's value ${v} is not in its words`);
    const claims = Array.isArray(q.chart_claims) ? q.chart_claims : [];
    if (!claims.length) errors.push('a chart needs chart_claims, so the build checks what the question says about it');
    const drawing = renderChart(q.chart);
    for (const claim of claims) {
      const r = checkClaim(claim, drawing, q.chart);
      if (r.problem) { errors.push(r.problem); continue; }
      if (!r.ok) errors.push(`chart claim is wrong: ${r.said}`);
      for (const x of r.numbers) if (!shown.has(x)) errors.push(`the number ${x} in a chart claim is not in the question's text`);
    }
  } else if (q.chart_claims) errors.push('chart_claims without a chart');
  // Passage types check their own arithmetic in content.js; here, arithmetic on any other type.
  if (!passageTypes.has(q.type)) {
    for (const claim of Array.isArray(q.arithmetic) ? q.arithmetic : []) {
      const r = checkArithmetic(claim);
      if (r.problem) { errors.push(r.problem); continue; }
      if (!r.ok) errors.push(`arithmetic is wrong: ${r.said}`);
      for (const x of r.numbers) if (!shown.has(x)) errors.push(`the number ${x} in an arithmetic claim is not in the question's text`);
    }
  }
  if (q.origin && !/^ResearchFables\/[a-z]+-\d{3}$/.test(q.origin)) errors.push(`origin must look like ResearchFables/stat-007 (found "${q.origin}")`);
  return errors;
}

module.exports = { renderChart, checkQuestion, checkClaim, valuesOf, KINDS };
