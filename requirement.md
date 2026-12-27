# PooTheBest — Product Requirement Document (v0.1 Draft)

> **Status:** Draft v0.1 — Pending stakeholder sign-off on Section 10 open questions before Milestone 1 coding begins.

## 1. Product Overview

**PooTheBest** is a 3D online leisure/comedy game set in **2020s Malaysia**, targeting **teenagers**. Each in-game day, players browse local Malaysian eateries and a convenience store to buy meals without seeing raw health numbers. At night, players complete a 10-second toilet-pushing minigame to produce a 3D stool shaped by their diet and pushing technique. Players can **flush** the stool to earn RM (higher health = higher payout) or **pay the Poo Appraiser** to benchmark and submit it to the online community ranking.

- **Genre:** 3D stylized life-sim / comedic minigame + online leaderboard
- **Setting:** 2020s Malaysia (Mamak, kopitiam, shophouse street)
- **Target Audience:** Teenagers (casual, humorous, shareable)
- **Platform:** Web (desktop & mobile browsers)

## 2. Art Direction & UI Style

Reference: **https://bosskira.zykco.com/** (inspected on 2026-12-27)

- **3D Aesthetic:** Soft, tactile **chibi / vinyl-toy stylized cartoon 3D** with smooth matte-satin PBR shading (subtle plastic/ceramic specular highlights, warm skin tone, no harsh cel outlines or flat voxel facets).
- **Proportions:** Classic **1:2.2 to 1:2.5** head-to-body chibi ratio — oversized rounded heads, chubby cheeks, large glossy black eyes with white catchlights, sculpted chunky hair, stubby limbs, rounded mitten hands.
- **Environment & Props:** Miniature Malaysian shophouse diorama — red-and-white striped awnings, jade/mint ceramic wall tiles, louvered shutters, AC outdoor units, foldable round tables, red plastic stools, readable glossy food models.
- **Lighting & Mood:**
  - **Day Mode:** Soft overcast morning daylight, hemisphere fill, gentle directional key light, soft contact shadows, cerulean sky (`#BFE2F7`), puffy clouds, green rounded hills, distant KL-style skyline.
  - **Night Mode:** Indigo twilight sky (`#1B1145`–`#24165E`) with warm interior shop glow and emissive neon/RGB signage accents.
- **UI / HUD Language:**
  - Warm cream/parchment cards (`#FDF8EC` / `#FAF3E3`), thick deep espresso-brown outlines (`#3A2416`, `2px–3px`), rounded pill buttons with solid darker bottom-lip 3D pressable bevels.
  - Primary CTA: Emerald green (`#1E8E3E` / `#38B75D`); accent headers in warm amber/orange (`#E68A2E`).
  - Friendly rounded display font pairing (e.g., `Fredoka` + `Noto Sans SC` for Chinese support).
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
    C -->|"Full / Skip to Night"| D["Evening Toilet Minigame (10s)"]
    C -->|"AF1: Food Health Too Low"| E["Forced Immediate Toilet"]
    E -->|"Next-day Max Fullness Penalty"| F["3D Stool Reveal"]
    D -->|"AF2: Low Fiber"| G["Constipation (Harder Strain Next Day)"]
    G --> F
    D --> F
    F -->|"Flush (Earn RM)"| H["Next Day"]
    F -->|"Appraise (Pay Fee)"| I["Benchmark Score & Ranking (Max 1 Active)"]
    I --> H
