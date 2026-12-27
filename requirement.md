# PooTheBest — Product Requirement Document (v1.0 Locked)

> **Status:** Locked v1.0 — Stakeholder sign-off completed on 2026-12-27. Ready for implementation.

## 1. Product Overview

**PooTheBest** is a 3D online leisure/comedy game set in **2020s Malaysia**, targeting **teenagers**. Each in-game day, players browse local Malaysian eateries and a convenience store to buy meals without seeing raw health numbers. At night, players complete a 6-second toilet-pushing minigame to produce a 3D stool shaped by their diet and pushing technique. On reveal, players see only the 3D stool and a brief sensory description (no Bristol grade or score) and must decide whether to **flush** the stool to earn RM (higher health = higher payout) or **pay the Poo Appraiser** to reveal its official benchmark grade and submit it to the online community ranking.

- **Genre:** 3D stylized life-sim / comedic minigame + online leaderboard
- **Setting:** 2020s Malaysia (Mamak, kopitiam, shophouse street)
- **Target Audience:** Teenagers (casual, humorous, shareable)
- **Platform:** Web (mobile portrait-first / responsive; centered mobile frame on wide desktop screens for natural one-thumb toilet pushing)
- **Language:** Bilingual **EN / ZH toggle** infused with Malaysian/Manglish local flavor (*Mamak, Tapau, Kosong, Banjir, Kaw, Shiok, Walao, Aiyo, 嘛嘛档, 杂饭, 凉茶, 冲掉, 拉屎*)

## 2. Art Direction & UI Style

Pure visual direction specification:

- **3D Aesthetic:** Soft, tactile **chibi / vinyl-toy stylized cartoon 3D** with smooth matte-satin PBR shading (subtle plastic/ceramic specular highlights, warm skin tone, no harsh cel outlines or flat voxel facets).
- **Proportions:** Classic **1:2.2 to 1:2.5** head-to-body chibi ratio — oversized rounded heads, chubby cheeks, large glossy black eyes with white catchlights, sculpted chunky hair, stubby limbs, rounded mitten hands.
- **Environment & Props:** Miniature Malaysian shophouse diorama — red-and-white striped awnings, jade/mint ceramic wall tiles, louvered shutters, AC outdoor units, foldable round tables, red plastic stools, readable glossy food models.
- **Lighting & Mood:**
  - **Day Mode:** Soft overcast morning daylight, hemisphere fill, gentle directional key light, soft contact shadows, cerulean sky (`#BFE2F7`), puffy clouds, green rounded hills, distant KL-style skyline.
  - **Night Mode:** Indigo twilight sky (`#1B1145`–`#24165E`) with warm interior shop glow and emissive neon/RGB signage accents.
- **UI / HUD Language (KL Pop-Arcade / Neo-Kopitiam Bento):**
  - Desktop backdrop: **Midnight KL Slate-Indigo (`#121629`)** with subtle poster dot-halftone texture and soft coral/pandan radial glow.
  - Mobile portrait frame: **Porcelain Cloud (`#F7F9FC`)** with **Deep Ink (`#181C2E`)** hairlines, layered overlapping bottom-sheet tray, frosted dark-glass HUD capsules, and right-edge vertical icon dock.
  - Malaysian Pop palette: **Sambal Coral (`#FF5A36`)** primary CTA, **Pandan Teal (`#00B894`)** success/flush/perfect zone, **Durian Gold (`#FFB800`)** RM & scores, **Keladi Violet (`#6C5CE7`)** appraisal & collector buff cards, **Cili Crimson (`#FF2E54`)** danger/AF1/hemorrhoid alerts.
  - Typography: **`Bricolage Grotesque`** display + **`Plus Jakarta Sans`** body + **`Noto Sans SC`** for Chinese support.
  - Playful Malaysian / Manglish comedic tone.

## 3. Characters (First Launch)

### 3.1 Player Avatar
- Gender selection: **Male / Female**
- Lightweight v1 dress customization (kept intentionally minimal for first launch):
  - Hair style / color
  - Top (shirt / outfit)
  - Bottom (shorts / pants / skirt)
  - 1 simple accessory (e.g., cap, glasses, or tote)

### 3.2 大便鉴定师 (The Poo Appraiser NPC)
- ~50-year-old male with a **jazzy aristocratic gentleman** vibe:
  - **Monocle (单边眼镜)**
  - **Tuxedo / tailcoat suit (燕尾服西装)**
  - **Handlebar mustache (八字胡)**
