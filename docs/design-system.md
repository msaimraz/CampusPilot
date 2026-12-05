# CampusPilot Design System

> **Visual Identity:** Intelligent Academic Command Center  
> **Default Theme:** Dark (`#090E1A`) with optional Light Theme (`[data-bs-theme="light"]`)  
> **Showcase (Dev Only):** `design-system.html`

---

## 1. Design Tokens (`assets/css/tokens.css`)

### Color Palette

| Role | Token | Dark Value (Default) | Light Value (Optional) |
|---|---|---|---|
| Main Background | `--cp-bg-canvas` | `#090E1A` | `#F8FAFC` |
| Primary Surface | `--cp-bg-surface` | `#111827` | `#FFFFFF` |
| Secondary Surface | `--cp-bg-surface-secondary` | `#1E293B` | `#F1F5F9` |
| Primary Accent | `--cp-primary` | `#6366F1` | `#4F46E5` |
| Information Accent | `--cp-info` | `#38BDF8` | `#0284C7` |
| Success | `--cp-success` | `#10B981` | `#059669` |
| Warning | `--cp-warning` | `#F59E0B` | `#D97706` |
| Danger | `--cp-danger` | `#EF4444` | `#DC2626` |
| Primary Text | `--cp-text-primary` | `#F8FAFC` | `#0F172A` |
| Secondary Text | `--cp-text-secondary` | `#94A3B8` | `#475569` |
| Muted Text | `--cp-text-muted` | `#64748B` | `#64748B` |
| Subtle Borders | `--cp-border-color` | `rgba(148, 163, 184, 0.15)` | `rgba(15, 23, 42, 0.10)` |

### Typography (`assets/vendors/fonts/fonts.css` + `assets/css/global.css`)

- **Headings (`--cp-font-heading`):** `Plus Jakarta Sans` (weights 500, 600, 700), tight `-0.02em` tracking.
- **Interface Text (`--cp-font-sans`):** `Inter` (weights 400, 500, 600, 700), base size `0.875rem` (`14px`), line height `1.55`.
- **Code / Course Codes / Shortcuts (`--cp-font-mono`):** Monospace stack via `.cp-mono` and `.cp-kbd`.

### Radii (10px–16px System)

- `--cp-radius-sm`: `10px` (buttons, inputs, compact chips)
- `--cp-radius-md`: `12px` (nested cards, dropdowns, alerts, toasts)
- `--cp-radius-lg`: `16px` (primary cards, modals, bento panels)

---

## 2. Layout Grammar (`assets/css/global.css` & `assets/css/responsive.css`)

Use `.cp-bento-grid` (12-column CSS grid) with asymmetric span classes:
- `.cp-bento-4`, `.cp-bento-5`, `.cp-bento-6`, `.cp-bento-7`, `.cp-bento-8`, `.cp-bento-12`
- On tablet (`< 992px`), asymmetric spans stack cleanly to full-width (`12` columns) while `6`-column spans form 2-up rows; on mobile (`< 576px`), all items stack cleanly to single column.

---

## 3. Reusable Component Inventory (`assets/css/components.css`)

| Component | Classes / API | Notes |
|---|---|---|
| Primary / Secondary / Ghost / Danger Buttons | `.cp-btn`, `.cp-btn-primary`, `.cp-btn-secondary`, `.cp-btn-ghost`, `.cp-btn-danger`, `.cp-btn-sm`, `.cp-btn-lg` | Subtle 1px active press, accessible focus ring |
| Icon Buttons | `.cp-icon-btn`, `.cp-icon-btn-sm` | Requires `aria-label` |
| Form Inputs & Select Fields | `.cp-form-label`, `.cp-input`, `.cp-select`, `.is-invalid`, `.cp-form-hint`, `.cp-form-error` | Tokenized focus ring |
| Search Fields | `.cp-search-field`, `.cp-search-field-icon`, `.cp-search-field-kbd` | Leading icon + optional `.cp-kbd` shortcut hint |
| Academic Course Cards | `.cp-course-card`, `.cp-course-code`, `.cp-course-title`, `.cp-course-meta` | Pairs with `.cp-progress` |
| Statistic Cards | `.cp-stat-card`, `.cp-stat-header`, `.cp-stat-label`, `.cp-stat-value`, `.cp-stat-meta`, `.cp-stat-icon` | Compact KPI hierarchy |
| Intelligence Briefing Cards | `.cp-briefing-card`, `.cp-briefing-header`, `.cp-briefing-tag` | Restrained 3px accent edge |
| Alert Cards | `.cp-alert-card` + `--info` / `--success` / `--warning` / `--danger` | Semantic soft background + icon |
| Source Citation Cards | `.cp-citation-card`, `.cp-citation-quote` | Grounded document locator + excerpt |
| Status Indicators | `.cp-status-pill`, `.cp-status-dot` + `--primary`/`--info`/`--success`/`--warning`/`--danger`/`--muted` | Also `.cp-privacy-pill`, `.cp-mock-pill` |
| Progress Bars | `.cp-progress`, `.cp-progress-lg`, `.cp-progress-bar` + semantic modifiers | Width helpers `.cp-w-25`, `.cp-w-48`, `.cp-w-68`, `.cp-w-86`, `.cp-w-100` |
| Tabs | `.cp-tabs` wrapping Bootstrap/Tabler `data-bs-toggle="tab"` | Segmented switcher look |
| Dropdowns | `.cp-dropdown-menu` on `.dropdown-menu` | Dark-first elevated surface |
| Modals | `.cp-modal` on Bootstrap `.modal` | `16px` radius, hairline dividers |
| Toast Notifications | `CampusPilot.UI.toast({ title, message, variant, durationMs })` | XSS-safe text escaping, `aria-live="polite"` |
| Loading Skeletons | `.cp-skeleton`, `.cp-skeleton-line`, `.cp-skeleton-title`, `.cp-skeleton-avatar` | Respects `prefers-reduced-motion` |
| Empty & Error States | `.cp-empty-state`, `.cp-error-state`, `.cp-state-icon` | Dashed surface container with CTA |
| Confirmation Dialogs | `CampusPilot.UI.confirm({ title, message, confirmLabel, cancelLabel, danger })` | Promise-based Bootstrap modal |
| Tooltips | `data-bs-toggle="tooltip"` + `CampusPilot.UI.initTooltips()` | Theme-matched tooltip styling |

---

## 4. Motion & Accessibility Principles

- Transitions are short (`140ms`–`220ms`) using `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- `@media (prefers-reduced-motion: reduce)` disables animations and transitions globally.
- All interactive controls expose `:focus-visible` indicators (`2px solid var(--cp-primary)`).
- Avoid inline `style="..."` attributes in favor of semantic component classes.