```

- **AF1 — Food Health Too Low (Stomach Upset / 拉肚子):**
  - Trigger: Cumulative food health/hygiene score drops below the daily threshold.
  - Outcome: Immediate forced trip to the toilet; player **cannot continue eating** for the rest of the day; produces an unhealthy loose stool (Bristol Type 6–7); **next day's max fullness cap is reduced**.
- **AF2 — Low Fiber (Constipation / 便秘):**
  - Trigger: Daily fiber falls below minimum threshold.
  - Outcome: Struggles to poop / constipation state; **next day's stool is unhealthy and requires harder straining (要用力)** (penalized minigame force curve and/or narrower Perfect Zone).

## 5. Toilet Minigame Spec (拉屎游戏机制)

- **Input:** Single tactile push button — **Press = Apply Force (用力)** (supports pointer press/tap and keyboard hold/tap).
- **Duration:** **10 seconds** total.
- **Force Gauge Zones:**
  - **Under-Power (力度过低):** Cannot push out smoothly -> constipation / no stool (if dominated by under-power).
  - **Perfect Zone (最佳力度):** Keep the force box inside this green zone to maximize stool quality and comfort.
  - **Over-Power (力度过高):** Triggers **Hemorrhoids / Butt Pain (痔疮/屁股痛)** -> **dynamically shrinks the Perfect Zone** for the remainder of the 10-second run.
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

## 8. Economy & Online Community Ranking

- **Food Cost:** Paid in **RM** per item selected.
- **Flush Payout:** Flushing a stool earns **RM**, scaled by stool health score (Type 4 gold standard pays best; Type 1/7 pay least).
- **Appraisal Fee:** Paid in **RM** per appraisal attempt with the Poo Appraiser.
- **Single Active Ranked Stool:** Each player may have **at most 1 stool** active on the online community leaderboard at a time.
- **Ranking Earnings Bonus:** Higher leaderboard standing increases flush earnings by **~10%** (flat vs. tiered pending Section 10 sign-off).

## 9. Tech Stack & Infrastructure

- **Frontend:** Vite + TypeScript + Three.js (lightweight UI layer decided in Milestone 1).
- **Backend:** Supabase (`Gan0117's Project`, ref `dtoftkwrygersflthehh`, URL `https://dtoftkwrygersflthehh.supabase.co`).
  - Auth for player accounts.
  - Postgres tables with strict Row Level Security (RLS).
  - Server-side RPC / Edge Functions for anti-cheat appraisal scoring and ranking updates.
- **Security Note:** Schema migrations run via Supabase MCP; no database password is needed in `.env`. Frontend uses only `VITE_SUPABASE_URL` and the publishable/anon key.

## 10. Open Questions (v0.1 -> v1.0 Sign-Off)

1. `[TBD]` **Language:** English (with Manglish), Chinese (with Malaysian terms), or bilingual EN/ZH toggle? *(Recommended: Bilingual EN/ZH toggle + local flavor)*
2. `[TBD]` **Viewport Priority:** Mobile portrait-first (like Boss Kira, centered on desktop) or desktop landscape-first? *(Recommended: Mobile portrait-first / responsive for one-thumb toilet pushing)*
3. `[TBD]` **Economy & Appraisal Exclusivity:** Starting RM (recommended: RM 30)? Broke fallback (free plain water / porridge / skip)? After paying to appraise, can the player also earn flush RM for that stool, or is it strictly Flush (earn) vs. Appraise (pay for rank)?
4. `[TBD]` **Ranking Rules:** All-time vs. weekly reset? When appraising a new stool, auto-overwrite or prompt player to choose whether to replace? Flat +10% bonus for ranked players or tiered (e.g., Top 50% +5%, Top 20% +10%, Top 10% +15%)?
5. `[TBD]` **Daytime Meal Structure:** Strict Breakfast / Lunch / Dinner slots, or a single free fullness meter (0–100%) across all 6 shops until full or skipping to night? *(Recommended: Visual 3-meal slots + fullness cap, allowing main + drink per visit)*
6. `[TBD]` **Food Status Approval:** Approve the 6 proposed dynamic food statuses in Section 7.2, or add/remove any?
7. `[TBD]` **Auth Providers:** Email + password (+ optional Guest play-first mode), or add Google OAuth? *(Recommended: Email + password + Guest)*
8. `[TBD]` **First-Launch 3D Assets:** Procedural Three.js BossKira-style vinyl-toy models for v1 (replaceable with `.glb` later)?
