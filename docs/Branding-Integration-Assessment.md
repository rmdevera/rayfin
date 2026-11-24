# Rayfin Branding Integration Assessment

## Scope

This assessment compares the Ara Poutama Aotearoa branding toolkit with the current Rayfin P&C Workplan application. It reviews:

- `branding_toolkit/web/brand.css`
- `branding_toolkit/web/ui.js`
- `branding_toolkit/guide/brand.md`
- `branding_toolkit/guide/web.md`
- Rayfin's current `dist/index.html`, `dist/styles.css`, and frontend/dashboard implementation

No application code is changed by this assessment.

## Executive Summary

Rayfin currently has a complete, coherent product UI with its own visual language: Space Grotesk, DM Mono, ink/paper/coral colours, a dark sidebar, compact panels, dense tables, and dashboard-oriented metrics. The branding toolkit defines a different system: Tuituia Navy, Nui-a-Rangi Blue, Tātou Teal, Kākā Orange, Bitter/Stag headings, DIN Pro/Aptos body text, a white header, branded navy bands, Tātou crest, standard buttons, and reusable accessibility-aware helpers.

The toolkit should not be adopted by importing `brand.css` directly into Rayfin. Both systems define global selectors, tokens, `.brand`, and overlapping component concepts. A direct import would create cascade conflicts, alter the existing dashboard substantially, and produce a hybrid visual language. The recommended approach is a deliberate migration using toolkit tokens and selected component patterns, with a visual sign-off checkpoint before changing the overall shell.

The safest first step is to adopt the brand tokens, typography fallback policy, focus treatment, and semantic colour rules in a Rayfin-specific stylesheet. The highest-risk work is replacing the dark sidebar and dashboard shell with the toolkit's white header, report band, context bar, and footer.

## Capability Assessments

### Colours

**What the toolkit does**

- Defines a central palette through CSS custom properties: `--navy`, `--nui-a-rangi`, `--tatou-teal`, `--poaha`, `--kaka`, and value colours such as `--ngahere` and `--kura`.
- Separates interface colours from value/meaning colours.
- Provides derived tints and contrast-safe text shades such as `--mist`, `--teal-text`, `--orange-text`, and `--on-navy`.
- Explicitly prohibits using Kākā Orange as text and discourages using value colours as generic UI colours.

**Rayfin equivalent**

Yes, but it is a separate palette. Rayfin defines `--ink`, `--muted`, `--line`, `--paper`, `--panel`, `--coral`, `--green`, `--amber`, `--blue`, and `--purple`. These tokens are used consistently across the sidebar, cards, buttons, forms, charts, and status indicators.

**Risk of adopting**

**High.** A global palette replacement would change the product identity, contrast relationships, status meaning, charts, diagnostics, and existing screenshots. Some current colours are also embedded as literals in the stylesheet, so token replacement alone would be incomplete. The toolkit's warning that secondary colours belong to values conflicts with Rayfin's current use of green, amber, blue, purple, and coral for UI status and decoration.

**Recommended implementation approach**

Create a Rayfin brand-mapping layer rather than importing the toolkit globally. Map the toolkit's approved colours to Rayfin semantic roles, then migrate selectors incrementally. Use navy/blue/teal for structural UI and reserve green, red, and orange for defined values or status meanings. Validate text contrast for every replacement, especially on the dark sidebar, charts, diagnostics, and status badges.

### Typography

**What the toolkit does**

- Uses `--heading: 'Stag', 'Bitter', 'Amasis MT Pro', Georgia, serif` for headings and `--body: 'DIN Pro', Aptos, Arial, sans-serif` for body text.
- Loads Bitter from Google Fonts as the expected fallback when licensed fonts are unavailable.
- Requires heading hierarchy and recommends body text of at least `0.95rem` in apps.

**Rayfin equivalent**

Yes. Rayfin uses Space Grotesk for general UI and DM Mono for labels, metrics, and identifiers. Headings are bold geometric sans-serif rather than italic serif. The current typography is intentionally compact and dashboard-oriented.

