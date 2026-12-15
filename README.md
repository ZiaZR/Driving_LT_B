# KET Master LT — Lithuania Category B Theory Test (English)

A React + Vite + Tailwind CSS study app for the Lithuanian Category B driving theory exam (Regitra format), in English.

## Features

- **Exam Simulator** — 30 questions weighted by the 9 Regitra KET syllabus domains (6/5/4/3/3/3/2/2/2), strict 30-minute countdown with auto-submit, question navigator, flag-for-review, no feedback until submission, pass mark 24/30 (max 6 errors), category breakdown and a one-click **Drill missed questions**.
- **Learning Mode** — filter by any of the 9 categories or the Mistake Bank. Instant validation: correct picks in emerald, wrong picks in crimson, missed correct options in amber, plus the KET rule explanation.
- **Knowledge Flip Cards** — 24 3D flip cards in 6 decks with Mastered / Needs Review tracking.
- **Signs & Dashboard Encyclopedia** — searchable grid of Lithuanian (Vienna Convention) road signs and ISO dashboard warning lights.
- **Vector scene engine** — every diagram (intersections, roundabouts, tram tracks, crossings, emergency corridor, controller poses, instrument cluster) is drawn in SVG; no external images.
- Dark "cockpit" theme by default with a light theme toggle; progress, mistake bank, flashcard status and exam history persist in `localStorage`.

Multi-select questions score a point only when **all** correct options (and no wrong ones) are selected.

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| `1`–`4` | Toggle answer option |
| `Enter` | Check answer / next question |
| `←` `→` | Previous / next |
| `F` | Flag question (exam) |
| `Space` | Flip flashcard |
| `M` / `R` | Mark card mastered / needs review |

## Development

```bash
npm install
npm run dev      # start the dev server
npm run build    # production build into dist/
npm run lint     # oxlint
```

## Project structure

```
src/
  data/ketDatabase.js                 categories, questions, flashcards, signs & dashboard data
  components/TrafficSceneRenderer.jsx SVG scene engine (scenes, RoadSign, DashLight, ControllerFigure)
  components/QuestionCard.jsx         question + feedback rendering
  modes/                              ExamSimulator, LearningMode, Flashcards, Encyclopedia
  lib/quiz.js                         exam generation, scoring helpers
  hooks/useLocalStorage.js            persistence + keyboard shortcut hooks
```

To add questions, append objects to `QUESTIONS_DB` in `src/data/ketDatabase.js`. Each question needs `id`, `category` (1–9), `type` (`single` | `multi`), `options`, `correct` (array of option indexes), `explanation` and `rule`, plus an optional `scene` for a diagram.

## Disclaimer

This is an independent study aid and is not affiliated with Regitra. Rules are summarised from the Lithuanian Road Traffic Rules (KET); always check the current official text, since values such as seasonal dates can change.
