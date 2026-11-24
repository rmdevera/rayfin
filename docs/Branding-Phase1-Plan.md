# Rayfin Branding Phase 1 Plan

## Objective

Apply the Ara Poutama Aotearoa web brand foundations to the existing Rayfin P&C Workplan screens without changing application behavior or the current navigation and layout model.

## In scope

- CSS custom properties for the brand colour palette and semantic UI roles.
- Typography tokens using the toolkit fallback policy, while retaining DM Mono for compact data and identifier roles.
- Spacing tokens for repeated existing gaps, padding, and gutters where substitution is low risk.
- Elevation tokens for existing authentication and modal surfaces.
- Border-radius tokens for existing controls, panels, badges, and avatars.
- Low-risk selector updates in `dist/styles.css` only.
- Preservation of existing focus, responsive, table-scroll, form, loading, error, and status-state behavior.

## Out of scope

- Navigation redesign or replacement of the sidebar/topbar shell.
- Layout restructuring, markup changes, new components, or component replacement.
- Logos, crest assets, toolkit JavaScript, or a direct import of `brand.css`.
- Charts, reporting, backend behavior, authentication behavior, or application TypeScript changes.

## Token mapping

| Rayfin role | Phase 1 token | Toolkit source or rationale |
| --- | --- | --- |
| Structural dark surface | `--brand-navy` | Tuituia Navy, `--navy` |
| Primary action and links | `--brand-blue` | Nui-a-Rangi Blue, `--nui-a-rangi` |
| Secondary accent | `--brand-teal` | Tātou Teal, `--tatou-teal` |
| Body text | `--brand-ink` | Pōaha Black, `--poaha` |
| Accent and focus | `--brand-orange` | Kākā Orange, `--kaka`; never used as small text |
| Page surface | `--brand-white` | White app surface |
| Soft surface | `--brand-mist` | Toolkit `--mist` |
| Rules | `--brand-rule` | Toolkit `--rule` |
| Muted text | `--brand-muted` | Toolkit `--muted` |
| Text on navy | `--brand-on-navy` | Toolkit `--on-navy` |
| Body typography | `--brand-body` | Toolkit `--body` fallback policy |
| Heading typography | `--brand-heading` | Toolkit `--heading` fallback policy |
| Spacing | `--space-*` | Rayfin aliases based on the toolkit gutter and existing dense rhythm |
| Elevation | `--shadow-*` | Named aliases for existing surface shadows |
| Radius | `--radius-*` | Toolkit control/panel radius guidance, with existing geometry preserved |

Rayfin status and value colours remain distinct tokens. They are not remapped to generic brand meaning because the toolkit guidance reserves secondary colours for defined values and warns against using colour as the only status signal.

## Risk controls

- Do not import the toolkit stylesheet globally: its selectors such as `.brand`, `.panel`, and button rules overlap the current application.
- Keep `src/frontend.ts`, `src/dashboard.ts`, and `dist/index.html` unchanged.
- Preserve the existing breakpoints, fixed sidebar behavior, table scroll container, and form dimensions.
- Use contrast-safe toolkit shades for text and focus states; do not use Kākā Orange as text.
- Replace literals only where an existing selector has a clear semantic token mapping. Leave chart and status meaning unchanged.
- Keep typography changes tokenized and conservative so the existing operational density remains usable.

## Accessibility and responsive checks

- Preserve existing semantic controls, labels, live regions, validation states, and keyboard flows.
- Add a shared visible `:focus-visible` treatment without removing native focus indication.
- Keep the 320px minimum width and current 920px/640px responsive behavior.
- Preserve horizontal scrolling only inside the existing table container.
- Respect reduced motion for existing transitions and animations.

## Validation

Run from the Rayfin repository:

```bash
npm test
npm run build:frontend
npx tsc --noEmit --pretty false
git diff --check
```

Review the resulting diff to confirm that only this plan and the CSS token/style layer changed for Phase 1.