**Risk of adopting**

**Medium to high.** Changing to Bitter/DIN Pro or a serif heading face will alter line wrapping, card heights, table density, form layout, and mobile breakpoints. The toolkit's global `h1`, `h2`, and `h3` rules would affect every existing detail, create, and authentication view.

**Recommended implementation approach**

Obtain the approved font/licensing decision first. Introduce toolkit typography as an opt-in Rayfin theme or on a branded shell prototype. Test the initiative detail and form at desktop and 390px widths before migrating all headings. Preserve DM Mono only where it serves a clear data role, such as identifiers and compact table metadata.

### Spacing

**What the toolkit does**

- Uses `--gutter: clamp(1.25rem, 6vw, 6.5rem)` as a shared horizontal rhythm.
- Uses generous report-body spacing, section gaps, context-bar spacing, and large panel padding.
- Uses a small standard radius system: `0.25rem` controls and `0.5rem` panels.

**Rayfin equivalent**

Partially. Rayfin has consistent spacing values, but they are mostly component-specific: `5.5%` content gutters, 13px dashboard gaps, 17px to 29px panel padding, and compact 9px to 18px control gaps. It uses 3px to 4px radii for most controls and no shared spacing token system.

**Risk of adopting**

**Medium.** The toolkit's more editorial spacing would reduce the amount of information visible in Rayfin's operational dashboard. A direct gutter or panel-padding replacement could cause horizontal overflow or make initiative forms significantly longer.

**Recommended implementation approach**

Adopt a small set of spacing tokens and use them for new branded surfaces first. Keep Rayfin's dense table and form density where repeated operational scanning requires it. Use the toolkit gutter for future report-style pages, but retain responsive constraints and test the dashboard at 320px, 390px, tablet, and wide desktop widths.

### Buttons

**What the toolkit does**

- Standardizes `.button` with `.button--brand`, `.button--outline`, `.button--ghost`, `.button--compact`, `.button-row`, and `.link-button`.
- Defines one primary action per view, outline actions for secondary choices, and ghost buttons only on navy bands.
- Uses `aria-current`, `aria-pressed`, or `aria-selected` for selected actions.

**Rayfin equivalent**

Yes, but with different classes and semantics. Rayfin has `.primary-button`, `.secondary-button`, `.text-button`, `.filter-button`, `.select-button`, `.help-button`, `.icon-button`, and `.more-button`. It has a primary/secondary distinction and disabled saving states, but no shared button base or explicit selected-state contract across all controls.

**Risk of adopting**

**Medium.** Class replacement is manageable, but importing toolkit button styles globally could change button dimensions and break the dense status and form action layouts. The current UI also uses decorative text glyphs where the toolkit guidance expects familiar icon affordances and accessible labels.

**Recommended implementation approach**

Create a Rayfin adapter that maps existing action classes to the toolkit's semantic roles. Migrate primary create/save actions first, then secondary/cancel/retry actions, and finally filters. Preserve current function behaviour and loading states. Add explicit pressed/current semantics to filters and navigation as part of the migration.

### Cards and Panels

**What the toolkit does**

- Provides `.panel` for white framed content on navy or mist backgrounds.
- Provides `.callout` and `.note` for semantic supporting information.
- Uses restrained radii and avoids nested decorative cards.

**Rayfin equivalent**

Yes. Rayfin has metric cards, dashboard panels, workplan panels, detail sections, validation summaries, operation feedback, and form sections. It uses white/panel surfaces with thin borders and a dark featured metric card.

**Risk of adopting**

**Medium.** The concepts align, but the toolkit's `.panel` selector is global and could collide with Rayfin's existing `.panel`. Replacing the dark featured card with a white branded panel may reduce hierarchy unless a clear navy treatment is designed.

**Recommended implementation approach**

