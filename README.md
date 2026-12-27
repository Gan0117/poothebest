# PooTheBest — 大马最强排便王 💩

A 3D Malaysian comedic dining & bathroom browser game built with **Three.js**, **React**, **TypeScript**, and **Supabase**.

**Play Live:** https://gan0117.github.io/poothebest/

---

## What It Is

Set in 2020s Malaysia, **PooTheBest** puts you in front of your cozy terrace home (`NO. 28`) every morning. Visit 6 classic local eateries, pick meals based on **ingredients and dynamic statuses** (zero raw health scores leaked!), survive the **6-second** evening toilet force-gauge minigame, and decide what to do with tonight's creation:

- **Flush (`冲掉`)** for RM cash — payout stays hidden behind *Mystery Cash* until flushed.
- **Appraise (`大便鉴定`)** with the jazzy **Poo Appraiser NPC** (top hat, monocle, handlebar mustache, tailcoat) to reveal your official **Bristol Stool Type (1–7)**, health score, theatrical critique, and a rolled **Passive Buff** that activates when placed on the online leaderboard.
- **Store (`收进真空无敌保留罐`)** inside your **Super Mega Container** (starts at `5` slots, expandable at `RM 10` per `+1` slot up to `50`) to inspect, flush, appraise, or equip specimens anytime.

---

## Key Features

- **6 Malaysian Eateries (39 Dishes + Free Plain Congee Fallback):** Mamak, Chicken Rice Shop, Chap Fan, 66 Speedmart, Western Restaurant, and Japanese Restaurant — plus **1 bowl/day** of free `RM 0.00` Plain Congee so you are never soft-locked.
- **6 Dynamic Food Statuses:** `Fresh`, `Extra Spicy (Pedas)`, `Extra Oily`, `Near-Expiry 50% Off`, `Boss's Special`, and `Overnight / Cold` (smartly excluding plain drinks and biscuits from spicy/oily rolls).
- **Hidden Nutrition Engine & Consequence Loop:** Disciplined fiber, hydration, fat, spice, hygiene, and steady pushing are required to earn **Bristol Type 4 (Gold Standard)**. Risky or spoiled meals trigger sudden stomach upset (reducing tomorrow's fullness cap); low fiber causes constipation (heavier push resistance & narrower perfect zone next day).
- **6-Second Arcade Toilet Minigame:** One-thumb `PUSH!` pad (touch/pointer + `Spacebar`) with a tight `16%` green Perfect Zone (`12.5%` when constipated). Over-pushing triggers butt pain spikes that shrink the zone down to `6%`.
- **Procedural Chibi 3D Engine (Three.js):** Customizable M/F player avatar (`hairStyle`, colors, `cap`/`glasses`/`tudung`), Malaysian terrace home (`NO. 28`), dynamic shophouse signboards, Day/Night lighting, mint-tiled toilet stall, velvet appraisal stage, and all 7 distinct 3D Bristol stool silhouettes with steam, flies, and sparkles FX.
- **Blind Reveal & Theatrical Bilingual Copy (EN / 中文):** Original KL Pop-Arcade UI with full Malaysian/Manglish bilingual toggle and hilarious, dramatic stool descriptions. Zero developer codes (`AF1/AF2`) leak into player UI.
- **Online Realtime Leaderboard:** Supabase Postgres + **Realtime WebSocket (`LIVE`)** updates, max **1 active ranked stool per player**, tiered flush bonus (`Top 50% +5%`, `Top 20% +10%`, `Top 10% +15%`), and **9 stack-free passive buffs**.

---

## Tech Stack & Security Architecture

- **Frontend:** Vite 6, React 19, TypeScript (strict), Three.js, Lucide Icons, Vitest 5
- **Backend:** Supabase (Auth + Postgres + Row Level Security + Realtime WebSocket)
- **Security Controls:**
  - Strict **RLS** on `profiles`, `stool_records`, and `rankings` (`user_id` PK guarantees 1 active ranked stool per user).
  - **Column-level grants** block direct client edits to `money`, `current_day`, `daily_meals`, `bag_capacity`, and debuffs.
  - **Server-authoritative food & economy RPCs** (`buy_food`, `complete_day_stool`, `flush_bag_stool`, `appraise_bag_stool`, `upgrade_bag_capacity`, `save_stool_to_bag`, `remove_stool_from_bag`, `equip_ranked_stool`) persist mid-day meals inside `profiles.daily_meals`, validate prices/fullness/1-congee-per-day cap, evaluate Bristol Type, health score, stomach upset/constipation flags, passive buffs, flush payouts, and appraisal fees directly inside Postgres using `private.food_catalog` and `FOR UPDATE` row locks — tampered client amounts or scores are ignored.
  - Zero secrets, database passwords, or `service_role` keys committed to git. Only public `VITE_SUPABASE_URL` and publishable key are used client-side.

---

## Local Development

```bash
git clone https://github.com/Gan0117/poothebest.git
cd poothebest
npm install
cp .env.example .env
# Fill VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env
npm run dev
```

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite dev server at `http://localhost:5173` |
| `npm test` | Run Vitest unit & invariant test suite (`16` tests) |
| `npm run build` | Type-check (`tsc --noEmit`) and build production bundle to `dist/` |
| `npm run preview` | Preview built production bundle locally |

### Deployment (GitHub Pages)

Every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):
1. Installs locked dependencies (`npm ci`)
2. Runs Vitest unit tests (`npm test`)
3. Builds `./dist` with Vite base `/poothebest/` using GitHub Actions repository variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`)
4. Deploys to **GitHub Pages** (`https://gan0117.github.io/poothebest/`)

> **Supabase Auth Tip:** In Supabase Dashboard → Authentication → URL Configuration, add `https://gan0117.github.io/poothebest/` to **Site URL / Redirect URLs** so email signup confirmations redirect cleanly back to the live game.

### Google OAuth Setup (One-Time Dashboard Config)

The app supports **Continue with Google** via Supabase Auth (PKCE flow). To activate it for your Supabase project:

1. **Google Cloud Console** → APIs & Services → Credentials → Create **OAuth Client ID** (`Web application`):
   - **Authorized JavaScript origins:** `http://localhost:5173`, `https://gan0117.github.io`
   - **Authorized redirect URI:** `https://dtoftkwrygersflthehh.supabase.co/auth/v1/callback`
2. **Supabase Dashboard** → Authentication → Providers → **Google**:
   - Toggle **Enable Sign in with Google** ON and paste your **Client ID** and **Client Secret**.
3. **Supabase Dashboard** → Authentication → URL Configuration → **Redirect URLs**:
   - Add `http://localhost:5173/**` and `https://gan0117.github.io/poothebest/**`.

---

## Project Docs

- [`requirement.md`](requirement.md) — Locked v1.0 product specification
- [`agents.md`](agents.md) — PM & subagent operating roster
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — Atomic Conventional Commits & hygiene rules
- [`docs/PLAY_STORE_RELEASE.md`](docs/PLAY_STORE_RELEASE.md) — Google Play Store packaging, Data Safety, IARC & legal templates
- [`supabase/migrations/`](supabase/migrations/) — Ordered Postgres schema, RLS, container, and hardening migrations

---

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Gan0117.
