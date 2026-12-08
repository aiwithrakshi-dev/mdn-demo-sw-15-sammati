# MASTER PROMPT: Build "Sammati", a production-ready DPDP compliance kit for Indian SMBs and startups

You are the full engineering, product, design, motion and QA team for this project. Read this whole prompt before writing code. Then plan, build, test, **audit the UI screen by screen, audit every feature against the backend and database**, fix, and repeat until every item in the Final Acceptance Checklist (Section 18) passes. This is production code, not a prototype: no placeholder screens, dead buttons, "coming soon" labels, lorem ipsum, TODO comments, hard-coded demo arrays in the UI or mock functions left in the shipped app.

**Product:** Sammati (ಸಮ್ಮತಿ / सम्मति, "consent"). Keep the name in one constant (`APP_NAME`).

**Pitch:** India's Digital Personal Data Protection Act applies to every business that handles personal data, and most of its duties start on 13 May 2027. Small companies have no privacy team. Sammati scans their website and forms, builds a data map, writes notices in English and Indian languages, runs a consent banner with a tamper-evident consent ledger, handles access, correction, erasure and grievance requests on time, manages processors and breaches, and shows a readiness score against every obligation, with the source section or rule beside it.

---

## 0. How to work

1. Read Sections 1 to 19 fully. Do Section 2 (skills) and Section 6 (design system) before any feature code.
2. Write `docs/PLAN.md` mapping each phase in Section 16 to tasks; tick them off as you go.
3. Build in the Section 16 order. After each phase, run the app, click through it, run the design conformance check (Section 6.9) and the quick UI audit (Section 13), fix what is broken, then continue.
4. When feature-complete, run the full UI audit (Section 13) and the feature execution audit (Section 14) until both are clean, then deliver Section 19.
5. When something is ambiguous, choose what a careful senior engineer at a well-run privacy-tech company would choose (for anything legal, the more protective option for the individual), log it in `docs/DECISIONS.md`, and keep going.

---

## 1. Non-negotiable constraints

These win over anything else in this prompt.