Adopt the toolkit's semantic distinction rather than its selectors: use panels for framed tools and callouts/notes for feedback. Rename or namespace styles before any toolkit import. Keep metric cards as a Rayfin-specific dashboard pattern, using approved brand tokens and avoiding cards inside cards.

### Forms

**What the toolkit does**

The toolkit guidance focuses on semantic controls, visible focus, clear loading/error/empty states, and accessible keyboard operation. It does not provide a complete form component library in the reviewed files, so the app remains responsible for field layout, validation, and error mapping.

**Rayfin equivalent**

Yes. Rayfin has full Initiative create/edit forms, grouped fieldsets, labels, required indicators, date inputs, textareas, field-level errors, validation summaries, disabled submit states, and status-change forms.

**Risk of adopting**

**Low to medium.** The main risk is global focus and control styling changing existing form dimensions or error visibility. There is also a functional risk if a visual migration accidentally changes the disabled status behaviour used to prevent status edits through `updateInitiative`.

**Recommended implementation approach**

Keep Rayfin's form structure and server contracts. Apply the toolkit's colour tokens, focus ring, minimum text sizing, and button semantics incrementally. Preserve field-level and summary errors, `aria-describedby`, `aria-invalid`, `aria-live`, and the edit-mode rule that status changes use the separate status Function.

### Tables

**What the toolkit does**

The toolkit guide allows tables inside their own horizontal scroll box at narrow widths and emphasizes readable report layouts, labels, and accessible states. The reviewed core CSS does not define a full table component.

**Rayfin equivalent**

Yes. Rayfin has a scrollable Initiative table and StatusHistory table with semantic `table`, `thead`, `tbody`, `th`, and `td` elements. The list supports search, status filters, loading, empty, retry, and row-to-detail navigation.

**Risk of adopting**

**Low to medium.** Visual changes are straightforward, but replacing the dense table style with a more spacious report table could reduce scan efficiency. The current table is also limited to the first 100 loaded records, which branding adoption will not solve.

**Recommended implementation approach**

Retain Rayfin table structure and data behaviour. Migrate colours, header typography, rules, and focus/hover treatment only after confirming the operational density with users. Preserve `.table-scroll` and ensure focusable initiative links remain keyboard-visible. Treat pagination or an explicit record-limit message as a separate product concern.

### Status Badges

**What the toolkit does**

The brand guidance does not define a generic status-badge component. It explicitly says value colours should not become generic interface colours and that colour must not be the only status signal.

**Rayfin equivalent**

Yes. Rayfin uses `.status`, `.status-track`, `.status-risk`, and `.status-neutral` for Initiative statuses, with text labels such as Active, Completed, On-hold, Backlog, and Cancelled. Status history also displays text values.

**Risk of adopting**

**High if colour semantics are changed casually.** Rayfin currently groups Active and Completed as track-like, On-hold as risk, and other states as neutral. The toolkit's colour rules do not provide a direct mapping for these business statuses, and using value tohu colours as generic badges would violate the documented guidance.

**Recommended implementation approach**

Keep text as the authoritative status indicator and add non-colour cues such as icons, shape, or explicit labels where useful. Define a product-approved status-to-brand mapping before changing colours. Use accessible contrast-safe derived tokens, not raw Kākā Orange, Marino Light Blue, or value colours as small text.

### Navigation

**What the toolkit does**

- Provides a white `.site-header` with Tātou crest, app name, unit name, and right-aligned primary navigation.
- Provides active navigation underlines, `aria-current`, a menu button, and `bindMenu()` for small-screen navigation below 720px.
- Provides `.report-band` and `.context-bar` to separate page title from controls.

**Rayfin equivalent**

Yes, structurally but not visually. Rayfin has a dark fixed sidebar, workspace switcher, navigation items, active state, mobile slide-in menu, topbar breadcrumbs, and action icons. It does not use a crest, report band, sticky context bar, or the toolkit helper structure.

**Risk of adopting**

