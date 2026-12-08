# Sammati design system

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



## Measured contrast (3 December 2026)

[
  {
    "theme": "light",
    "ratiosOnSurface": {
      "ink": 17.76,
      "ink-2": 6.83,
      "primary": 11.67,
      "seal": 5.75,
      "met": 5.05,
      "partly": 6.02,
      "risk": 6.57,
      "info": 6.89,
      "line": 1.37,
      "on-primary": 11.67
    }
  },
  {
    "theme": "dark",
    "ratiosOnSurface": {
      "ink": 14.77,
      "ink-2": 7.66,
      "primary": 8.6,
      "seal": 8.11,
      "met": 8.81,
      "partly": 8.29,
      "risk": 7.33,
      "info": 8.32,
      "line": 1.33,
      "on-primary": 8.44
    }
  }
]

Hairlines are decorative; they are not sufficient alone for meaningful controls. Focus indicators use primary.
