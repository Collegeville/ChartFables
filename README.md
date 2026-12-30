# ChartFables

Is the picture telling the truth about the numbers? A daily puzzle on reading charts, figures and tables: honest scales, the right chart for the job, reading a table, uncertainty, design for the reader, and maps and rates. Part of the Fables family's Professional Skills shelf, built on [FablesCore](https://github.com/Collegeville/FablesCore).

> **Spoiler notice:** the puzzles and their answers are open content, and you're welcome to browse them. Reading ahead will spoil your own fun, so play first: [play ChartFables](https://collegeville.github.io/ChartFables/).

Charts, figures and tables are how most of us meet numbers at work: in reports, slides, papers and the news. A chart made from accurate numbers can still mislead, and reading one well is a professional skill, whether or not you do research. ChartFables is for practice and fun, never for grading.

## Status: live

ChartFables went live on 2026-12-09 with the 26 questions Mike had already reviewed in ResearchFables (moved out in [ResearchFables #20](https://github.com/Collegeville/ResearchFables/pull/20)). As of 2026-12-30 it has **133 reviewed questions** and no drafts waiting: 42 days of daily puzzles, through 2027-01-19, and 133 Unlimited puzzles. When the daily puzzles run out, FablesCore replays the collection until new reviewed questions add days. Unlimited meets the family standard of 100; the daily puzzles are still short of 13 weeks ahead, so the weekly Family check will list ChartFables until more are added.

## How it plays

Each day brings three or four short questions, mixed across six types:

| Type | Badge | About |
| --- | --- | --- |
| Honest Scales | 📏 | Is the picture drawn to the same scale as the numbers? |
| Right Chart | 📊 | Does the kind of chart fit the data and the question? |
| Read the Table | 🧾 | Does the text say only what its table or figure shows? |
| Uncertainty | 🎯 | Error bars, intervals, and how sure a picture really is |
| Design for the Reader | ✏️ | Captions, audience, color and clutter |
| Maps and Rates | 🗺️ | Counts or rates, and maps that only show where people live |

Each question is an **assumption check** (a common belief: what does the guidance say?), a **scene** (an everyday situation: what is the most sensible response?), or **spot the flaw** (a figure: what is wrong with it, if anything?). Every answer is a tap, with two tries when there are four choices. Afterward, **How to read it** explains the answer and names its source with a link. Every question is also in Unlimited, where Skills in Stats tracks each type.

## Charts drawn from data

Every chart is drawn by `tools/chart.js` as an inline SVG from a small data table in the question, and every chart is also said in words. The build measures the drawing and checks what the question claims about it: how many times taller one bar is drawn than another, where the axis starts, the lie factor, a pie slice's share, which region of a map is darkest. It also computes every sum, rate and percentage the question states. A claim that doesn't compute stops the build. There are no images or screenshots of real charts.

Chart kinds: bar (with error bars), line, dots, pie, squares (sized by side or by area) and tile maps of invented districts. The format is in [content/README.md](content/README.md).

## Reviewing questions (GitHub Desktop)

1. In GitHub Desktop, choose the **ChartFables** repository and the branch you were told.
2. Choose **Repository > Show in Finder** and double-click **`review.html`**. It lists every question, drafts first, with its chart, the best answer marked, the explanation and its sources.
3. To play them, double-click **`preview.html`**. It plays every question, drafts included, marked "Draft, not yet reviewed", and keeps its results apart from the real game. Add `?date=2026-12-15` to the address for the second day.
4. To edit a question, open its file in `content/questions/` (in any text editor, or on github.com with the pencil icon).
5. When a question is right, change `review: draft` to `review: reviewed` and put your initials in `reviewed_by`. Then ask Claude to rebuild the bank, which checks every rule, and commit in GitHub Desktop.

## Sources

[content/sources.yml](content/sources.yml) lists every source with its link, the date it was checked, and whether it was verified. The new questions cite Wilke's free online *Fundamentals of Data Visualization* chapter by chapter, Tufte's *The Visual Display of Quantitative Information*, Rougier and colleagues' "Ten Simple Rules for Better Figures", and Weissgerber and colleagues on bar graphs. A reviewed question cannot cite a source marked `verified: no`. Recheck every source at least twice a year.

`tools/content.js` is shared with ResearchFables, EthicsFables, SecurityFables and CheckFables (the Read the Table rules are ResearchFables' Reading Papers rules): keep the copies the same. ChartFables' own checks are in `tools/chart.js`.

## Launching

1. **Enough reviewed questions.** A daily puzzle takes three or four questions. The family standard is 13 weeks of daily puzzles built ahead (about 273 questions at three a day) and 100 Unlimited puzzles; a smaller start works, as ResearchFables did, if Mike agrees.
2. **`LAUNCH_DAY`** in `tools/build-bank.js` is 2026-12-09, the day the game went live. Never change it.
3. **One-time GitHub settings,** on the GitHub website:
   - **Settings > Pages > Build and deployment > Source:** choose **GitHub Actions**.
   - **Settings > Actions > General > Workflow permissions:** tick **Allow GitHub Actions to create and approve pull requests**, so the FablesCore update workflow can open pull requests.
4. Set `active: true` for ChartFables in FablesCore's `registry.json`, and add the game to the Collegeville site's Professional Skills shelf.

## Publishing and FablesCore

`.github/workflows/publish.yml` tests, then builds `dist/` with only reviewed daily puzzles through today, and deploys to GitHub Pages every day and on every push to `main`, but only once `tools/ready.js` finds a reviewed daily puzzle. `preview.html`, `review.html`, `puzzles/preview.js` and `content/` are never published. The `fables-core` folder is FablesCore, kept current by the **Update FablesCore** workflow.

## Tests

`npm test` (Node 20 or later): the content reader; every content rule; the chart rules, each shown catching a planted mistake (a wrong drawn ratio, an axis moved under a claim, a value missing from the words, the wrong darkest region); the drawing measuring what it draws; the 26 seed questions unchanged from ResearchFables; the committed banks matching the content; the published bank holding reviewed questions only; the day layout; and the published site leaving out the preview, the review page and the content.

## License

Code is under the [MIT License](LICENSE). Documents, written content (questions and explanations), images, audio, and video are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); see [LICENSE-CONTENT](LICENSE-CONTENT). © 2026 Michael A. Heroux.

## Image policy

No photos or likenesses of any real person, living or dead, appear in this repo or on anything built from it. All images, including the icon and every chart, are created together with Claude, so Michael A. Heroux owns them and they are licensed CC BY 4.0. No chart or figure from a publication is reproduced; every chart is drawn from invented numbers. The only exception is Michael himself: his standard professional portrait and an occasional informal photo. Any other exception needs Michael's explicit approval for that specific case. Future contributors, including AI coding sessions, must follow this policy.
