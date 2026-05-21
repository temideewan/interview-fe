# Interview Project

A minimal full-stack appraisal system built for an interview exercise. It replicates a subset of a real HR performance appraisal workflow — a pre-seeded appraisal with objectives and core values, settings that control the flow, and a submission step with live validation.

## Structure

```
interview/
├── backend/    Express + TypeScript API (port 3000)
└── frontend/   Vue + Vite app (port 5173)
```

## Getting started

Install all dependencies from the root:

```bash
npm run install:all
```

Run both backend and frontend together:

```bash
npm run dev
```

Or run them separately:

```bash
npm run dev:backend
npm run dev:frontend
```

## Task instructions

See [frontend/INTEGRATION.md](frontend/INTEGRATION.md) for the full integration brief — API reference and instructions for building the appraisal flow on the frontend.
