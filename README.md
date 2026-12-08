# ResearchFlow

A modern, collaborative, Jira-inspired research management web application for a three-member economics research team (Murodjon, Akhadjon, Jasurjon), built around the project *Russia's 2014 Food Embargo, Upstream Input Imports and Production Networks*.

## Features

- **Dashboard** - dynamically computed completion %, total/completed/overdue/blocked tasks, upcoming deadlines and supervisor meetings, member workloads, current research phase, recent activity, outstanding research decisions, and alerts.
- **Kanban board** - five columns (To do, In progress, In review, Blocked, Done) with drag and drop, filtering, full task detail (auto IDs, epic, phase, assignee, reviewer, priority, dates, estimated/actual hours, dependencies, subtasks, acceptance criteria, comments, activity history). Warnings when prerequisite tasks are incomplete.
- **Academic roadmap** - interactive Gantt chart with week/day views, eight research phases, dependency arrows, milestone markers, and inline deadline editing.
- **Supervisor meetings** - prepopulated schedule (Dec 4, 2026 confirmed 11:00-11:30; Dec 11, Dec 18, Jan 8, Jan 15 proposed) with agenda, progress, deliverables, questions, feedback, decisions, follow-ups, and one-click conversion of feedback into assigned tasks.
- **Research workspace** - research question, literature matrix, hypotheses, data inventory, variable dictionary, econometric specifications, empirical results, decision log, and AI usage disclosure; all linkable to tasks.
- **Experiment tracker** - full empirical model records (variables, controls, fixed effects, sample, method, dataset version, git commit, results, limitations, review status) with preserved version history.
- **Collaboration** - three researcher accounts plus a read-only supervisor account, comments, notifications, deadline and dependency alerts, global search (`/`), light/dark mode, collapsible sidebar.
- **Import / Export** - CSV import of the Group 2 Research Tracker (matching keys update, new keys created); CSV exports for tasks and experiments; Markdown exports for meetings and decisions; full JSON backup.

## Tech stack

- React 18 + TypeScript + Vite
- Tailwind CSS v4 (class-based dark mode)
- Recharts for dashboard charts
- Persistence: browser localStorage (JSON), fully exportable

The production roadmap migrates persistence to Supabase (PostgreSQL, Auth, Storage) with row-level security; the data model in `src/App.tsx` (types and seed function) is the reference schema for those migrations.

## Getting started

```bash
npm install
npm run dev      # start dev server
npm run build    # type-check and build for production
npm test         # run essential workflow tests
```

The app seeds itself on first load. Use the account switcher in the header to act as each researcher or the supervisor, and *Settings - Danger zone* to reset to seed data.

## Deployment

Any static host works (Vercel, Netlify, GitHub Pages):

```bash
npm run build    # outputs dist/
```

On Vercel: framework preset "Vite", build command `npm run build`, output directory `dist`.

## Project structure

```
index.html
src/
  main.tsx       # entry point
  App.tsx        # entire application (types, seed data, all views)
  index.css      # Tailwind v4 entry + dark mode variant
tests/
  run-tests.mjs  # essential workflow tests
```

## License

For internal academic use by the project team.

<!-- retrigger pages deployment -->