- Delivers witty, wine-sommelier-style critiques of the player's stool alongside its official benchmark score and percentile rank.

## 4. Core Game Loop & Alternate Flows

```mermaid
flowchart LR
    A["Login / Signup"] --> B["New-User Guidance"]
    B --> C["Daytime Dining (6 Shops)"]
    C -->|"Full / Skip to Night"| D["Evening Toilet Minigame (6s)"]
    C -->|"AF1: Food Health Too Low"| E["Forced Immediate Toilet"]
    E -->|"Next-day Max Fullness Penalty"| F["3D Stool Reveal"]
    D -->|"AF2: Low Fiber"| G["Constipation (Harder Strain Next Day)"]
    G --> F
    D --> F
    F -->|"Flush (Earn RM)"| H["Next Day"]
    F -->|"Appraise (Pay Fee)"| I["Benchmark Score & Ranking (Max 1 Active)"]
    I --> H
```

- **Core Flow:**
  - Daytime features visual **Breakfast / Lunch / Dinner (早/午/晚)** meal slots paired with a daily **Fullness Cap** (base `100`; reduced to `70` on AF1 next-day debuff; expandable via active stool passive effect).
  - Each shop visit allows buying multiple items (e.g., main + drink or multiple Chap Fan dishes) up to remaining fullness/budget; player may advance/skip to the Night Toilet anytime.
- **AF1 — Food Health Too Low (Stomach Upset / 拉肚子):**
  - Trigger: Cumulative food health/hygiene score drops below the daily threshold.
  - Outcome: Immediate forced trip to the toilet; player **cannot continue eating** for the rest of the day; produces an unhealthy loose stool (Bristol Type 6–7); **next day's max fullness cap is reduced**.
- **AF2 — Low Fiber (Constipation / 便秘):**
  - Trigger: Daily fiber falls below minimum threshold.
  - Outcome: Struggles to poop / constipation state; **next day's stool is unhealthy and requires harder straining (要用力)** (penalized minigame force curve and/or narrower Perfect Zone).

## 5. Toilet Minigame Spec (拉屎游戏机制)

- **Input:** Single tactile push button — **Press = Apply Force (用力)** (supports pointer press/tap and keyboard hold/tap).
- **Duration:** **6 seconds** total.
- **Force Gauge Zones:**
  - **Under-Power (力度过低):** Cannot push out smoothly -> constipation / no stool (if dominated by under-power).
  - **Perfect Zone (最佳力度):** Tight initial green zone (`16%` width, narrowed further on AF2) — keep the force box inside to maximize stool quality and comfort.
  - **Over-Power (力度过高):** Triggers **Hemorrhoids / Butt Pain (痔疮/屁股痛)** -> **dynamically shrinks the Perfect Zone** (down to `6%` floor) for the remainder of the 6-second run.
- **Scoring Inputs:** Exact accumulated seconds in `(under_sec, perfect_sec, over_sec)` combined with the day's hidden nutritional profile determine final stool type, visual effects, and health score.

## 6. Stool Health & Visual Benchmark (Bristol Stool Scale)

Based on the clinical **Bristol Stool Form Scale (Types 1–7)** and dietary physiology:

| Bristol Type | Appearance | Transit / State | Primary Dietary Drivers | Health Tier |
| --- | --- | --- | --- | --- |
| **Type 1** | Separate hard lumps, nut-like pebbles | Very slow; severe constipation | Very low fiber, low hydration, processed snacks | Poor (Low) |
| **Type 2** | Lumpy, firm sausage | Slow; mild constipation / straining | Low fiber, low water, heavy meat/refined carbs | Suboptimal |
| **Type 3** | Sausage with surface cracks | Normal | Moderate fiber & hydration | Good |
| **Type 4** | Smooth, soft sausage/snake | Optimal (**Gold Standard**) | Balanced fiber, water, moderate fat, clean food | **Best (Peak Benchmark)** |
| **Type 5** | Soft blobs with clear-cut edges | Slightly fast | Mild fiber excess or light fat trigger | Fair–Good |
| **Type 6** | Fluffy mushy pieces, ragged edges | Fast; mild diarrhea | High fat/oil, heavy spice, low hygiene, dairy/caffeine | Poor (AF1 risk) |
| **Type 7** | Entirely liquid, watery | Very fast; acute diarrhea | Spoiled/near-expiry food, extreme spice/oil, severe AF1 | Critical (Lowest) |

