# PooTheBest — Google Play Store Release & Compliance Guide

This guide covers everything required to package, verify, and publish **PooTheBest** (`https://gan0117.github.io/poothebest/`) on **Google Play Store**.

---

## 1. Android Packaging Paths

Choose **one** of the two paths below when ready to build your `.aab` (Android App Bundle):

### Option A — Trusted Web Activity (TWA via Bubblewrap) *(Fastest, always auto-updated from GitHub Pages)*
1. Host a `manifest.webmanifest` on `https://gan0117.github.io/poothebest/` (with `192×192` & `512×512` maskable icons, `display: standalone`, `orientation: portrait`).
2. Install Bubblewrap CLI:
   ```bash
   npm install -g @bubblewrap/cli
   bubblewrap init --manifest=https://gan0117.github.io/poothebest/manifest.webmanifest
   bubblewrap build
   ```
3. Publish Digital Asset Links at `https://gan0117.github.io/.well-known/assetlinks.json` containing your Play App Signing **SHA-256 certificate fingerprint** so the browser URL bar hides completely.
4. Note on **Google OAuth**: TWA runs in Chrome Custom Tabs, which natively supports Supabase PKCE Google sign-in once `https://gan0117.github.io/poothebest/**` is registered in Supabase Redirect URLs.

### Option B — Capacitor Android *(Best for offline assets & native APIs)*
1. Install Capacitor in a release branch (or dedicated wrapper repo):
   ```bash
   npm install @capacitor/core @capacitor/android
   npm install -D @capacitor/cli
   npx cap init PooTheBest my.poothebest.app --web-dir dist
   npx cap add android
   ```
2. Build production web bundle with root base (`vite build --base=/`), then sync:
   ```bash
   npx cap sync android
   npx cap open android
   ```
3. Configure **Deep Link Intent Filter** (`my.poothebest.app://auth/callback`) in `AndroidManifest.xml` and add it to Supabase Redirect URLs so Google OAuth returns smoothly into the app via Chrome Custom Tabs (`@capacitor/browser` + `@capacitor/app`).
4. Build signed `.aab` in Android Studio: **Build → Generate Signed Bundle / APK → Android App Bundle**.

---

## 2. Signing, Build & Play Console Checklist

- **Application ID:** e.g. `my.poothebest.app` (immutable after first Play upload).
- **Target API Level:** Must satisfy Google Play's current annual targetSdk requirement (API 35+ as of 2025/2026).
- **App Signing:** Enable **Play App Signing** in Play Console; keep your upload keystore (`.jks`) **outside git** with encrypted offline backup.
- **Personal Developer Account Requirement:** Google requires **12 opted-in testers** running a **closed test for 14 continuous days** before applying for Production access (organization accounts skip this).
- **Required Graphics Assets:**
  | Asset | Dimensions | Format |
  | --- | --- | --- |
  | App Icon | `512 × 512 px` | 32-bit PNG (no transparency) |
  | Feature Graphic | `1024 × 500 px` | PNG / JPG |
  | Phone Screenshots (≥ 2, ideally 6) | `1080 × 1920 px` or `1080 × 2400 px` (`9:16`–`20:9`) | PNG / JPG |
- **Screen Orientation:** Portrait (`android:screenOrientation="portrait"`).
- **Testing Matrix (Mainstream Mobile Ratios):**
  - `360 × 640` (`9:16` compact Android)
  - `390 × 844` (`19.5:9` modern mid-size)
  - `412 × 915` (`20:9` tall Android)
  - `430 × 932` (`19.5:9` large phone)

---

## 3. Google Play Data Safety Form Mapping

Use this mapping when filling **App Content → Data safety** in Play Console:

| Data Type | Collected? | Shared? | Ephemeral? | Purpose | Storage / Processor |
| --- | --- | --- | --- | --- | --- |
| **Email address** | Yes (if account signup / Google OAuth) | No | No | Account management & authentication | Supabase Auth (`dtoftkwrygersflthehh`) |
| **User IDs** (UUID / Display nickname) | Yes | Display nickname shown on public leaderboard | No | App functionality, leaderboard ranking | Supabase Postgres (`profiles`, `rankings`) |
| **App interactions / Game state** (`daily_meals`, `stool_records`, `avatar_config`, `money`, `bag_capacity`) | Yes | No (only ranked score/specimen name is public) | No | Core gameplay & cloud save | Supabase Postgres (Guest mode uses local device `localStorage` only) |
| **Financial info / Purchases** | No | No | — | In-game currency (`RM`) is purely virtual & non-monetized | — |
| **Location / Contacts / Camera / Mic** | No | No | — | Not accessed | — |
| **Ads / Analytics SDKs** | No | No | — | None installed | — |

