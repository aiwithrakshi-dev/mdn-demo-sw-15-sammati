# Sammati implementation plan

Software: a privacy operations workspace for Indian SMBs and startups.

## Direction
Use the supplied Seal and ledger design without reinterpretation: quiet paper, pine-green actions, brass only for seals/countdown; IBM Plex Sans interface, Plex Serif documents and Plex Mono references. The layout is an operational registry with an anchored sidebar, spacious dashboard and precise ledger rows. Status words accompany icons. Motion explains arrival and verification, never distracts from clocks. Brand voice is calm, specific and honest: “Your privacy work, in order.” and “A clear next step for every obligation.”

## Architecture
React/TypeScript/Vite client, React Router, TanStack Query, reusable UI primitives and Recharts. Express REST `/api/v1`, custom email/password sessions, tenant checks and Drizzle on the Manus-managed MySQL database. `client/` owns UI, `server/` owns API/domain/scanner, `shared/` owns law references and constants, `sdk/` owns the public consent banner. Database seed is separate from boot and preserves later edits.

## Phases
1. Review requested design resources and write design tokens.
2. Build app shell, shared components and dashboard visual foundation.
3. Add managed database schema, deterministic fictional seed and law summaries.
4. Add custom authentication, seven accounts and server-side roles.
5. Build properties and restricted demo scanner.
6. Build data map, weighted readiness and sourced obligations.
7. Build notice generation and publication workflow.
8. Build public banner, hashed ledger and preference withdrawal.
9. Build public rights intake and in-app request handling.
10. Build processor and document operations.
11. Build incident handling and breach clocks.
12. Build retention, safeguards and settings.
13. Build public landing and hosted demo sites.
14. Run types, build, domain/API and UI checks; document actual evidence.
15. UI audit and fixes.
16. Feature audit and read-only implementation review.
17. Save a checkpoint and deliver with explicit remaining gaps.

The complete production acceptance scope is retained in docs/REQUIREMENTS.md. Do not claim completion of an unexecuted audit, legal review, performance benchmark or unsupported feature.