### Visual Color & Effect Modifiers
- **Medium–Dark Brown:** Healthy baseline (*stercobilin* pigment).
- **Green:** High leafy greens (e.g., kangkong, matcha) or fast transit.
- **Greasy Yellow / Floating:** Excess fat/oil intake (fried/creamy foods).
- **Pale / Clay:** Very imbalanced / low-bile comedic rare state.
- **Fiery Red Tint / Steam / Bandage FX:** Extreme spice (`Pedas`) or hemorrhoid over-power event.
- **Dark / Glossy:** Heavy processed/dark drinks or overnight food gamble.

## 7. Shops, Menus & Food Status System

> **Core UX Rule:** Selecting a food displays its **name, ingredients description, fullness hint, RM price, and status badge**. Never display the raw health score directly.

### 7.1 Starter Shops (≥ 5 Items Each)

1. **Mamak (嘛嘛档)**
   - Mi Goreng Mamak, Roti Canai, Ayam Tandoori, Nasi Kandar Ayam, Milo Ais, Teh Tarik
2. **鸡饭店 (Chicken Rice Shop)**
   - 烧鸡饭 (Roasted Chicken Rice), 叉烧饭 (Char Siew Rice), 烧肉饭 (Siew Yoke Rice), 卤蛋+卤豆腐 (Braised Egg & Tofu), 凉茶 (Herbal Tea), 油菜/芽菜 (Bean Sprouts)
3. **杂饭店 (Mixed Rice / Chap Fan)**
   - 白饭 (White Rice), Kangkong 空心菜, 茄子 (Eggplant), 咕噜肉 (Sweet & Sour Pork), 炸金针菇 (Fried Enoki), 炸鸡 (Fried Chicken), 蒸蛋 (Steamed Egg)
4. **66 Speedmart (便利商店)**
   - 薯片零食 (Potato Chips), 杯面 (Cup Noodles), 巧克力饼干 (Chocolate Biscuits), 汽水 (Soft Drink), 牛奶 (Milk), 矿泉水 (Mineral Water), 香蕉 (Banana)
5. **西餐厅 (Western Restaurant)**
   - Grilled Chicken Chop, Fish & Chips, Caesar Salad, Creamy Carbonara, Mushroom Soup, Iced Lemon Tea
6. **日本餐厅 (Japanese Restaurant)**
   - Salmon Don, Tonkotsu Ramen, Chicken Katsu Curry, Edamame & Miso Soup, Matcha Green Tea, Natto Rice

### 7.2 Proposed Food Status System (Replayability & Risk/Reward)

Each shop visit can roll dynamic status modifiers on selected dishes:

| Status Badge | Effect Direction | Gameplay Flavor |
| --- | --- | --- |
| **Fresh (新鲜出炉)** | Mild hygiene & comfort bonus | Safe, fresh pick |
| **Extra Spicy (加辣 Pedas)** | Boosts excitement/spice; shifts stool hotter/looser | Risk of stomach upset & red tint |
| **Extra Oily (浮油重口味)** | Higher fullness, higher fat/grease modifier | Greasy/yellowish stool risk |
| **Near-Expiry 50% Off (临期特价)** | Half price; **high AF1 hygiene gamble** | Broke-player thrill |
| **Boss's Special (老板推荐)** | Slight quality boost & surprise fiber/flavor | Fun daily pick |
| **Overnight / Cold (隔夜冷掉)** | Slight discount; mild hygiene penalty | Realistic kopitiam gamble |

## 8. Economy, Appraised Stool Passive Effects & Online Community Ranking

- **Starting Capital:** **RM 30.00**.
- **Broke Fallback:** **Free Plain Congee (免费清粥)** — always RM 0.00 (**max 1 bowl per day**), fills modest fullness with gentle mild hydration/fiber so the player is never soft-locked, or skip directly to the Night Toilet.
- **Food Cost:** Paid in **RM** per item selected (modified by dynamic food status multipliers).
- **Strict Grading & Blind Reveal:**
  - Bristol Type 4 (Gold Standard) and high health scores require genuinely balanced nutrition (high fiber, solid hydration, low fat/spice/processed), adequate fullness, and a steady push with zero hemorrhoids.
  - Before choosing Flush or Appraise, the reveal screen hides the Bristol number, tier label, health score, and exact flush payout — showing only the 3D stool and one short visual/sensory description so players judge for themselves.
