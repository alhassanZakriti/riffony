# RIFFONY

Train musical reflexes, finger coordination, tempo, and note recognition with measurable daily practice.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Next.js development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Vitest |

## Stack

- Next.js App Router
- Neon Auth + Postgres
- Zustand (local + cloud progress sync)
- Web Audio pitch detection

See `.env.example` for required environment variables, and `docs/payments.md` to switch on paid plans.
