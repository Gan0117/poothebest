# Contributing Guide — PooTheBest

Every contributor (human or subagent) follows these rules to keep history readable, bisectable, and safe to review.

## 1. Small Atomic Commits

- **One logical change per commit.** Target **≤ 250 lines** of hand-written code (generated lockfiles and migrations excluded when atomic).
- **Separate unrelated domains.** Put database migrations, 3D models, UI components, balance data, and docs in separate commits.
- **Keep every commit green.** Code committed on a branch should compile and pass its relevant check or test.

## 2. Commit Message Format (Conventional Commits)

```text
<type>(<scope>): <imperative summary in ≤ 72 chars>

Why: <1 line linking to the requirement, bug, or design goal>
Changes:
- <distinct change 1>
- <distinct change 2>
Verified: <exact test/build/manual check run and result>
```

### Allowed `<type>`

| Type | Use for |
| --- | --- |
| `feat` | New gameplay, UI, 3D, or backend feature |
| `fix` | Bug fix |
| `docs` | Documentation, specs, ADRs, comments-only updates |
| `art` | 3D geometry, materials, lighting, audio, textures |
| `balance` | Food stats, nutrition weights, economy prices, rewards |
| `db` | Supabase migrations, SQL functions, RPCs, RLS policies |
| `style` | CSS/HUD styling or formatting with zero logic change |
| `refactor` | Code restructuring with zero behavior change |
| `test` | Adding or updating automated tests |
| `chore` | Build config, dependencies, tooling, scaffolding |

### Allowed `<scope>`

`auth`, `shops`, `food`, `nutrition`, `minigame`, `stool`, `appraiser`, `ranking`, `3d`, `ui`, `db`, `docs`, `project`

### Examples

**Good:**

```text
feat(minigame): shrink perfect zone on hemorrhoid over-power

Why: Implement requirement.md Section 5 over-power penalty during the 10s push loop.
Changes:
- Track consecutive over-power duration in ToiletGaugeState
- Shrink perfectZoneWidth down to a 12% minimum floor when hemorrhoid triggers
- Emit painPulse event for UI shake and feedback
Verified: npm test -- toilet-gauge passed (6/6 assertions).
```

**Bad:**

```text
update stuff
```
*(Missing type/scope, vague summary, bundles unknown changes, no verification.)*

## 3. Branching & Integration

- Branch naming: `<type>/<scope>-<short-slug>` (e.g., `feat/minigame-force-gauge`, `db/ranking-rls`).
- Keep feature work on branches and merge cleanly into `main` only after `qa-reviewer` or PM sign-off.
- The initial Milestone 0 docs commit is the sole direct commit allowed on `main`.
- Never force-push or rewrite shared branch history.

## 4. Code & Security Hygiene

- **Secrets:** Never commit `.env`, database passwords, or `service_role` keys. Client env examples (`.env.example`) list only `VITE_SUPABASE_URL` and the publishable/anon key.
- **Verification:** Any non-trivial logic (nutrition formula, AF1/AF2 triggers, minigame scoring, RLS policies) ships with an automated test or repeatable self-check in the same commit or the immediate paired `test(...)` commit.
- **Shortcuts:** Intentional v1 trade-offs require a one-line comment: `// shortcut: <limit>, <when to upgrade>`.
- **Scope discipline:** Change only what the task requires; keep diffs minimal and avoid speculative abstractions.