- **Flush vs. Appraise (Strictly Exclusive):**
  - **Flush (冲掉):** Earns RM scaled by stool health score (Type 4 gold standard pays best; Type 1/7 pay least), plus ranking tier bonus and any active stool passive flush bonus; advances to next day.
  - **Appraise (鉴定):** Costs an RM fee per attempt (no flush RM earned), reveals benchmark score + Poo Appraiser critique + a **rolled Passive Effect**, prompts whether to place/replace the stool on the Community Ranking, then advances to next day.
- **Appraised Stool Passive Effects (大便鉴定效果):**
  - Every appraised stool rolls a **Passive Effect** tied to its Bristol quality and dietary traits (e.g., `Stool Health +3 / +5`, `Flush Earnings +5% / +8%`, `Perfect Zone Width +6%`, `Appraisal Fee -15%`, `Gut Shield (Lower AF1 Risk)`, `Fiber Boost +10%`, `Max Fullness +10`).
  - **Activation:** Placing the appraised stool on the Community Ranking activates its passive effect for future days until replaced — creating strategic trade-offs between leaderboard score and buff utility.
- **Super Mega Container (真空无敌保留罐):** Collectible stool bag starting with **`5`** slots, expandable at **`RM 10.00` per `+1` slot** (up to 50). Players may store unappraised logs directly from the blind reveal (keeping them hidden until appraised or flushed later from inside the jar) or save appraised masterpieces to inspect, swap onto the leaderboard, or discard anytime.
- **Online Community Ranking (All-Time + Realtime WebSocket):**
  - **Single Active Ranked Stool:** Each player may have **at most 1 stool** active on the online leaderboard at a time. When appraising a new stool, a modal prompts the player to keep the old ranked stool or replace it (recommended when score is higher or effect is preferred).
  - **Realtime Updates:** Powered by **Supabase Realtime (WebSocket)** subscriptions on `public.rankings` with graceful fallback to standard fetch if WebSocket is unavailable.
  - **Tiered Ranking Bonus (around ~10%):** Top 50% `+5%`, Top 20% `+10%`, Top 10% `+15%` applied to flush earnings.

## 9. Tech Stack & Infrastructure

- **Frontend:** Vite + React + TypeScript + Three.js (procedural chibi vinyl-toy 3D models for v1, structured cleanly for future `.glb` swaps).
- **Backend:** Supabase (`Gan0117's Project`, ref `dtoftkwrygersflthehh`, URL `https://dtoftkwrygersflthehh.supabase.co`).
  - Auth: **Email + Password** plus **Guest (游客试玩)** mode (anonymous sign-in or seamless local guest state with upgrade/register option).
  - Postgres tables with strict Row Level Security (RLS) and `public.rankings` published to Supabase Realtime.
  - Server-side `SECURITY DEFINER` RPCs for atomic economy, stool recording, and ranking writes.
- **Security Note:** Schema migrations run via Supabase MCP; no database password is needed in `.env`. Frontend uses only `VITE_SUPABASE_URL` and the publishable/anon key.

## 10. Locked Decisions Log (v1.0)

| # | Topic | Locked Decision |
| --- | --- | --- |
| 1 | Language | Bilingual EN/ZH toggle infused with Malaysian/Manglish local terms |
| 2 | Viewport Priority | Mobile portrait-first / responsive (centered frame on desktop) |
| 3 | Economy & Appraisal | Start RM 30.00; broke fallback = Free Plain Congee (免费清粥) or skip; strict Flush vs. Appraise exclusivity |
| 4 | Ranking & Realtime | All-Time leaderboard with Supabase Realtime WebSocket; player chooses whether to replace active stool; tiered bonus (`+5% / +10% / +15%`) |
| 5 | Daytime Meals | Visual Breakfast / Lunch / Dinner slots + Fullness Cap (multi-item purchase per shop visit, skip to night anytime) |
| 6 | Food Statuses | Approved all 6 dynamic statuses (`Fresh`, `Extra Spicy`, `Extra Oily`, `Near-Expiry 50% Off`, `Boss's Special`, `Overnight/Cold`) |
| 7 | Auth Providers | Email + Password + Guest play-first mode |
| 8 | First-Launch 3D Assets | Procedural Three.js chibi vinyl-toy models for v1 (`.glb`-ready architecture) |
| 9 | Stool Passive Effects | Appraised stools roll a passive effect (e.g., Health `+3/+5`, Flush `+5%/+8%`, Perfect Zone `+6%`, Appraisal `-15%`, AF1 Shield, Fiber `+10%`, Max Fullness `+10`) activated while placed on Ranking |