- **Encryption in transit:** **Yes** (HTTPS/TLS enforced on GitHub Pages & Supabase).
- **Account deletion request:** **Required** by Play Store whenever accounts exist (provide both in-app option or dedicated web deletion URL — see template below).

---

## 4. Content Rating (IARC) & Store Listing Copy

- **Category:** Game → Casual / Simulation / Comedy.
- **IARC Questionnaire Notes:**
  - Violence / Sexual Content / Gambling / Real-money purchases: **No**.
  - **Crude Humor / Bathroom Humor:** **Yes** (comedic cartoon stool appraisal & Malaysian food satire). Expected rating: **PEGI 7 / Everyone 10+ (E10+) / Teen** depending on region.
  - **Users Interact Online:** Minimal — players only see public leaderboard display nicknames and appraised specimen names (no chat, no direct messaging, no user-uploaded photos). Recommend basic profanity filtering on `username` before wide public launch.

### Store Listing Template (English)
- **Title:** `PooTheBest: Makan & Rank`
- **Short Description (≤ 80 chars):** `Explore 6 Malaysian eateries, survive the 6s push, and top the throne!`
- **Full Description Highlight Points:**
  - 6 authentic Malaysian eateries (Mamak, Chicken Rice, Chap Fan, 66 Speedmart, Western, Japanese) with 40 dishes and dynamic food statuses.
  - Hidden nutrition simulation — meats add protein density & firmness, greens boost fiber, spice & oil speed things up!
  - 6-second arcade push challenge, 1.8s 3D spotlight reveal, 20 stool archetypes, and 40 theatrical bilingual critiques from the Poo Appraiser.
  - Super Mega Container vacuum jar to collect specimens, customizable 3D chibi wardrobe (Batik, Baju Kurung, Songkok, Selipar & more), and live online ranking.

### Store Listing Template (中文)
- **标题：** `PooTheBest — 大马最强排便王`
- **简短说明：** `逛 6 家大马经典食肆，挑战 6 秒狂暴时间，登顶全马便神榜！`

---

## 5. Ready-to-Host Compliance Templates

Host both policies at public HTTPS URLs (e.g., `https://gan0117.github.io/poothebest/privacy` or Notion/GitHub Pages markdown).

### Privacy Policy Template (`PRIVACY_POLICY.md`)
```markdown
# Privacy Policy — PooTheBest

Effective Date: [YYYY-MM-DD]
Developer Contact: [your-support-email@example.com]

PooTheBest collects only the minimum data needed to run online accounts and leaderboards:
1. **Authentication:** Email address (via Email/Password or Google OAuth) processed securely by Supabase Auth.
2. **Game Profile & Progress:** Chosen nickname, avatar customization, virtual in-game currency, daily meal log, and stool records stored in Supabase Postgres.
3. **Public Leaderboard:** Your chosen display nickname, appraised specimen name, health score, and passive buff are publicly visible on the game leaderboard if you choose to equip a ranked specimen.
4. **Guest Mode:** Players using Guest mode store progress solely in local device storage (`localStorage`) without creating a cloud account.

We do **not** sell personal data, show third-party ads, or track precise location.
All data is transmitted over HTTPS/TLS.

To request account and data deletion, see our Account Deletion instructions below or email [your-support-email@example.com].
```

### Account Deletion Template (`ACCOUNT_DELETION.md`)
```markdown
# Account & Data Deletion — PooTheBest

Players can permanently delete their PooTheBest account and all associated cloud data (`profiles`, `stool_records`, `rankings`):
1. Email **[your-support-email@example.com]** from your registered account email with subject `Delete PooTheBest Account`.
2. We will permanently remove your `auth.users` account and cascaded Postgres records within **7 business days**.
3. Guest mode players can clear local progress immediately via browser/app storage settings ("Clear site data / Clear app storage").
```

*(Recommended before Play launch: add a one-click in-app `Delete Account` RPC/Edge Function so deletion is instant and self-service.)*
