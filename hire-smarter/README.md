# Hireo — Frontend

React 19 + TanStack Start HR dashboard for the Hireo hiring intelligence platform.

## Stack

| | |
|---|---|
| Framework | React 19 + TanStack Start |
| Routing | TanStack Router (file-based) |
| Styling | Tailwind CSS v4 |
| UI Components | shadcn/ui + Radix UI primitives |
| Animations | Framer Motion |
| 3D | React Three Fiber + Drei |
| Forms | React Hook Form + Zod |
| Data Fetching | TanStack Query v5 |
| Charts | Recharts |
| Package Manager | Bun |

## Running

```bash
bun install
bun run dev
```

App → `http://localhost:3000`

## Structure

```
hire-smarter/
├── src/
│   ├── routes/             # File-based routes (TanStack Router)
│   ├── components/         # UI components (shadcn/ui + custom)
│   ├── hooks/              # Custom React hooks
│   ├── lib/                # API client, utilities
│   ├── styles.css          # Global styles + Tailwind config
│   ├── router.tsx          # Router instance
│   └── start.ts            # App entry point
├── vite.config.ts
├── tsconfig.json
├── eslint.config.js
└── components.json         # shadcn/ui configuration
```

## Key Screens

| Route | Description |
|-------|-------------|
| `/` | Landing / login |
| `/dashboard` | HR overview — active jobs, pipeline stats, activity feed |
| `/jobs/create` | Hiring request form + platform selector |
| `/jobs/:id` | Job details, distribution status, candidate list |
| `/candidates/:id` | Candidate profile — resume, GitHub score, exam results |
| `/exam/:id` | Adaptive exam interface for candidates |
| `/decisions` | HR decision queue — approve / reject / hold |

## Code Style

- TypeScript strict mode throughout
- ESLint + Prettier enforced
- Run `bun run lint` and `bun run format` before committing
