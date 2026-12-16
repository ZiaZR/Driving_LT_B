# Šviesa — Lithuanian Driving Theory in English

<img src="public/icons/icon-192.png" alt="Šviesa logo: a traffic light with yellow, green and red lamps" width="72" />

*Šviesa* means "light" in Lithuanian. The logo is a minimal traffic light whose lamps run yellow, green, red — the Lithuanian flag, top to bottom.

A React + Vite + Tailwind CSS study app for the Lithuanian Category B driving theory exam (Regitra format), in English.

## Features

- **Exam Simulator** — 30 questions weighted by the 9 Regitra KET syllabus domains (6/5/4/3/3/3/2/2/2), strict 30-minute countdown with auto-submit, question navigator, flag-for-review, no feedback until submission, pass mark 24/30 (max 6 errors), category breakdown and a one-click **Drill missed questions**.
- **Learning Mode** — filter by any of the 9 categories or the Mistake Bank. Instant validation: correct picks in emerald, wrong picks in crimson, missed correct options in amber, plus the KET rule explanation.
- **Knowledge Flip Cards** — 24 3D flip cards in 6 decks, scheduled with spaced repetition.
- **Junction Trainer** — unlimited generated priority puzzles (easy / medium / hard: T-junctions, bending priority roads, trams, emergency vehicles). Tap the vehicles in the order they pass, then watch an animated replay with a rule-by-rule explanation. Streak and accuracy are tracked.
- **Hazard Perception** — animated top-down clips; click as soon as a hazard starts to develop. Scored 5 to 0 by timing, with anti-pattern-clicking, an early-clue debrief and a replay with the hazard marked.
- **More question types** in Learning Mode: type-the-number (distances, limits) and tap-the-order junctions. Mock exams stay Regitra-style single/multiple choice.
- **EN · LT · RU glossary** — 53 key traffic terms with Lithuanian and Russian equivalents (and pronunciation where the device has a voice). Terms in questions and explanations get a dotted underline; hover or tap for the translation. Can be switched off in the glossary tab.
- **Installable and offline** — a web app manifest and service worker let learners install the app and keep studying without a connection; progress is stored on the device.
- **Phone layout** — bottom tab bar with the four main modes and a "More" menu.
- **Signs & Dashboard Encyclopedia** — searchable grid of Lithuanian (Vienna Convention) road signs and ISO dashboard warning lights.
- **Vector scene engine** — every diagram (intersections, roundabouts, tram tracks, crossings, emergency corridor, controller poses, instrument cluster) is drawn in SVG; no external images.
- **Dashboard** with exam pass probability, today's review queue, readiness per category, weakest topics, mock exam score history and a 7-day review forecast.
- Dark "cockpit" theme by default with a light theme toggle; review schedule, mistake bank and exam history persist in `localStorage`.

Multi-select questions score a point only when **all** correct options (and no wrong ones) are selected.

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| `1`–`4` | Toggle answer option |
| `Enter` | Check answer / next question |
| `←` `→` | Previous / next |
| `F` | Flag question (exam) |
| `Space` | Flip flashcard |
| `1`–`4` (card flipped) | Rate card Again / Hard / Good / Easy |
| `G` | Mark an answer as a guess |
| `A`–`D`, `T` | Tap a vehicle (order questions, Junction Trainer) |
| `Space` / `H` | Flag a hazard (Hazard Perception) |

## Content sources

Questions are checked against the official English translation of the Road Traffic Rules (KET), consolidated version from 1 January 2026, published by the Ministry of Transport and Communications. Each question carries either a `ketRef` (the KET point, shown to learners as e.g. "KET 131.2") or a `source` naming where the fact comes from when it is not in the KET (for example alcohol limits and licence categories, which are set by the Law on Road Traffic Safety, or general driving technique). Tests require every question to have one of the two.

The KET has no tram rules (Lithuania has no trams), so the app has no tram content.

The PDF itself is not committed (`*.pdf` is git-ignored).

## Learning engine

- **Spaced repetition (FSRS-7 via `ts-fsrs`).** Every question and flashcard has a memory state. Wrong answers come back after 10 minutes; correct ones are scheduled days or weeks later, just before you would forget them. "I'm guessing" (`G`) records a lucky hit as *Hard* so it returns sooner. Flashcards use Again / Hard / Good / Easy and show when each card will come back.
- **Readiness model (`src/lib/readiness.ts`).** Each question gets a probability of being answered correctly today: FSRS retrievability, capped by answer accuracy so a just-corrected mistake is not counted as known. Unseen questions start at a guessing prior. The pass probability is computed exactly from the score distribution of a 30-question exam with the official category weights.
- **Adaptive mock exams** keep the official weighting but draw your weakest questions more often.

## Priority rules engine

`src/lib/priority.ts` decides who goes first at a junction. For each pair of vehicles whose paths conflict (looked up in conflict tables, not geometry) it applies, in order: emergency vehicle, priority road, tram on roads of equal rank, left turn gives way to oncoming traffic, right-hand rule. It groups vehicles into passing stages, rejects deadlocks, generates random solvable puzzles and writes the explanations. Tests check that it reproduces every hand-written priority question.

## Development

Requires Node 24+.

```bash
npm install
npm run dev        # dev server
npm test           # unit tests (Vitest)
npm run typecheck  # TypeScript
npm run lint       # oxlint
npm run check      # all of the above + production build
```

## Project structure

```
src/
  content/
    questions/<n>-<slug>.json   one file per KET category
    flashcards.json, reference.json
    hazards.ts                  hazard perception clips (keyframed actors) and scoring
    glossary.json               EN/LT/RU terms used for the glossary and term hints
    schema.ts                   zod schema = single source of truth for content types
    validate.ts                 content checks (run by tests and on dev-server load)
    index.ts                    typed content entry point
  lib/
    srs.ts                      FSRS scheduling, due queues, forecasts
    priority.ts                 junction rules engine, solver and puzzle generator
    readiness.ts                per-category readiness and pass probability
    quiz.ts                     exam generation (standard/adaptive), scoring
    migrate.ts                  upgrades v0.1 saved progress to FSRS records
  components/                   TrafficSceneRenderer (SVG scenes), QuestionCard, MasteryPill
  modes/                        Dashboard, ExamSimulator, LearningMode, JunctionTrainer, HazardPerception, Flashcards, Encyclopedia
```

### Adding questions

Add an object to the matching `src/content/questions/*.json` file and run `npm test`. The schema rejects broken content: wrong answer indexes, a single-choice question with two answers, duplicate ids, unknown scene types and so on. Optional fields: `scene` (diagram), `tags` (trap tags), `optionNotes` (one note per option explaining why it is right or wrong) and `ketRef` (the KET paragraph the question was checked against). Never renumber an existing `id`: saved progress is keyed on it.

## Offline app

`public/sw.js` caches the app shell on first visit, serves pages network-first (so new deploys show up immediately when online) and prunes old build files. It is registered only in production builds. App icons are generated from SVG with `node scripts/make-icons.mjs`.

## Deployment

`.github/workflows/ci.yml` runs lint, typecheck, tests and the build on every push and pull request, and deploys `main` to GitHub Pages. One-time setup: in the repository go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.

## Disclaimer

This is an independent study aid and is not affiliated with Regitra. Rules are summarised from the Lithuanian Road Traffic Rules (KET); always check the current official text, since values such as seasonal dates can change.
