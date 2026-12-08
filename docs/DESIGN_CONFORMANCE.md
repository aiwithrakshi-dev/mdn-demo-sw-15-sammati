# Design conformance

The implemented interface uses the Section 6 paper, ink, pine and semantic palettes from client/src/styles/tokens.css. Light/dark contrast measurements are stored in CONTRAST.json. Text token pairs on the surface exceed 4.5:1; the required hairline token is only 1.37:1 light / 1.33:1 dark and is not sufficient as a sole meaningful input boundary. Focus uses the pine token.

Reusable product components are in client/src/components/ui/product.tsx. Resource and public screens retain their own scoped layouts and duplicated controls; complete ui-only consolidation remains open. GSAP Reveal and the hero SplitText respect reduced motion; the landing alone uses Lenis. SDK uses Shadow DOM and no React dependencies.

Repairs during integration: removed double page inset, switched hero and page title to specified weight 700, added script-specific Noto families, fixed mobile header wrapping, made privacy-choice widget touch sized, added readable long-name wrapping and a poster-first, opt-in lazy R3F scene in permitted hero/auth surfaces. The scene is demand-rendered with 30 instanced blocks, one seal torus and contact shadow. It is static rather than the specified scrub/drift choreography; its bundle and 60 fps budget remain to be measured. No 3D is added to operating screens.

Not a clean full conformance certificate: exact Tailwind replacement/lint enforcement, all motion primitives, all component states, full signature motion and poster responsive variants are outstanding. No phase-by-phase executed audit evidence is invented. See UI_AUDIT_REPORT.md and ACCEPTANCE.md for the actual verification status.

## Final checks

TypeScript, build and narrow token-syntax lint pass. SDK is 9,020 source bytes / 3,173 gzip bytes; load timing is unmeasured. Lazy SealScene is 252.49 KB gzip and exceeds the 200 KB budget. The route matrix measures only overflow/content escape, page errors and axe; full computed-token checks, all states/manual/audit categories and performance remain open. The exact poster WebP generation has no confirmed completion artifact; the visible Seal fallback is not a claim of an accepted responsive WebP poster.
