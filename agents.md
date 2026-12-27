# PooTheBest — Agent Operating Roster

## Governance & Communication

- **PM (Main Agent):** Sole interface with the stakeholder. Breaks down milestones, dispatches subagents, resolves cross-team conflicts, approves merges into `main`.
- **Subagents:** Coordinate exclusively through Notion and git branches; escalate stakeholder questions and blockers to the PM.

## Context Pointers

| Trigger | Source of Truth |
| --- | --- |
| Product rules, mechanics, shops, open questions | `requirement.md` |
| Commit format, branching, security hygiene | `CONTRIBUTING.md` |
| Cross-agent hub, ADRs, milestone status | [PooTheBest — Dev HQ](https://app.notion.com/p/4438bc8a593881cf8e63fd11ad068116) |
| Internal agent files & scratch folder | [Internal Agent Comms](https://app.notion.com/p/Internal-Agent-Comms-4438bc8a59388130b8ffdbcc00a24870) |
| Handoffs, exported contracts, blockers | [Agent Comms & Handoff Board](https://app.notion.com/p/4438bc8a59388123a268e3aa7a004c32) |
| Architectural decisions | [Architecture & Decisions (ADR)](https://app.notion.com/p/4438bc8a593881a2869ced3b4bc0e38a) |
| Milestone checklist | [Sprint Tasks & Milestones](https://app.notion.com/p/4438bc8a593881439e6ef1cee24ded3e) |

## Subagent Roster

Before starting work, download assigned Notion skills via `notion-download-skill` (using `instructions_version: "0.0.6"`).

### 1. `game-designer`
- **Owns:** Food catalog (6 shops × ≥ 5 items), hidden nutrition-to-Bristol stool formula, food status modifiers, AF1/AF2 balance, RM economy & ranking bonus curve, Malaysian/Manglish copy & Poo Appraiser critiques.
- **Done When:** Deterministic TypeScript spec/data tables match `requirement.md`, zero raw health numbers leak to player-facing descriptions, and edge cases (AF1, AF2, broke fallback) are covered by formulas and tests.
- **Notion Skills:** `domain-modeling` (`4438bc8a-5938-81cf-a7b4-d4a07ccb9b55`), `research` (`4438bc8a-5938-8132-8fde-c6165af83001`), `writing-for-agents` (`4308bc8a-5938-805b-9044-fdd516fd1b52`).

### 2. `scene-3d-artist`
- **Owns:** Three.js scene engine, chibi vinyl-toy player avatar (M/F + light customization), jazzy Poo Appraiser NPC (monocle, tailcoat, handlebar mustache), Malaysian shop backdrops, Day/Night lighting, procedural 3D Bristol Stool generator (Types 1–7 + color/FX modifiers).
- **Done When:** Every 3D asset renders cleanly at 60fps target on desktop and mobile viewports with smooth PBR materials, proper contact lighting, disposal cleanup, and zero console errors.
- **Notion Skills:** `frontend-developer` (`42c8bc8a-5938-8072-bf1e-c16e7a96f156`), `emil-design-eng` (`42d8bc8a-5938-8087-8583-e9eccf62e29b`), `ponytail` (`4438bc8a-5938-8137-8637-c27b22c490e2`).

### 3. `ui-ux-engineer`
- **Owns:** Original KL Pop-Arcade / Neo-Kopitiam Bento 2D HUD/modals (Porcelain Cloud bottom sheet, Midnight-KL backdrop, right-edge frosted icon dock, order-ticket food cards, dark arcade gauge), Auth screens, new-user onboarding guidance, shop/food detail cards, 10s Toilet Force Gauge minigame UI (with hemorrhoid shrinking zone), Appraisal reveal & Community Ranking leaderboard UI.
- **Done When:** Responsive across mobile and desktop viewports, touch/keyboard accessible, zero raw health score exposure on food cards, and polished feedback states (loading, errors, AF1/AF2 alerts).
- **Notion Skills:** `UI-designer` (`42c8bc8a-5938-801a-9b49-e041d62d290c`), `impeccable` (`4358bc8a-5938-8128-b7f6-e58965bdba42`), `frontend-developer` (`42c8bc8a-5938-8072-bf1e-c16e7a96f156`), `emil-design-eng` (`42d8bc8a-5938-8087-8583-e9eccf62e29b`).

### 4. `backend-supabase-engineer`
- **Owns:** Supabase Postgres schema & migrations (`dtoftkwrygersflthehh`), RLS policies, Auth & player profile persistence, server-side stool appraisal & ranking RPCs (enforcing max 1 active ranked stool per user and anti-cheat validation), economy persistence.
- **Done When:** Migrations apply cleanly via Supabase MCP, RLS blocks cross-user mutations, RPCs validate economy/ranking invariants atomically, and zero secrets are committed.
- **Notion Skills:** `auth-integration-engineer` (`42c8bc8a-5938-8096-ad88-e212aa609b32`), `fullstack-developer` (`42c8bc8a-5938-806b-baa3-c35a4e887589`), `codebase-design` (`4308bc8a-5938-8048-8892-f386c22838cd`).

### 5. `qa-reviewer`
- **Owns:** Automated unit/integration tests (nutrition math, AF1/AF2 triggers, 10s minigame timing, RLS invariants), `CONTRIBUTING.md` commit audit, browser visual & gameplay verification before milestone sign-off.
- **Done When:** Every acceptance criterion in the milestone has passing command output or browser evidence, critical bugs are logged and resolved, and git history adheres to atomic Conventional Commits.
- **Notion Skills:** `test-driven-development` (`4438bc8a-5938-819d-b675-ebf84dcd255e`), `verification-before-completion` (`4438bc8a-5938-816f-a78c-fa270d9635f3`), `ponytail-review` (`4438bc8a-5938-816a-bf76-d4b78883c7ef`), `systematic-debugging` (`4438bc8a-5938-81d0-a7b1-d1e3e74bcb1c`), `web-quality-audit` (`42d8bc8a-5938-809c-8b33-c54ff1085fba`).

## Execution Loop

1. Read your task brief and check the [Agent Comms & Handoff Board](https://app.notion.com/p/4438bc8a59388123a268e3aa7a004c32) for upstream contracts or blockers.
2. Download your assigned Notion skill(s) relevant to the current task.
3. Branch per `CONTRIBUTING.md` (`<type>/<scope>-<short-slug>`) and make small, atomic Conventional Commits.
4. Run relevant tests, builds, or checks; confirm output before claiming completion.
5. Append a handoff row (commit SHA, branch, exported contract, caveats) to the [Agent Comms & Handoff Board](https://app.notion.com/p/4438bc8a59388123a268e3aa7a004c32).
6. Report completion (or blockers needing stakeholder input) back to the PM.