**High.** This is the largest structural change. Replacing the sidebar with a white header changes navigation hierarchy, available vertical space, route affordances, mobile interaction, and user expectations. Importing the toolkit's `.brand` and navigation selectors would also conflict directly with Rayfin's existing `.brand` class.

**Recommended implementation approach**

Do not replace the sidebar in the first integration. First adopt approved logo, colour, focus, and active-state semantics within the existing shell. Prototype a toolkit-aligned header/report-band layout separately and validate it with users before deciding whether Rayfin should become a report-style application. If adopted, use toolkit helpers or matching markup and implement route changes, focus management, menu close behaviour, and scroll-to-top as one coordinated shell change.

### Logos

**What the toolkit does**

- Requires the Tātou crest in the header and footer with the app name beside it.
- Prohibits creating app logos or altering the full Corrections logo.
- Provides crest assets and guidance for dark and light backgrounds.

**Rayfin equivalent**

Partially. Rayfin has a text brand labelled “PNC workplan” and a generated coral `P` mark, but it does not use the approved Tātou crest. The current brand mark is therefore an application-created logo rather than the toolkit-approved mark.

**Risk of adopting**

**Medium.** Replacing the mark is technically simple, but the asset source, alt treatment, sizing, and approval of the app name/unit lockup should be confirmed. The crest should not be placed in a way that implies it is a separate product logo.

**Recommended implementation approach**

Use the approved Tātou crest asset with an empty alt attribute when decorative and keep “PNC workplan” as adjacent text. Add the crest to the existing sidebar brand first, then consider footer placement. Do not invent, recolour, rotate, or split the Corrections logo. Confirm asset licensing and packaging before implementation.

### Accessibility

**What the toolkit does**

- Sets WCAG 2.1 AA contrast targets: 4.5:1 body text and 3:1 large text.
- Provides a visible orange `:focus-visible` ring and screen-reader-only utility.
- Requires keyboard operation, labelled `main`, heading order, accessible menus, reduced-motion handling, and non-colour indicators.
- Requires text on patterns/gradients to have a clear contrast layer.
- Provides accessible markup helpers for charts, tabs, loading, errors, and whole-page states.

**Rayfin equivalent**

Partially. Rayfin uses labelled sections, `aria-live`, `aria-invalid`, `aria-describedby`, semantic forms and tables, retry states, and a mobile menu. However, the current CSS uses `outline: 0` on inputs, does not show a common `:focus-visible` ring, has text glyph icons without consistent accessible naming, retains a token-value diagnostics textarea, and has no reduced-motion media rule in the reviewed stylesheet. The chart's static `aria-label` also remains inconsistent with its now-live status-mix content.

**Risk of adopting**

**Low if treated as a hardening exercise; high if only colours are swapped.** Accessibility improvements are beneficial, but global focus and typography changes can expose layout issues. The current live chart label mismatch is a concrete usability/accessibility defect independent of branding.

**Recommended implementation approach**

Make accessibility the first implementation slice: add a common visible focus treatment, verify all text contrast, correct chart labelling, ensure icon-only controls have accurate labels, add reduced-motion handling, and test keyboard flows for navigation, filters, forms, status changes, and detail links. Do not expose tokens in production; the current diagnostics are intentionally retained for bootstrap work but should remain clearly temporary and access-controlled.

### Responsive Behaviour

**What the toolkit does**

- Uses fluid gutters and max-width content.
- Collapses navigation below 720px.
- Stacks report columns below 900px and chart bars below 560px.
- Requires no sideways scrolling at 390px except a data table within its own scroll container.
- Supports reduced motion.

**Rayfin equivalent**

Yes. Rayfin has breakpoints at 920px and 640px, collapses the sidebar into a fixed slide-in menu, stacks dashboard panels and forms, makes the search field full width, and wraps action areas. Tables intentionally scroll horizontally inside `.table-scroll`.

**Risk of adopting**

