Practical setup for “project proper working ho jaye”
Aapke liye best minimal setup:

OpenAI API
Tavily API
Anthropic optional
Yehi 2–3 providers enough hain taaki project ka core properly work kare.

Final answer
Agar aap ek hi provider lena chahte ho:

OpenAI API credits lena sabse sahi rahega
Agar aap do providers lena chahte ho:

OpenAI API + Tavily API
Agar aap chaho, main abhi exact recommendation de sakta hoon based on:

aapka current project mode
whether aapko chat, research, images, audio, video sab chahiye ya sirf chat/research




















# Nexora AI — Frontend

**One goal. Every AI. One finished result.**

This is the frontend for Nexora AI — an "AI operating system for work" that
orchestrates multiple AI agents (research, coding, documents, writing,
image, data, planning, and critique) behind a single chat-first interface.

Built with **React 19 + TypeScript + Vite + Tailwind CSS v4**.

## Getting started

```bash
npm install
npm run dev       # start the dev server (http://localhost:5173)
npm run build     # production build → dist/
npm run preview   # preview the production build locally
```

## Project structure

```
src/
├── app/
│   ├── router/AppRouter.tsx      # all routes (marketing + app shell)
│   ├── store/index.ts            # Zustand store (user, sidebar, agents)
│   └── providers/AppProviders.tsx
├── components/
│   ├── ui/                       # Button, Card, Badge, Eyebrow
│   ├── layout/                   # AppShell, Topbar, Marketing header/footer, AuthLayout
│   ├── sidebar/                  # App sidebar navigation
│   ├── chat/                     # ThreadList, MessageBubble, Composer
│   ├── model-selector/           # Auto / Fast / AI Council selector
│   ├── upload/                   # File attach button
│   └── common/                   # Logo, PageHeader, StatCard, OrchestratorGraphic
├── pages/
│   ├── Landing, Login, Register
│   └── Dashboard, Workspace, Documents, Research, Coding, Image,
│       Audio, Video, Agents, Workflows, Projects, Billing,
│       Analytics, Settings          # authenticated app pages (under /app)
├── constants/                    # nav items, agent roster, pricing plans
├── types/                        # shared TypeScript interfaces
└── index.css                     # design tokens (Tailwind v4 @theme)
```

## Design system

- **Palette** — near-black background (`#08090f`), violet primary
  (`#7C5CFC`, "Nova"), cyan accent (`#33E6C8`, "Signal"), warm ember accent
  for credits/alerts.
- **Type** — Space Grotesk for display/headings, Inter for body text,
  JetBrains Mono for code and data.
- **Signature element** — an animated node-graph ("the orchestrator") that
  shows specialist agents converging into one verified result. Used on the
  landing hero and the auth screens.

All colors/fonts are defined once in `src/index.css` under `@theme`, so
retheming is a single-file change.

## Notes

- All data (chats, documents, analytics, billing) is **mocked/demo data**
  for UI purposes — wire up `src/services/*.ts` to your real backend
  (Django + FastAPI per the product spec) to make it functional.
- Routing: `/`, `/login`, `/register` are public marketing pages;
  everything under `/app/*` is the authenticated shell with the sidebar.
- No backend calls are made yet — `Login`/`Register` just navigate to
  `/app` after a simulated delay for demo purposes.
