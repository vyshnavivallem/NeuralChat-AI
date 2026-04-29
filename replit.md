# NeuralChat AI

## Overview

NeuralChat AI is a full-stack chat application where users converse with three
distinct AI personalities: **Teacher**, **Friend**, and **Coder**. Conversations
and messages are persisted to PostgreSQL so chat history survives refreshes.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + Tailwind v4 + wouter + TanStack Query + framer-motion
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **AI**: OpenAI (`gpt-5.4`) via Replit AI Integrations (no API key required)
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle for the API)

## Artifacts

- `artifacts/neuralchat` — React + Vite frontend served at `/`
- `artifacts/api-server` — Express API served at `/api`

## Personalities

Defined in `artifacts/api-server/src/lib/personalities.ts`:

- `teacher` — patient guide for learners
- `friend` — warm, casual, in your corner
- `coder` — precise pair programmer

Each personality ships with its own `systemPrompt` that shapes the assistant's
voice. Conversations store their selected personality and can be switched
inline.

## API Surface (under `/api`)

- `GET /chat/personalities` — list personalities
- `GET /chat/conversations` — list with message count + last message preview
- `POST /chat/conversations` — create
- `GET /chat/conversations/{id}` — get with full message history
- `PATCH /chat/conversations/{id}` — rename or change personality
- `DELETE /chat/conversations/{id}` — delete
- `POST /chat/conversations/{id}/messages` — send a message; returns the user
  message and the AI assistant reply, both persisted
- `GET /chat/stats` — totals + breakdown by personality

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and
package details.
