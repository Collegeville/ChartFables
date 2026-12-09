// ChartFables: is the picture telling the truth about the numbers? Built on FablesCore, which does
// the page shell, daily pick, weekly ramp, Unlimited, sharing, streaks, Stats and Help. This file
// supplies the settings, how a question is drawn (with its chart or table), how an answer is
// checked, and the "How to read it" explanation with its sources.
//
// index.html plays puzzles/bank.js (reviewed questions only). preview.html plays
// puzzles/preview.js (drafts included) under its own saved data, so trying drafts never touches
// real results. Drafts are marked on screen.
(function () {
  'use strict';
  const PREVIEW = window.CHARTFABLES_PREVIEW ?? null;
  const bank = PREVIEW ?? window.CHARTFABLES_BANK;
  const TYPES = bank.types ?? {};
  const STYLES = bank.styles ?? {};

  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    node.append(...children.flat().filter((c) => c != null && c !== false));
    return node;
  }

  const typeName = (q) => TYPES[q.type]?.name ?? q.type;
  // A table or figure a passage describes: shown as a small table, and said in words too.
  const tableFor = (t) => el('figure', { class: 'cf-table' },
    el('div', { class: 'cf-table-scroll', tabindex: '0', role: 'region', 'aria-label': t.caption },
      el('table', {},
        el('caption', {}, t.caption),
        el('thead', {}, el('tr', {}, t.columns.map((c) => el('th', { scope: 'col' }, c)))),
        el('tbody', {}, t.rows.map((r) => el('tr', {}, r.map((v, i) => el(i ? 'td' : 'th', i ? {} : { scope: 'row' }, v))))))),
    el('figcaption', { class: 'cf-table-words' }, el('span', {}, 'In words: '), t.words));
  // A chart, drawn by tools/build-bank.js from the question's own data (tools/chart.js escapes
  // every label), with the same chart said in words.
  const chartFor = (c) => {
    const holder = document.createElement('div');
    holder.className = 'cf-chart-box';
    holder.innerHTML = c.svg;
    return el('figure', { class: 'cf-figure' },
      el('figcaption', { class: 'cf-chart-title' }, c.title),
      holder,
      el('p', { class: 'cf-table-words' }, el('span', {}, 'In words: '), c.words));
  };
  const badge = (q) => el('p', { class: 'cf-meta' },
    el('span', { class: 'cf-badge', 'aria-hidden': 'true' }, TYPES[q.type]?.badge ?? ''),
    el('span', {}, `${typeName(q)} · ${STYLES[q.style]?.name ?? q.style}`),
    q.review === 'draft' ? el('span', { class: 'cf-draft' }, 'Draft, not yet reviewed') : null);

  Fables.start({
    game: {
      id: PREVIEW ? 'chartfables-preview' : 'chartfables',
      name: 'ChartFables',
      tagline: 'Is the picture telling the truth about the numbers?',
      icon: 'icons/icon.svg',
      color: '#6b4423',
      colorDark: '#e5bf94',
      year: 2026,
      maxAttempts: 2,
      url: 'https://collegeville.github.io/ChartFables/',
      feedbackUrl: 'https://github.com/Collegeville/ChartFables/issues/new?title=Puzzle%20{id}%20({serial})',
      version: bank.version, // stamped by the publish; none when opened from disk
      conceptLabels: Object.fromEntries(Object.entries(TYPES).map(([id, t]) => [id, t.name])),
      levelLabels: Object.fromEntries(Object.values(STYLES).map((s) => [s.level, s.name])),
      help: `
        <h2>How to play</h2>
        <p>Each day brings three or four short questions about charts, figures and tables: is the
        picture drawn to scale, is it the right kind of chart, does the text say only what the
        table shows, how sure is it, and is it designed for its reader? Tap the answer you think
        is best. You get two tries when there are four choices, one when there are fewer.</p>
        <p>Questions come in three styles: an <strong>assumption check</strong> states a common
        belief about charts and asks what the guidance actually says; a <strong>scene</strong>
        describes an everyday situation and asks for the most sensible response; and
        <strong>spot the flaw</strong> shows a figure and asks what is wrong with it, if
        anything. Sometimes nothing is: an honest chart can look undramatic.</p>
        <p>Every chart is drawn from the numbers in the question, and every chart is also said in
        words. <strong>Read the Table</strong> 🧾 questions show a short passage from an invented
        paper with its table, and ask which sentence the table doesn't support.</p>
        <p>After each question, <strong>How to read it</strong> explains the answer and names its
        source, with a link. The wrong answers are common mistakes.</p>
        ${PREVIEW ? '<p><strong>This is the preview.</strong> It plays every question, drafts included, and keeps its results apart from the real game.</p>' : ''}`,
      about: `
        <h2>Why these puzzles</h2>
        <p>Charts, figures and tables are how most of us meet numbers at work: in reports,
        slides, papers and the news. A chart made from accurate numbers can still mislead, and
        reading one well is a professional skill, whether or not you do research. ChartFables
        keeps that skill sharp, a few questions a day. It is for practice and fun, never for
        grading.</p>
        <h2>What you'll learn</h2>
        <ol>
          <li><strong>Honest scales:</strong> when an axis must start at zero, and what drawing by area does to a comparison.</li>
          <li><strong>The right chart:</strong> when a pie works, and why small samples deserve every point.</li>
          <li><strong>Reading the table:</strong> checking each summary word against the numbers.</li>
          <li><strong>Uncertainty:</strong> what error bars show, and what overlapping intervals don't.</li>
          <li><strong>Design for the reader:</strong> captions, units, audience and color.</li>
          <li><strong>Maps and rates:</strong> counts against rates, and maps that only show where people live.</li>
        </ol>
        <p>Every question traces to a named source, such as a data visualization textbook or a
        published guideline, and every chart is drawn from invented numbers in the question; no
        real chart, paper or person is used as a bad example.</p>`,
    },

    bank,

    render(q, area, play) {
      const choices = el('ol', { class: 'cf-choices', 'aria-label': 'Choices' }, q.choices.map((text, i) => {
        const reveal = play.done && i === q.answer;
        const tried = play.answers.includes(i) && !reveal;
        return el('li', {}, el('button', {
          type: 'button',
          class: `cf-choice${tried ? ' tried' : ''}${reveal ? ' is-answer' : ''}`,
          disabled: play.done || play.answers.includes(i),
          'aria-label': `${'ABCD'[i]}: ${text}${tried && !reveal ? ', already tried' : ''}${reveal ? ', the best answer' : ''}`,
          onclick: () => play.submit(i),
        }, el('span', { class: 'cf-letter', 'aria-hidden': 'true' }, 'ABCD'[i]), el('span', {}, text)));
      }));
      area.append(
        badge(q),
        el('div', { class: `cf-card cf-${q.style}` }, el('p', { class: 'cf-lead' }, q.lead), el('p', { class: 'cf-prompt' }, q.prompt), q.chart ? chartFor(q.chart) : null, q.table ? tableFor(q.table) : null),
        el('p', { class: 'cf-ask' }, q.ask),
        choices,
      );
    },

    check(q, answer) {
      return answer === q.answer ? { correct: true, mark: 'hit' } : { correct: false, mark: 'miss' };
    },

    conceptOf: (q) => q.type,

    // "How to read it": the explanation and its named sources, after each question.
    resultNote(q, { screen }) {
      if (screen !== 'puzzle' || !q.researchShows) return [];
      return [el('section', { class: 'cf-shows', 'aria-label': 'How to read it' },
        el('h3', {}, 'How to read it'),
        el('p', {}, q.researchShows),
        q.note ? el('p', { class: 'cf-note' }, q.note) : null,
        el('ul', { class: 'cf-sources' }, q.sources.map((s) => el('li', {},
          el('span', {}, s.citation, ' '),
          el('a', { href: s.url, target: '_blank', rel: 'noopener' }, 'Read the source'),
          s.checked ? el('span', { class: 'cf-checked' }, ` (policy checked ${s.checked})`) : null))))];
    },
  });
})();
