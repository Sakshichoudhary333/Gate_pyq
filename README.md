# GATE CSE PYQ Test Platform (2010–2026)

A complete, functional React + Tailwind CSS test platform featuring **1,755 verified GATE Computer Science & IT previous-year questions across 27 complete 65-question papers (2010–2026)** in an authentic TCS iON-style computer-based test interface.

## Dataset Audit & Provenance

- **Coverage:** 2010–2026 (27 complete 65-question papers, 100 marks each: 10 GA + 55 CS)
- **Total Questions:** 1,755 genuine PYQs (zero AI-generated questions)
  - **MCQ:** 1,161 (100% verified answers)
  - **NAT:** 464 (100% verified official numeric ranges)
  - **MSQ:** 130 (100% verified official answer sets)
- **Solutions & References:** 265 full inline step-by-step explanations (2025–2026 sets) + 1,753 direct GATE Overflow discussion links.
- **Math & Diagrams:** LaTeX rendered via KaTeX; diagram images served from the verified `practicepaper.in` archive with responsive styling.
- **Source Archive:** Built from the open-source [`gate-cse-pyq-archive`](https://github.com/mandalejayesh10-stack/gate-cse-pyq-archive) repository using `scripts/build_dataset.py`.

## Features

1. **Year-wise Full Mocks (3-Hour Timer):** Every 2010–2026 paper and shift ordered authentically (GA Q.1–10 followed by CS Q.1–55) with a 180-minute countdown timer and auto-submit.
2. **Subject-wise & Topic-wise Tests:** Practice across all 15 normalized subjects and granular topics, with configurable question counts and optional untimed mode.
3. **Custom Test Builder:** Filter by year range, subjects, question types (MCQ/MSQ/NAT), marks (1M/2M), inline-solution availability, question count, and timer.
4. **Authentic GATE CBT Exam Interface:**
   - Top header bar with section tabs (`GA` / `CS`), ticking countdown timer, **Scientific Calculator**, **Question Paper** overview, and **Instructions** modal.
   - Authentic TCS iON **Question Palette** shapes (Not Visited, Not Answered, Answered, Marked for Review, Answered & Marked for Review).
   - **MCQ** radio buttons, **MSQ** multi-select checkboxes, and **NAT** on-screen virtual numeric keypad.
   - **Save & Next**, **Previous**, **Mark for Review & Next**, **Clear Response**, and **Submit Test** summary modal.
   - Auto-save to `localStorage` so refreshing never loses progress.
5. **Official GATE Marking Scheme:**
   - MCQ: `+1 / −⅓` (1M), `+2 / −⅔` (2M)
   - MSQ: `+1 / 0` (1M), `+2 / 0` (2M) — exact set match only, no partial/negative marks
   - NAT: `+1 / 0` (1M), `+2 / 0` (2M) — validated against official `[min, max]` range
6. **Post-Submission Analytics & Review:**
   - Automatic calculation of marks, percentage, accuracy, correct/incorrect/unattempted counts, positive vs. negative deduction, and type-wise breakdown.
   - Interactive Recharts **Subject-wise Performance** chart and scorecard table.
   - Automatic **Weak Topics** detection with one-click **Drill Weak Topics** launcher.
   - Detailed answer key review with filters, bookmarked revision deck, inline explanations, and direct GATE Overflow links.
7. **Persistent History & Lifetime Progress Tracker:** Saved locally in `localStorage` with trend charts, paper coverage grid (2010–2026), report re-opening, re-attempting, and JSON export.

## Run Locally

### Prerequisites
- Node.js 18+ (tested on Node 22)
- npm 9+

### Setup & Start

```bash
cd gate_pyq
npm install
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173) in your browser.

### Production Build

```bash
npm run build
npm run preview
```

### Rebuild the Dataset (Optional)

The cleaned dataset is already committed under `public/data/questions.json` and `public/data/metadata.json`. To regenerate it from a local clone of `gate-cse-pyq-archive`:

```bash
GATE_SOURCE_DIR=/path/to/gate-cse-pyq-archive/cache npm run prepare-data
```