**Low to medium** for incremental token/component changes; **high** for shell replacement. The breakpoints differ, and toolkit spacing/font changes could introduce overflow in the detail header, status actions, diagnostics panel, and create form.

**Recommended implementation approach**

Keep Rayfin's responsive layout initially and validate it against the toolkit's 390px requirement. Add a shared `prefers-reduced-motion` rule and test all states, not only the default list. If the shell is later replaced, adopt the toolkit's 720px navigation threshold only with a full mobile interaction test.

## Cross-Cutting Risks

1. **Global CSS collisions:** `brand.css` defines global `body`, `h1`-`h3`, `.brand`, `.panel`, `.button`, and navigation selectors that overlap Rayfin names or assumptions.
2. **Visual-system conflict:** Rayfin's coral/ink dashboard and the toolkit's navy/teal report system are both coherent; blending them without a design decision will look accidental.
3. **Typography and layout drift:** Font metrics and toolkit spacing will change wrapping, table density, form height, and responsive breakpoints.
4. **Status meaning drift:** Generic brand colours must not silently redefine Initiative business statuses.
5. **Asset and licensing dependency:** Crest assets, Stag/DIN Pro licensing, and Google Fonts loading need an approved deployment policy.
6. **Security and diagnostics:** The current token diagnostics are intentionally retained for bootstrap troubleshooting and should not be treated as production-ready branding content.
7. **Generated asset workflow:** Rayfin serves `dist/index.html` and `dist/styles.css`; any future integration must update source/build inputs and generated assets consistently.

## Recommended Implementation Order

### 1. Accessibility and content correctness

- Add visible keyboard focus treatment.
- Correct live chart accessible names and remove stale chart copy.
- Verify button, menu, filter, form, table, and status-control semantics.
- Add reduced-motion support.
- Preserve diagnostics temporarily, but keep the removal decision explicit and tracked.

### 2. Brand governance and asset decision

- Confirm the approved Tātou crest asset and app lockup.
- Confirm font licensing and whether Bitter/Aptos fallbacks are acceptable for Rayfin.
- Agree the semantic mapping for Initiative statuses and dashboard values.
- Confirm whether the Rayfin dashboard should remain a product dashboard or move toward the toolkit report shell.

### 3. Token and typography pilot

- Add a Rayfin-scoped token layer based on the toolkit palette.
- Pilot typography, focus, links, and one non-critical panel on a development branch or representative screen.
- Run contrast and 390px layout checks before broader migration.

### 4. Logos and low-risk component alignment

- Replace the generated `P` mark with the approved Tātou crest and adjacent app text.
- Align primary, secondary, retry, and filter actions to the toolkit button roles.
- Align form controls, callouts, feedback states, and table rules without changing backend behaviour.

### 5. Status and dashboard visual alignment

- Apply the approved semantic status mapping to badges, metrics, chart lines, and legends.
- Add non-colour cues and accessible labels.
- Preserve the live Initiative-derived metrics and status-history behaviour.

### 6. Shell decision and responsive validation

- Prototype the toolkit header, report band, context bar, and footer separately.
- Compare it with the existing sidebar/topbar shell using representative dashboard, detail, and form screens.
- Adopt the new shell only after stakeholder and accessibility review; otherwise retain the sidebar and apply the approved tokens within it.

### 7. UAT and release review

- Re-run the existing Initiative and status UAT pack.
- Add branding checks for contrast, logo placement, typography, focus, keyboard navigation, 390px layout, reduced motion, and chart/table readability.
- Review diagnostics handling separately because bootstrap work is still parked.

## Recommendation

Proceed with a **scoped branding integration**, not a direct toolkit import. Start with accessibility, governance, approved logo assets, tokens, and low-risk component alignment. Keep Rayfin's current sidebar and dense operational layouts until a branded-shell prototype proves that the report-style navigation improves the user workflow. This preserves current Initiative and status functionality while creating a controlled path toward Ara Poutama Aotearoa alignment.
