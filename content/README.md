# ChartFables content

> **Spoiler notice:** the puzzles and their answers are open content, and you're welcome to browse them. Reading ahead will spoil your own fun, so play first: [play ChartFables](https://collegeville.github.io/ChartFables/).

Every question lives here, one entry per question, in plain YAML you can edit on github.com. The format is ResearchFables' format, with charts added.

- `types.yml`: the six puzzle types, each with a name and badge. A new type is one entry here and one file in `questions/`.
- `styles.yml`: the three question styles (assumption check, scene, spot the flaw).
- `sources.yml`: every source a question may cite, with its link, the date it was checked, and whether it was verified.
- `questions/`: one file per type.

## A question

```yaml
- id: hs-002                   # never change it once the question is published
  origin: ResearchFables/stat-007  # only for the 26 questions seeded from ResearchFables
  type: honest-scales          # honest-scales | right-chart | read-the-table | uncertainty | design-for-reader | maps-and-rates
  style: spot-the-flaw         # assumption-check | scene | spot-the-flaw
  prompt: "The belief, scene, or figure the player reads."
  ask: "Optional: replaces the style's usual question."
  chart: ...                   # optional: see below
  chart_claims: ...            # required with a chart
  arithmetic: ...              # optional: sums, rates and percentages the text states
  choices:                     # two to four; exactly one has best: true. The game shuffles them.
    - text: "The best answer."
      best: true
    - text: "A common mistake."
  research_shows: >
    The explanation, in our own words, naming what the source says.
  sources: [wilke-proportional-ink]
  moral: One line to remember.
  review: draft                # draft | reviewed
  reviewed_by: ""
```

## Charts

A chart is a small data table. The build draws it (`tools/chart.js`) and shows the same chart in words beside it.

```yaml
  chart:
    kind: bar                  # bar | line | dots | pie | squares | tiles
    title: Weekly sign-ups
    labels: [Before, After]
    values: [102, 108]
    axis: [100, 110]           # where the vertical axis starts and ends
    ticks: [100, 105, 110]
    highlight: After           # optional: one bar in the accent color
    errors: [2, 2]             # bar: optional error bars, half-widths
    words: "Before, 102 a week; after, 108. The axis runs from 100 to 110."
  chart_claims:
    - drawn_ratio: [After, Before]   # drawn height (or area, for squares) of After over Before
      equals: 4
    - baseline: 100
      is: true
```

- **Kinds:** `bar`; `line` (`series:` a list of `name` and `values`); `dots` (`groups:` a list of `name` and `values`, with `mean: true` to draw each group's mean); `pie`; `squares` (`sized_by: side` or `area`); `tiles` (a map of invented districts: `regions:` a list of `name`, `value`, `row`, `col`, and `bins:` the shading steps).
- **Chart claims** (`equals:` or `not:`, rounded to `round` places, default 2; or `is: true` / `is: false`): `drawn_ratio`, `value_ratio`, `lie_factor` (Tufte's, from the first label to the second), `baseline`, `slice_percent`, `darkest`.
- **Arithmetic claims** work as in Read the Table, below, on any type.

## Read the Table questions

These follow ResearchFables' Reading Papers rules exactly (the code is shared): a short invented passage of three to five sentences, the choices are its own sentences (or "Nothing here goes beyond the evidence."), and `kind:` is `table`, `sound`, `overclaiming` or `too-smooth`. A table question needs its full table (`caption`, `columns`, `rows`, `words`) and arithmetic claims.

- **Arithmetic claims:** one operation each: `sum`, `product`, `mean`, `difference`, `ratio` (with optional `scale`), `percent`, `percent_change` with `equals:` or `not:`; or `greater`, `increasing`, `contains` (with `value:`) with `is: true` or `is: false`.

## Rules the build enforces

`node tools/build-bank.js` (and every test run) stops with a list of problems if any question:

- has no source, cites an unknown source, or has no `review` field;
- has an unknown type or style, a repeated id, or not exactly one best choice;
- is marked `reviewed` without `reviewed_by`, or cites a source marked `verified: no`;
- has a chart with a value missing from its words, a value outside its axis, no chart claims, or a chart claim the drawing doesn't bear out;
- has an arithmetic claim that is wrong when computed;
- uses a number in a chart or arithmetic claim that isn't in the question's own text;
- breaks a Read the Table rule (above).

## Rules for writers

1. Every question traces to a named source shown in the explanation: a data visualization textbook, a published guideline or study, or Mike's course material in Corpus. Write in our own words; never copy passages or figures.
2. Settled content only. If experts openly disagree, leave it out.
3. Every chart is drawn here from invented numbers. No real charts, papers, companies or people as bad examples.
4. Wrong answers are common mistakes, not foolish ones. Where an honest chart fits, let "nothing is wrong" be the best answer sometimes.