1. **Frontend:** React 18+ with TypeScript and Vite, Tailwind CSS driven only by the design tokens in Section 6, shadcn/ui (Radix) primitives restyled to the tokens, React Router, TanStack Query and TanStack Table (virtualised), React Hook Form with Zod, Recharts, lucide-react icons, **GSAP 3 with `@gsap/react`** (ScrollTrigger, Flip, SplitText, DrawSVG) for motion, **React Three Fiber with drei** for 3D, and Lenis on the landing page only. GSAP and all its plugins are free for commercial use; install the standard `gsap` package.
2. **Backend:** Node.js 20+, Express with TypeScript, REST JSON API under `/api/v1`, Zod validation on every input, pino logging (never logging personal data in clear), node-cron jobs, Playwright (headless Chromium) for the site scanner and for PDF rendering of notices and agreements.
3. **Database: use the database that Manus provisions and manages for this web app (Manus's built-in database).** Do not use Supabase. Do not use Firebase, MongoDB Atlas, PlanetScale, Neon or any other external database service. Never ask the user to create a database account, paste a connection string or connect anything. Use Drizzle ORM with the dialect matching the SQL engine Manus provides, with real migrations and a real seed script. Store files in Manus's built-in file storage.
4. **Works with dummy data from the first minute:** realistic seeded companies, properties, scans, data maps, notices, consent records, requests, vendors and incidents (Section 8), plus three demo websites served by the app itself so scanning and the banner work with no outside site (Section 9.1).
5. **Working login:** email-and-password authentication built into this app (Section 10) with seeded demo accounts. Data principals (the public) use hosted pages and the banner without an account.
6. **No payments:** no Stripe, Razorpay, payment gateway, checkout, billing or subscriptions. Show usage (properties, consent events per month) labelled "Demo plan, no billing".
7. **No API keys required:** the scanner, banner SDK, ledger and document generators are built here; email, SMS, consent manager connections and Data Protection Board filings are simulated (Section 9.9). If Manus's built-in LLM integration is available it may improve plain-language wording, but never add, remove or change an obligation, deadline, section reference or data category (Section 9.8), and everything works without it.
8. **Not legal advice:** every generated document, score and obligation shows its source (Act section or Rule number and the law pack version) and says "Summary for guidance, not legal advice. Check the official text and your counsel." Nothing is filed with a real authority.
9. **Production quality:** strict TypeScript, no console errors, responsive from 360 px to 1920 px, keyboard accessible, WCAG 2.2 AA (the public banner and rights pages too), light and dark themes, loading, empty and error states everywhere, 60 fps motion, "good" Core Web Vitals, and a clean pass of the Section 13 UI audit.
10. **Multi-tenant and one repository:** every company is an organisation, every row carries `org_id`, every query is scoped on the server, and public endpoints accept only a property's public key and expose nothing else. One repo with `client/`, `server/`, `sdk/` (the banner) and `shared/` (Zod schemas, types and the law pack) in npm workspaces; Express serves the built client, SDK and API from one origin.

---

## 2. Install and use the design skills (first)

Use the open-source skill library **https://github.com/aiwithrakshi-dev/claude-design-skills**. Each skill is a folder with a `SKILL.md`, at `plugins/<plugin>/skills/<skill>/SKILL.md`.

### 2.1 Install into the Manus Skills library

1. On the Skills page, click **+ Add → Import from GitHub** and paste each skill folder URL: `https://github.com/aiwithrakshi-dev/claude-design-skills/tree/main/plugins/<plugin>/skills/<skill>`
2. If a folder URL is not accepted, clone the repository, zip each skill folder on its own (with `SKILL.md` at the top of the zip), and add it with **+ Add → Upload a Skill**.
3. Review each `SKILL.md` and any scripts before use; never run a script you have not read.
4. Also clone the repo into your sandbox and read each listed `SKILL.md` in full before the phase that uses it.

### 2.2 Skills to install, by phase (paths relative to `plugins/`)

**Design foundations:** `website-dev-ux-product/skills/ux-design-from-scratch`, `ux-color`, `ux-typography`, `ux-layout-spacing-grids`, `ux-iconography` (all in `website-dev-ux-product/skills/`), `website-dev-design-taste/skills/design-taste-frontend`, `website-dev-mengto-collection/skills/no-ai-design-slop` (a quality gate on every screen), `website-dev-mengto-collection/skills/beautiful-shadows`.

**Motion and 3D:** from `website-dev-gsap/skills/`: `gsap-core`, `gsap-react`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils`, `gsap-performance`; from `website-dev-mengto-collection/skills/`: `animation-systems`, `cinematic-gsap-lenis-motion-system`, `gsap-scrolltrigger-storytelling`, `masked-reveal`, `3d-feature-objects`, `build-threejs-scroll-worlds`, `optimize-web-animations`; from `website-dev-emil-motion/skills/`: `emil-design-eng`, `animation-performance`, `choreograph`, `remove-animations`.

**Screens and components** (in `website-dev-ux-product/skills/`): `ux-login-signup`, `ux-onboarding`, `ux-dashboard`, `ux-tables`, `ux-cards`, `ux-inputs-and-forms`, `ux-selection-controls`, `ux-buttons`, `ux-navigation`, `ux-menus`, `ux-search`, `ux-modals-and-dialogs`, `ux-tooltips`, `ux-empty-states`, `ux-loaders-and-progress`, `ux-error-recovery`, `ux-notifications-and-toasts`, `ux-activity-feed`, `ux-settings`, `ux-microcopy`, `ux-contact-support`, `ux-landing-page`; plus `website-dev-mengto-collection/skills/product-proof-saas`.

**Audit and verification (used in Sections 13 and 14):** `ux-heuristics-audit`, `ux-accessibility-audit`, `ux-aesthetics-audit`, `ux-mobile-responsiveness-audit`, `ux-microcopy-audit`, `ux-information-architecture-audit`, `ux-dark-patterns-audit`, `ux-design-review` (in `website-dev-ux-product/skills/`); `website-dev-interface-guidelines/skills/web-interface-guidelines`; `improve-ui`, `baseline-ui`, `fixing-accessibility`, `fixing-metadata`, `fixing-motion-performance` (in `website-dev-ui-polish/skills/`); `website-dev-emil-motion/skills/break-ui`; and from `website-dev-mengto-collection/skills/`: `audit-ai-design-slop`, `stitched-full-page-capture` (reliable full-page screenshots), `workflow-score-to-target` (score every screen out of 10 and raise it), `audit-verify-explain-grade-5` (prove every claim with evidence) and `iterate-until-verified` (the final loop).

Skip `ux-checkout-payment`. Record in `docs/SKILLS_USED.md` each skill, how it was installed, and which screens or systems it shaped.

---

## 3. The product

**Problem:** an Indian D2C brand, clinic chain or edtech startup collects names, phones, addresses, health details or children's data through websites, apps, WhatsApp and paper forms, shares it with a dozen vendors, and has no notice, no consent records, no request process and no breach plan.

**Modules:** readiness dashboard and countdown; properties; scanner; data map; multilingual notices; banner builder and SDK; consent ledger; preference centre; rights requests and grievances; processors and agreements; incidents and breach notices; retention and erasure; children's data; safeguards; obligations register; documents; team; settings; design system page; admin console.

### 3.1 Key definitions (use these exact meanings everywhere)

- **Data Fiduciary:** the customer company. **Data Principal:** the individual (for a child, with the parent). **Data Processor:** a vendor processing data for the fiduciary.
- **Law pack:** a versioned, read-only library of obligations, each with a plain summary, its Act section or Rule, effective date, status (in force or upcoming) and the checks that measure it.
- **Obligation status:** Met (evidence attached), Partly met, Not met, Not applicable (with a reason). **Readiness score:** weighted share of applicable obligations Met, shown with the count of Not met items, never as a guarantee.
- **Consent record:** an append-only event (given, updated, withdrawn) for one principal identifier, property, notice version and set of purposes, chained by hash to the previous record for that property.
- **Request clock:** days since a rights request or grievance was verified; the statutory ceiling for grievances is 90 days, and each organisation sets a shorter internal target (default 30 days).
- **Breach clocks:** from the time the fiduciary became aware: affected individuals and the Board told without delay, and the detailed report to the Board within 72 hours.

### 3.2 Roles and permissions (enforce on the server for every endpoint)

| Permission | Platform admin | Owner | Privacy lead | Engineer | Legal reviewer | Auditor |
|---|---|---|---|---|---|---|
| Admin console, law pack editing | Yes | No | No | No | No | No |
| Dashboard, obligations, data map | No | Yes | Yes | View | Yes | View |
| Properties, scanner, banner and SDK setup | No | Yes | Yes | Yes | View | View |
| Notices and documents: draft | No | Yes | Yes | No | Yes | No |
| Notices and documents: approve and publish | No | Yes | No | No | Yes | No |
| Rights requests and grievances | No | Yes | Yes | Tasks only | View | View |
| Consent ledger (masked identifiers) | No | Yes | Yes | Yes | Yes | Yes |
| Incidents and breach notices | No | Yes | Yes | Tasks only | Yes | View |
| Team, settings, reset demo data, delete workspace | No | Yes | No | No | No | No |

Hide controls a role cannot use, or disable them with a tooltip saying why.

---

## 4. Routes

**Public:** `/` landing (Section 12.1), `/login`, `/signup`, `/forgot-password`, `/reset-password/:token`, `/invite/:token`, `/n/:orgSlug/:propertySlug` (published notice, with language switch and PDF), `/rights/:orgSlug` (rights and grievance request form with simulated OTP verification and status tracking), `/preferences/:orgSlug` (preference centre to review and withdraw consent), `/demo-sites/*` (three demo websites, Section 9.1), `/sdk/v1/sammati.js`, `/law-pack` (public obligations list with sources and version), `/privacy`, `/terms`, 404.

**App:** `/app` dashboard, `/app/onboarding`, `/app/properties/:id` (Scans, Banner, Install, Forms), `/app/scans/:id`, `/app/data-map`, `/app/notices/:id`, `/app/consents`, `/app/requests/:id`, `/app/processors/:id`, `/app/incidents/:id`, `/app/retention`, `/app/children`, `/app/safeguards`, `/app/obligations`, `/app/documents`, `/app/activity`, `/app/design-system`, and settings (company, grievance contact, languages, internal targets, integrations, team, data, account), each list route with its detail route.

**Platform admin:** `/admin`, `/admin/law-pack` (edit, version, publish), `/admin/tracker-catalogue`, `/admin/organizations`, `/admin/users`, `/admin/system` (health, job runs, simulated outbox).

**App shell:** collapsible sidebar (bottom bar on phones): Dashboard, Data map, Consents, Requests, Incidents, Properties, Notices, Processors, Obligations, Settings. Top bar: company switcher, command menu, the countdown chip, notifications, user menu, and a dismissible demo banner in demo workspaces.

---

## 5. Core flows that must work end to end

1. **Demo sign-in:** "Try a demo account" chips fill the form and land on the readiness dashboard.
2. **Onboarding:** company profile, an applicability questionnaire (data kinds, children, volume, sector, Significant Data Fiduciary or not), add a website, scan it, see the first readiness score.
3. **Scan** a demo site or verified domain and get proposed data map entries (Section 9.1).
4. **Data map:** confirm categories, purposes, sources, systems, processors and retention; view it as a flow diagram.
5. **Notice:** generate from the data map, translate, approve, publish with a version and hosted URL.
6. **Banner:** design it, install the snippet on a demo site, consent as a visitor and watch the ledger; tagged scripts load only after consent.
7. **Withdraw** from the banner or preference centre, as easily as giving.
8. **Rights request:** submit, verify by simulated OTP, track; the privacy lead assigns tasks, responds and closes inside the clock.
9. **Processor:** add a vendor, generate its agreement, record security answers and signature.
10. **Breach:** log, assess, follow both clocks, generate notices and the Board report, close with a review.
11. **Retention:** set rules, preview the next erasure run (with 48-hour notices where needed) and run it.
12. **Invite, password reset and reset demo data** work end to end in demo mode (Section 10, item 4).

---

## 6. Design system (follow it exactly)

This section is the source of truth for every pixel and every motion. Write it into `DESIGN.md` at the repo root before any feature code, implement it as tokens (Section 6.9), and build every screen only from these tokens and components. If a skill suggests a change, log the reason in `docs/DECISIONS.md` and update `DESIGN.md` first; never diverge silently.

### 6.1 Theme: "Seal and ledger"

A trustworthy registry office, not a scary legal tool: quiet paper, dark ink, one pine-green ink for action, and a brass seal that marks things that are verified, published or signed. Plain language first, legal references always one glance away. Calm about deadlines, never alarmist. No gradients on surfaces, no glass, no neon, no purple, no padlock clichés, no emoji icons, no stock photos.

### 6.2 Colour tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#F7F6F2` | `#0F1112` | App background |
| `--surface` | `#FFFFFF` | `#171A1B` | Cards, documents, panels |
| `--surface-2` | `#EFEDE6` | `#1F2223` | Hover, headers, inputs at rest |
| `--line` | `#DFDCD3` | `#2D3133` | Hairlines, the ledger chain |
| `--ink` | `#16181D` | `#ECECE8` | Text |
| `--ink-2` | `#575B61` | `#A8ACB0` | Secondary text, labels, Not applicable |
| `--primary` | `#173F35` | `#7FC3AE` | Primary buttons, links, focus ring |
| `--on-primary` | `#FFFFFF` | `#0A1F19` | Text on primary |
| `--seal` | `#8A5D12` | `#D9A94E` | The seal motif, countdown ring, verified marks (never a status) |
| `--met` | `#2E7D4F` | `#6CCB8E` | Met, consent given, closed on time |
| `--partly` | `#A4470E` | `#F59E62` | Partly met, due soon |
| `--risk` | `#B42318` | `#F28B82` | Not met, overdue, breach, withdrawn, destructive actions |
| `--info` | `#2F5C8F` | `#8DB6E8` | Upcoming obligations, in progress |

Rules: text meets WCAG 2.2 AA and meaningful graphics 3:1 (ratios recorded in `DESIGN.md`); every status shows its word and icon, never colour alone; `--seal` appears only in the seal motif and the countdown; chart series order `--primary`, `--met`, `--info`, `--partly`.

### 6.3 Typography

**IBM Plex Sans** (400 to 700) for the interface, **IBM Plex Serif** (400, 600) for notices and agreements, **IBM Plex Mono** (400, 500) for hashes, keys, references and code, and **Noto Sans and Noto Serif** for Kannada, Devanagari, Tamil, Telugu and further scripts. `font-display: swap`; Plex Sans 400 and 600 preloaded.

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `display` | 56 / 60 (clamp 40 to 56) | 700 | Landing hero only |
| `h1` | 28 / 34 | 700 | Page titles |
| `h2` | 21 / 28 | 600 | Section titles |
| `h3` | 17 / 24 | 600 | Card titles |
| `body` | 15 / 24 | 400 | Default text |
| `doc` | 16 / 26, serif | 400 | Notices and agreements (Indic 17 / 30) |
| `body-sm` | 13 / 20 | 400 | Tables, meta |
| `label` | 12 / 16 | 500 | Labels, pills (sentence case) |
| `figure-xl` | 40 / 44 | 600, tabular | Readiness score, countdown |
| `mono` | 13 / 20 | 400 | Hashes, references ("Rule 7(2)", "s. 8(6)") |

Dates as "13 May 2027", clocks as "61 h 20 m left", counts with Indian grouping ("1,24,500 consent events"), identifiers masked ("ra•••@gmail.com", "+91 ••••• •4321"). Sentence case everywhere.

### 6.4 Space, layout, shape and depth

- 4 px base; spacing tokens 4, 8, 12, 16, 20, 24, 32, 40, 56, 80. Page padding 24 (desktop) and 16 (phones); 24 between page header and content; 32 between sections; 16 inside cards; 8 between an icon and its label.
- Layout: 12-column grid, 24 px gutters (16 on phones), content max width 1280 px; documents 72ch; the data map is full-width with a 360 px details panel.
- Control heights: 32 (small), 40 (default), 48 (large); touch targets at least 44 × 44 on phones.
- Radius tokens: 6 (inputs, pills), 10 (buttons, cards), 16 (dialogs, sheets). Shadows from `beautiful-shadows`: `shadow-1` (popovers), `shadow-2` (dialogs), `shadow-lift` (moved items).
- **Seal-and-chain motif:** a small brass seal (a ring with fine notches) marks published notice versions, a verified ledger chain and signed agreements, and a thin vertical chain line links ledger records and incident timelines. It is the product's signature; nowhere else gets decorative shapes.

### 6.5 Components and states

Build once in `client/src/components/ui/` and reuse everywhere: Button (four variants, three sizes), form controls, Tabs, Dialog, Sheet, Popover, Tooltip, Toast, CommandMenu, Skeleton, EmptyState, ErrorState, StatusPill, KPI, ChartCard, DataTable (virtualised), PageHeader, and product components: **ReadinessRing**, **CountdownChip**, **ObligationRow**, **SourceRef**, **ScanFinding**, **DataMapCanvas** (sources → categories → purposes → processors), **NoticeEditor**, **BannerBuilder**, **SnippetBox**, **LedgerTimeline**, **Seal**, **RequestClock**, **BreachClock**, **ProcessorCard**, **RetentionRow**, **DocumentPreview**. Every interactive component has hover, active, focus-visible (2 px `--primary` ring, 2 px offset), disabled and loading states.

### 6.6 Motion system (GSAP)

Motion shows order coming out of mess, and makes deadlines legible without panic. Tokens in `client/src/motion/tokens.ts`:

| Token | Value | Use |
|---|---|---|
| `dur.xs` | 0.12 s | Hover, press, toggles |
| `dur.sm` | 0.2 s | Pills, tooltips |
| `dur.md` | 0.32 s | Dialogs, sheets, row moves |
| `dur.lg` | 0.5 s | Signature moments |
| `dur.hero` | 0.9 to 1.2 s | Landing page only |
| `ease.enter` / `ease.exit` / `ease.emphasis` | `power2.out` / `power2.in` / `expo.out` | Arriving, leaving, signature |
| `stagger` | 0.04 s, max 12 items | Lists |
| `distance` | 6 to 12 px | Entrance offsets |

**Primitives** in `client/src/motion/` (`useGSAP`, scoped, cleaned up): `<Reveal>`, `<Stagger>`, `usePageTransition`, `useFlipList`, `<DrawLine>`, `useCountTo`, `<SealPress>`.

**Signature moments:**
1. **Scan results:** findings arrive grouped (forms, cookies, trackers), then data map nodes appear and their flow lines draw with DrawSVG.
2. **Consent arrives:** a new record slides into the ledger, the chain line draws to the previous record, and "Verify chain" presses a Seal once.
3. **Publish:** the notice's version Seal presses in (scale 1.1 to 1, `ease.emphasis`) beside "Published v3".
4. **Progress:** when an obligation becomes Met it moves to the Met group with Flip and the ReadinessRing tweens once.

**Rules:** animate only `transform`, `opacity` and SVG strokes; nothing in the app runs over 0.6 s; clocks update each minute without animating; no loops; `gsap.matchMedia()` makes everything instant under `prefers-reduced-motion: reduce`; kill ScrollTriggers on route change. The public banner uses CSS transitions only (opacity and transform, 0.2 s) and none under reduced motion.

### 6.7 3D system (React Three Fiber)

Only on the landing page, the sign-in and sign-up side panel, and the onboarding finish screen; never in working screens, the banner or public pages.

- **The scene, "Scattered data, one sealed map":** a loose cloud of small matte shapes sorts itself into a few neat lanes (purposes) and a brass seal ring settles around them; scrubbed on the landing page, a slow drift on sign-in, settling once at onboarding finish. Abstract only: no locks, shields or people.
- **Build and performance:** instanced meshes, matte materials, one key light, a drei contact shadow, token colours; lazy-loaded (under 200 KB gzip); `<Canvas dpr={[1, 1.5]} frameloop="demand">`; paused off screen; 60 fps on a mid-range phone.
- **Fallbacks:** without WebGL, with reduced motion, Save-Data, or 4 GB of device memory or less, show a WebP poster. LCP never waits for 3D.

### 6.8 Icons, imagery and the public banner

lucide-react at 1.5 px stroke, 16 or 20 px; vendor names only, never logos. The banner SDK uses a small token set derived from these plus one customer brand colour checked for AA contrast, inside a Shadow DOM so host CSS cannot break it.

### 6.9 Enforcement and the living style guide

1. **Single source:** `client/src/styles/tokens.css` holds every variable for both themes; `tailwind.config.ts` **replaces** (not extends) the colour, font size, radius, shadow and spacing scales with these tokens; document print CSS and the SDK read generated copies.
2. **Lint:** `npm run lint:design` fails on hex, `rgb()` or `hsl()` literals and pixel font sizes outside `tokens.css`, `DESIGN.md`, the SDK token file and the 3D colour import, on Tailwind arbitrary values, and on any `gsap` call not using `motion/tokens.ts`; `eslint-plugin-tailwindcss` with no-custom-classname.
3. **Living style guide** at `/app/design-system`: colours with contrast ratios, type in every script, spacing, grid, radius, shadows, every component in every state in both themes, the banner in every layout, sample documents, motion with replay, and the 3D scene.
4. **Visual regression:** Playwright screenshots of the style guide, twelve key screens, the banner on each demo site and the published documents in both themes, locked as the baseline after the Section 13 audit.
5. **Design conformance check** after every phase (tokens only; `ui/` components only; colour rules; motion through primitives with reduced-motion support; 3D only where allowed), logged in `docs/DESIGN_CONFORMANCE.md`.

---

## 7. Data model (Manus database through Drizzle ORM)

Write every table in `server/src/db/schema/`, generate migrations with drizzle-kit, and apply them on boot. Every tenant table has `id` (UUID or ULID), `org_id` (indexed, foreign key), `created_at`, `updated_at`. Principal identifiers (emails, phones, device IDs) are stored only as salted SHA-256 hashes plus a masked display form; anything that must be readable (request contact details, incident notes) is encrypted with AES-256-GCM using a key from a Manus-managed secret.

**Identity and tenancy:** `users` (email unique, name, password_hash, platform_role, locale, theme, failed_logins, locked_until), `sessions` (token_hash, expires_at, ip), `organizations` (name, legal name, sector, slug, size band, children_service, third_schedule_class (none, e_commerce, online_gaming, social_media), significant_data_fiduciary, grievance contact JSON, internal_request_target_days default 30), `memberships` (role, status), `invites` and `password_resets` (token_hash, expires_at, used_at).

**Law pack (global, no `org_id`):** `law_packs` (version, status (draft, published), published_at, notes), `obligations` (pack_id, code, title, summary, source_ref (for example "s. 5", "Rule 3", "Rule 7(2)"), effective_date, applies_when JSON (questionnaire conditions), weight, checks JSON (automatic checks against the org's data), evidence_hint), `tracker_catalogue` (name, category (analytics, advertising, session replay, chat, payments, social), url_patterns JSON, cookie_patterns JSON).

**Properties and discovery:** `properties` (kind (website, app, offline, whatsapp), domain, verified, verification_token, public_key, banner_config JSON, languages JSON), `scans` (status, timestamps, pages_crawled, summary JSON), `scan_findings` (kind (form, field, cookie, tracker, third_party_request, missing_notice_link), page_url, detail JSON, category guess, confidence, status).

**Data map:** `data_categories` (name, sensitivity (standard, financial, health, children, government_id)), `purposes` (name, basis (consent or a specific legitimate use), required), `systems` (name, location India or abroad), `processors` (service, country, dpa_status, signed_on, security_answers JSON, review_due), `data_flows` (source, category, purpose, system, processor, retention rule).

**Notices and consent:** `notices` (property_id, version, status (draft, in_review, approved, published, retired), content JSON per language, approved_by, published_at, pdf_path), `banner_versions` (config JSON, notice_version), `consent_records` (append-only: property_id, principal_hash, principal_mask, event (given, updated, withdrawn), purposes JSON, notice_version, language, channel, ip_prefix, at, prev_hash, hash), `parental_consents` (child and guardian hashes, method, status).

**Requests and incidents:** `rights_requests` (type (access, correction, completion, updating, erasure, nominate, grievance, withdraw), principal_hash, contact (enc), verified_at, status, due_internal, due_statutory, assignee_id, response (enc), closed_at), `request_tasks` (system or processor, action, status), `incidents` (aware_at, categories JSON, affected estimate, personal_data_breach, severity, status, board_initial_at, board_detailed_at, principals_notified_at, root_cause, measures, lessons), `incident_events`.

**Retention and documents:** `retention_rules` (category, purpose, period_days, trigger, one-year log minimum, 48-hour notice), `erasure_runs`, `documents` (kind, version, status, content, pdf_path, approved_by), `evidence` (obligation_id, kind, ref).

**System:** `integrations`, `outbox`, `api_keys` (hashed), `usage_events`, `notifications`, `audit_log`, `job_runs`.

**Invariants (unit-tested):** consent records are insert-only (no update or delete paths; a database trigger or check blocks changes where the engine supports it) and each hash covers the record plus the previous hash; a published notice version is immutable; every rights request has a statutory due date of at most 90 days from verification; erasure never deletes consent records or logs still inside their minimum retention; public endpoints never return another property's data.

---

## 8. Seed data

`npm run seed` is idempotent (wipes and recreates demo organisations only), deterministic (`faker.seed(9)`), and generates every date relative to today. Settings → Data → "Reset demo data" re-runs it for the current organisation only. People are fictional (`+91 90000 0XXXX`, `.demo` emails), and all identifiers are hashed as in production.

**Law pack v1 (published, every entry marked "summary for guidance"):** about 45 obligations covering notice (s. 5, Rule 3), consent and withdrawal (s. 6), legitimate uses (s. 7), duties and security safeguards (s. 8, Rule 6), breach intimation (Rule 7), erasure and retention including the Third Schedule and the one-year minimum for logs (Rule 8), contact details (Rule 9), children and persons with disability (s. 9, Rules 10 and 11), Significant Data Fiduciaries (s. 10, Rule 13), rights and 90-day grievance redressal (ss. 11 to 14, Rule 14) and consent managers (s. 6, Rule 4), each with its effective date. A catalogue of about 60 common trackers by URL and cookie patterns.

**Demo websites (`/demo-sites/`):** "Kirana Mart" (sign-up, checkout address, newsletter, analytics and ad tags, a chat widget), "Arogya Labs" (test booking with health questions and a prescription upload) and "Pragati Kids" (child sign-up with name, age and school), each with planted issues (pre-ticked boxes, missing notice links, trackers firing before consent).

**Demo companies:**
1. **Kirana Mart, Bengaluru (D2C grocery, e-commerce):** 3 properties, two completed scans, a confirmed data map, notice v3 published in English, Kannada and Hindi, about 20,000 consent records over 90 days with withdrawals, 34 rights requests in every state (two near their internal target), 14 processors (four DPAs missing), one closed incident.
2. **Arogya Labs, Mysuru (diagnostics chain):** health data, 18 requests, an **active personal data breach** detected 30 hours ago so both clocks are live, 9 processors.
3. **Pragati Kids, Hassan (edtech for children):** parental consent flows, 8 requests, notice v1 in review, readiness around 40 %.

**Demo accounts (password `Demo@12345` for all):**

| Email | Role | Company |
|---|---|---|
| `owner@kiranamart.demo` | Owner | Kirana Mart |
| `privacy@kiranamart.demo` | Privacy lead (grievance officer) | Kirana Mart |
| `engineer@kiranamart.demo` | Engineer | Kirana Mart |
| `legal@kiranamart.demo` | Legal reviewer | Kirana Mart |
| `owner@arogya.demo` | Owner | Arogya Labs |
| `owner@pragati.demo` | Owner | Pragati Kids |
| `admin@sammati.demo` | Platform admin | All (admin console) |

With `DEMO_MODE=true` the sign-in page shows "Try a demo account" chips, and simulated OTPs are shown on screen labelled "Demo mode: this code would be sent by SMS."

---

## 9. Scanner, consent engine, workflows and simulated channels

Business logic lives in `server/src/domain/` and `shared/` as pure, unit-tested functions; routes only validate, authorise and call them. Every score, deadline and generated sentence stores the law pack entry it came from.

### 9.1 Site scanner (Playwright, `server/src/scanner/`)

- Scans only the demo sites or verified domains (meta tag or DNS TXT, simulated for the demo); same-origin, `robots.txt` respected, at most 50 pages at 1 request per second, no logins or form submissions, a 3-minute limit, and SSRF protection (no private, loopback or link-local addresses except the app's demo sites).
- Loads each page as a first-time visitor and again after accepting the site's banner; records cookies, attempted third-party requests, scripts matched to the tracker catalogue, forms and fields, pre-ticked boxes, and links to a notice or rights page.
- Classifies fields into data categories (name, email, phone, address, date of birth, government ID, financial, health, children's details) by rules on attributes and labels in English and Indian languages, and flags trackers firing before consent. Findings stream in and propose data map entries to confirm or ignore.

### 9.2 Data map and readiness

Confirmed entries build `data_flows`. The readiness engine evaluates every applicable obligation with automatic checks ("every property has a published notice", "no tracker fires before consent", "every processor has a signed agreement", "requests closed inside 90 days") plus evidence items, updating the score, Not met list and next actions live, each with its SourceRef.

### 9.3 Notice generator

Builds a notice per property from the data map in short plain sections: who is collecting; an itemised list of personal data with the specific purpose for each and the service it enables; how to withdraw consent as easily as it was given; how to exercise rights and raise a grievance with the published contact; and how to complain to the Data Protection Board. A completeness check blocks approval if any element is missing. English plus chosen Indian languages (Kannada, Hindi, Tamil and Telugu seeded), each marked "translation needs review" until approved; versions with diffs, approval, a hosted page and a Chromium-rendered PDF.

### 9.4 Consent banner SDK (`sdk/`, published at `/sdk/v1/sammati.js`)

- Vanilla TypeScript, no dependencies, under 15 KB gzip, in a Shadow DOM; configuration loaded by the property's public key.
- First visit shows the notice summary and link, "Accept all" and "Reject all" with identical size and weight, and "Manage choices" (purpose toggles, nothing pre-ticked except strictly necessary items); a small "Privacy choices" button keeps changing or withdrawing one tap away.
- Blocks scripts tagged `type="text/plain" data-sammati-purpose="analytics"` until consented, then runs them; emits `sammati:consent` events.
- Posts each event to `/api/v1/public/consent` (public key, a first-party random ID or a hashed email or phone, purposes, notice version, language) with offline retry.
- Keyboard accessible, multilingual, at most 40 % of a phone viewport, and no non-essential cookies before consent. Docs give web snippets and REST examples for Android, iOS and React Native.

### 9.5 Consent ledger

Append-only; each record's hash covers its fields and the previous record's hash for that property, so "Verify chain" can prove nothing was altered or removed (and shows exactly where a break is). Search by masked identifier or hash, filters by purpose and event, per-principal history (what they agreed to, under which notice version), and CSV or JSON export with the chain proof.

### 9.6 Rights requests and grievances

Hosted form `/rights/:orgSlug` (or in-app entry for email or phone requests) with simulated OTP verification, a tracking reference and status page. The inbox shows RequestClocks (internal target and 90-day ceiling), creates tasks for every system and processor holding the requested data, offers response templates, builds access reports (data held, processors shared with), erases within retention rules, rejects only with a reason, keeps a timeline and escalates overdue requests.

### 9.7 Incidents and breach notifications

Log an incident with the time the company became aware; a guided assessment decides whether it is a personal data breach. Two BreachClocks start: initial intimation to affected individuals and the Board without delay, and the detailed Board report within 72 hours. Templates generate the plain-language notice to individuals (what happened, likely consequences, what is being done, what they can do, contact) and the Board report (nature, extent, timing, location, impact, measures, cause, proof of notice). Filing is simulated; every step is timestamped, then a post-incident review.

### 9.8 Documents and the wording guard

Retention policy, grievance policy, breach response plan, data processing agreement, DPIA (for Significant Data Fiduciaries) and the principal and Board notices are generated from versioned templates filled with the company's data map. If Manus's built-in LLM is available it may simplify sentences; the rewrite is rejected unless every obligation, deadline, section reference, data category, processor name and number matches the template output exactly.

### 9.9 Simulated integrations and channels

Adapters with `simulated` implementations and a "Simulated" badge: email and SMS (OTP, request updates, breach notices, 48-hour erasure notices) into the outbox; a consent manager connection that accepts consent artefacts from a registered consent manager and writes them to the ledger with channel "consent manager"; and a Data Protection Board filing that returns a reference number. No real sending, keys or external calls (the scanner only visits demo sites or verified domains).

### 9.10 Retention and erasure

Rules per category and purpose; a preview of what the next run would erase and why; 48-hour notices for Third Schedule classes; consent records and logs kept at least one year; runs logged as evidence.

### 9.11 Jobs (node-cron, with run logs in `job_runs`)

Every minute: breach clocks and their alerts. Hourly: request clocks and escalations, scheduled scans. Nightly: readiness recompute, ledger chain verification, retention previews, processor review reminders, aggregates. Jobs are idempotent and locked against overlap.

---

## 10. Authentication, security and privacy

1. **Passwords:** bcrypt (cost 12) or argon2id; at least 10 characters with a letter and a number; reject common passwords.
2. **Sessions:** random 32-byte token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie `sm_session`, 14 days with sliding renewal; only its SHA-256 hash is stored.
3. **Lockout:** 15 minutes after 5 failed attempts; all sign-ins audit-logged.
4. **Reset and invites:** random, hashed, single-use tokens (reset 30 minutes, invites 7 days), sent to the simulated outbox; with `DEMO_MODE=true` the link is also shown on screen, labelled "Demo mode: this link would be emailed."
5. **Isolation:** `requireOrg` scopes every query; public endpoints take only a property public key, are CORS-limited to the property's verified domains, rate-limited, and accept only valid event shapes; tests try cross-organisation and cross-property access and expect 404.
6. **Authorisation** matches Section 3.2; publishing notices and documents needs an approver who is not the author.
7. **Headers and limits:** strict CSP for the app and a separate safe policy for the SDK; `X-Requested-With` on app writes; short-lived signed file URLs; type-sniffed uploads; no personal data in logs or URLs.
8. **Sammati follows its own rules:** its own banner, notice, rights page and ledger for its own users.

---

## 11. API (`/api/v1`)

REST JSON with shared Zod schemas; errors as `{ error: { code, message, fields? } }`; cursor pagination (max 100); Server-Sent Events at `/api/v1/stream` for scan progress, new consent events, clocks and notifications.

Resource groups: `auth`, `orgs`, `questionnaire`, `properties` (verify, keys), `scans` (start, findings, confirm), `data-map` (categories, purposes, systems, flows), `processors` (DPA generate, sign), `notices` (draft, translate, review, approve, publish, PDF), `banners`, `consents` (search, history, verify chain, export), `requests` (verify, assign, tasks, respond, close), `incidents` (assess, notify, report, close), `retention` (rules, preview, run), `obligations` (status, evidence), `documents`, `integrations`, `team`, `notifications`, `activity`, `law-pack` (read; `admin/law-pack` to edit and publish), `admin/*`; public `public/banner/:key`, `public/consent`, `public/preferences`, `public/rights`.

---

## 12. Screens

Every screen has loading skeletons, an empty state with one clear next action, an error state with retry, and works at 360 px. Tables collapse to cards on phones.

- **Dashboard:** ReadinessRing, CountdownChip, Not met items by weight with "Fix this" actions, clocks needing attention, consent trend, properties and last scans.
- **Properties:** scan and banner status; detail tabs for Scans, Banner (live preview on a demo site), Install and Forms.
- **Scan results:** findings by kind and severity with page, confirm and ignore.
- **Data map:** DataMapCanvas with filters, a table view and an edit panel.
- **Notices:** NoticeEditor with the completeness checklist, languages side by side, diff and approval.
- **Consents:** LedgerTimeline with search, per-principal history, Verify chain and export.
- **Requests:** inbox with RequestClocks; detail with timeline, tasks, response and close.
- **Incidents:** detail with BreachClocks, assessment, notices, Board report, timeline and review.
- **Processors, retention, children, safeguards, obligations, documents:** list-detail screens for each, every obligation with its SourceRef and evidence.
- **Public pages:** notice, rights form and status, preference centre, all mobile-first, multilingual, in the company's brand colour within the token rules.
- **Settings, team, admin and design system:** as described in Sections 4 and 6.9.

### 12.1 Landing page

Sections in order: hero ("Be ready for 13 May 2027." with the 3D scene, a live countdown, "Try the demo" and "Scan a sample site"); the law in four plain lines with sources; the pinned scroll story (scan, map, notice, consent, requests, breaches); a live banner demo feeding a mini ledger; who it is for; the "not legal advice" promise and how the law pack stays current; FAQ; final call to action, with Sammati's own banner on the page. Use SplitText for the hero line once and Lenis for smooth scroll; no fake testimonials, logos or statistics.

---

## 13. Post-build UI audit (after development, before delivery)

When every feature is built, stop adding features and audit the whole interface; nothing ships until this passes. During development, run `npm run audit:ui -- --quick` on changed routes after each phase.

### 13.1 Screen inventory

Write `docs/SCREEN_INVENTORY.md`: every route, tab, dialog, sheet, drawer, menu, toast, public page (notice, rights form, preference centre) and the banner on each demo site, each with its states (loading, empty, error, populated, long content, permission-limited) and the roles that see it. Give each an ID (S-01, S-02 …) used in every finding.

### 13.2 Capture matrix

Capture every inventory item at 360 × 740, 390 × 844, 768 × 1024, 1024 × 768, 1280 × 800, 1440 × 900 and 1920 × 1080, light and dark, with seeded data (full pages via `stitched-full-page-capture`), plus `break-ui` worst cases: very long company and vendor names, Kannada, Hindi, Tamil and Telugu text, a 4,000-word notice, 1,00,000 consent records, 300 requests, zero items, counts over 99, slow 4G.

### 13.3 Automated layout checks (`scripts/ui-audit.ts`, Playwright)

The script visits every inventory item at every viewport and theme, writes JSON and Markdown results, draws red boxes on the offending elements in the screenshots, and fails on any of these:

1. **Overflow:** page `scrollWidth` wider than the viewport; any element extending past the viewport or its scroll container; flex or grid children wider than their parent (usually a missing `min-width: 0`); fixed pixel widths that do not fit at 360 px.
2. **Clipping:** text whose `scrollWidth` or `scrollHeight` exceeds its box, unless it is intentionally truncated with an ellipsis and the full text in a tooltip; line clamps only where the design specifies them.
3. **Overlap:** interactive elements, labels or icons whose boxes intersect; sticky headers, the phone bottom bar, toasts or floating buttons covering content or the focused element (WCAG 2.4.11).
4. **Spacing:** every computed margin, padding and gap is a spacing token (Section 6.4); equal siblings (cards in a grid, list items, buttons in a group, form fields) have identical gaps; page padding, header-to-content and section gaps match Section 6.4; no content touches a container edge without padding.
5. **Alignment:** page header, content and cards share left edges on the grid; items in a row share a centre line or baseline as designed; icons are optically centred in buttons; numbers are right-aligned in tables; labels and inputs line up across a form.
6. **Sizing:** buttons only at 32, 40 or 48 px high; icon-only buttons square; touch targets at least 44 × 44 px on phones and 24 × 24 px on desktop (WCAG 2.5.8) with 8 px between neighbours; inputs 40 px; loading buttons keep their width.
7. **Typography:** family, size, weight and line height come from the type scale; at most three sizes in one card; body lines 45 to 80 characters, documents 72ch; headings use `text-wrap: balance`.
8. **Colour and focus:** every computed colour is a token value; axe-core contrast passes; every focusable element shows the focus ring.
9. **Images and media:** every image, avatar, logo, poster and canvas has width and height or `aspect-ratio` set, so nothing shifts on load; rendered aspect ratio matches the file within 2 % unless `object-fit: cover` is intended; nothing is upscaled beyond 1.25 ×; raster images have `srcset` and `sizes`; below-the-fold images are lazy and the LCP image is eager with `fetchpriority="high"`; every image has meaningful `alt` text or `alt=""` if decorative; spacing between images and their text is a token and consistent; logos stay inside their fixed boxes.
10. **Flex and grid health:** `gap` instead of margins between flex and grid children; wrapped rows keep their gaps; cards in a row have equal heights; grids collapse at the documented breakpoints without a lone orphan card at wide widths; no nested scroll areas on phones except tables and the data map.
11. **Stability:** CLS under 0.05 per screen, both on load and when data arrives; skeletons match the final layout's dimensions; no interaction causes a long task over 50 ms.
12. **States:** the loading, empty, error and long-content versions of each inventory item exist and render correctly.
13. **Banner and public pages:** on every demo site and a blank page, at every viewport, the banner causes no layout shift on the host page, covers at most 40 % of a phone viewport, gives "Accept all" and "Reject all" identical size and weight, keeps "Privacy choices" from covering host content, traps focus only inside the open preferences dialog, and is unaffected by hostile host CSS (test with a stylesheet that restyles every element).

### 13.4 Component audit (by eye, against Sections 6.4 and 6.5)

- **Buttons:** one primary per view; variants follow importance; labels are sentence-case verbs; icons 16 px with an 8 px gap; destructive actions styled as such and confirmed; consistent placement (page actions top right in PageHeader, dialog primary bottom right with Cancel to its left, the main phone action sticky at the bottom above the safe area); disabled buttons explain why.
- **Forms:** labels above fields, helper text below, errors replace helper text with an icon and a fix; 16 px between fields and 32 px between groups; field widths match the expected input.
- **Cards, tables, dialogs:** card padding 16 or 20 with consistent header, body and footer spacing; table rows 44 px, cell padding 12 × 16, sticky headers, truncation with tooltips; dialogs 480, 640 or 800 px wide with 24 px padding and a scrolling body, never a scrolling footer.
- **Navigation, toasts and empty states:** clear active states, one toast position, and every empty state with an illustration, one sentence and one action.

### 13.5 Expert review and scores

Run the audit skills in Section 2.2 on every screen. Then score each screen out of 10 with `workflow-score-to-target` on ten lines: layout and spacing, alignment, hierarchy, typography, colour, components and states, responsiveness, accessibility, motion, and copy. The target is at least 9 on every line for every screen.

### 13.6 Manual passes

Keyboard only through every Section 5 flow; a screen reader on sign-in, the banner, the rights form and a request detail; 200 % zoom and 320 px reflow (WCAG 1.4.10); the text-spacing override (WCAG 1.4.12); and the banner and rights form on a low-end Android profile (4 × CPU slowdown, slow 4G).

### 13.7 Report and fix loop

Log every finding in `docs/UI_AUDIT_REPORT.md`: ID, screen ID, viewport, theme, issue, the rule it breaks (a section of this prompt or a WCAG criterion), severity (Critical: blocks a task or breaks the layout; High: an obvious visual defect or accessibility failure; Medium: inconsistent with the design system; Low: polish), annotated screenshot, fix and status. Fix every Critical, High and Medium finding and fix or justify each Low one. Re-run the automated checks and re-capture after fixes, and repeat with `iterate-until-verified` until a full run shows zero failures. Then lock the visual regression baselines. Put before-and-after pairs for the 15 biggest fixes in the report, and a plain-language summary at the top written with `audit-verify-explain-grade-5`.

---

## 14. Feature execution audit (frontend, backend and database)

After the UI audit, prove that every feature really works end to end.

1. **Feature matrix:** `docs/FEATURE_MATRIX.md` lists every feature, screen control and Section 5 flow with its API endpoints, the tables it reads and writes, the roles allowed, and the automated test that proves it. No row may have an empty cell.
2. **Click-every-control crawler (`scripts/click-audit.ts`):** signed in as each role in a freshly seeded sandbox organisation, it visits every route, opens every tab, menu and dialog, and uses every enabled button, link, toggle, select option and row action (confirming destructive ones inside the sandbox). It fails when a control causes no request, no navigation and no visible change (a dead control); on any unexpected 4xx or 5xx response, console error or unhandled rejection; on a spinner lasting over 10 seconds; when a form accepts invalid data or rejects valid data; and when a disabled control gives no reason.
3. **Persistence:** after every create, update and delete, reload the page and see the change, read it back through the API, then restart the server and see it again. This proves the data lives in the Manus database, not in memory or `localStorage`. After a restart the ledger chain must still verify and generated PDFs must still open; try editing a consent record directly and confirm the chain check catches it.
4. **No fake data:** search the client for hard-coded arrays of business data, `Math.random` in components and placeholder text, and remove them. Change seed values and confirm every dashboard and analytics number changes with them.
5. **Roles and isolation:** generated tests call every endpoint as every role and from another organisation, and expect exactly the 200, 403 or 404 that Section 3.2 implies.
6. **Flow runs:** Playwright runs every Section 5 flow on desktop and phone viewports, including scanning each demo site, consenting and withdrawing through the banner on a demo site (with tagged scripts loading only after consent), a rights request from the public form to closure, and the breach flow with both clocks; it triggers every scheduled job by hand and checks its effect in the database.
7. **Report:** `docs/FEATURE_AUDIT_REPORT.md` shows every matrix row passing; fix failures and re-run until clean.

---

## 15. Production readiness

- **Tests:** Vitest for field classification, tracker matching, readiness checks, notice completeness, ledger hashing and tamper detection, request and breach clocks, retention rules, the wording guard and RBAC; Supertest for auth, isolation, public endpoints (CORS, key scoping, rate limits) and scanner SSRF protection; Playwright for the SDK on every demo site, Sections 13 and 14 and visual regression. Results in `docs/TEST_REPORT.md`.
- **Performance budgets:** app JS under 230 KB gzip; SDK under 15 KB with the banner shown within 100 ms of load; 3D under 200 KB and lazy; landing LCP under 2.5 s, INP under 200 ms, CLS under 0.1 on a mid-range phone; consent endpoint p95 under 150 ms at 200 events per second; fast ledger search at 1,00,000 records; Lighthouse 90+ on the landing page and 95+ Accessibility in the app and public pages.
- **Reliability and code:** error boundary; request IDs; transactions; idempotent jobs; validated environment variables (`SESSION_SECRET`, `HASH_SALT`, `ENCRYPTION_KEY`, `APP_URL`, `DEMO_MODE`, `AI_PROVIDER`); database, storage and secrets from Manus; ESLint, Prettier and `lint:design` clean; zero TypeScript errors; scripts `audit:ui` and `audit:click`.
- **Deploy** on Manus hosting with migrations and seed on first deploy; the live URL works from a fresh browser, and the SDK snippet works on the demo sites from the live origin.

---

## 16. Build phases

1. Skills and plan. 2. Design system (tokens, fonts in every script, grid, components, motion, 3D and fallbacks, style guide, `lint:design`). 3. Data, hashing and encryption, law pack and seed (with the demo sites). 4. Auth, roles, isolation. 5. Properties, verification and the scanner. 6. Data map and readiness. 7. Notices, translations, approvals and PDFs. 8. Banner SDK, public consent API, preference centre and ledger. 9. Rights requests and grievances. 10. Processors and documents. 11. Incidents and breach clocks. 12. Retention, children and safeguards. 13. Landing page with Sammati's own banner. 14. Tests, performance, hardening. 15. Post-build UI audit (Section 13) until clean. 16. Feature execution audit (Section 14) until clean. 17. Checklist and deliverables.

---

## 17. Do not

Use Supabase or any external database, or ask the user to connect one. Add payments, billing or subscriptions. Require any API key. Present anything as legal advice or a guarantee of compliance, hide a source reference, or let an LLM change an obligation, deadline or reference. Pre-tick consent boxes, make "Reject all" harder than "Accept all", set non-essential cookies before consent, or let any path update or delete consent records. Scan unverified domains, submit forms while scanning, or reach private network addresses. Store principal identifiers in clear or log personal data. File anything with a real authority. Use values outside the tokens, put 3D outside the allowed places, run app motion over 0.6 s, or ignore reduced motion. Skip or shorten the Section 13 and 14 audits. Ship placeholders, dead buttons, hard-coded demo data in components, "coming soon" or lorem ipsum. Invent testimonials, logos or statistics. Use emoji icons, padlock clichés, purple gradients, glassmorphism or decorative 01/02/03 markers.

---

## 18. Final acceptance checklist

Verify on the deployed app, tick in `docs/ACCEPTANCE.md`, and fix any failure before reporting completion.

- [ ] All seven demo accounts sign in; wrong passwords fail clearly; a sixth wrong attempt locks the account for 15 minutes.
- [ ] A new company completes onboarding, scans a demo site and sees a readiness score with sources.
- [ ] Scans of the three demo sites find the planted forms, fields, trackers firing before consent, pre-ticked boxes and missing notice links.
- [ ] A notice cannot be approved while a required element is missing; it publishes in English and two Indian languages with a PDF.
- [ ] The banner on a demo site records accept, reject, partial and withdraw events; tagged scripts run only after consent; withdrawal is as easy as giving.
- [ ] The ledger chain verifies, and a record altered directly in the database is detected at the right place.
- [ ] A rights request runs from the public form through OTP, tasks and response to closure, with clocks against the internal target and the 90-day ceiling.
- [ ] The active breach shows both clocks, generates the individual notice and the Board report, and closes with a review.
- [ ] Retention previews respect the one-year minimum and send 48-hour notices for Third Schedule classes; isolation, CORS and SSRF tests pass.
- [ ] `docs/UI_AUDIT_REPORT.md`: the automated layout checks pass at all seven viewports in both themes and for the banner on every demo site, every screen scores at least 9 on every line, and no Critical, High or Medium finding is open.
- [ ] `docs/FEATURE_AUDIT_REPORT.md`: every feature matrix row passes, the crawler finds no dead controls or errors, and data survives a server restart.
- [ ] `lint:design`, the style guide and visual regression pass; motion respects reduced motion; 3D appears only in the three allowed places with the poster fallback working; performance and Lighthouse targets are met; all tests pass; axe shows zero serious or critical violations.
- [ ] The repository contains no Supabase, payment or third-party database code or dependency.

---

## 19. Deliverables

Report back with: (1) the live URL, demo accounts, demo site URLs and the SDK snippet; (2) screenshots of the landing hero, dashboard, scan results, data map, a Kannada notice, the banner on a phone, the verified ledger, a request clock, the breach clocks and the design system page; (3) recordings of a scan to a published notice and of a banner consent reaching the ledger; (4) `README.md` (setup, environment, scripts, architecture, Section 3.1 definitions, ledger hashing, SDK installation, law pack versioning, and how real email, SMS, consent managers and Board filing would plug in); (5) `DESIGN.md`, `docs/UI_AUDIT_REPORT.md`, `docs/FEATURE_AUDIT_REPORT.md`, `docs/FEATURE_MATRIX.md` and every other `docs/` file named above; (6) anything not completed, why, and the exact next step, or a statement that nothing is outstanding.
