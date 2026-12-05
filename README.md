# CampusPilot — Frontend Application

> **Intelligence without intrusion.**  
> Privacy-first academic intelligence platform for university students.

This repository contains the **frontend application** for the CampusPilot public MVP demonstration. Backend services (FastAPI, Supabase PostgreSQL) and AI agent orchestration (Gemini) are deployed independently at `https://backend-lms-gdgk.vercel.app`.

---

## Tech Stack (Zero Build Step)

- **Markup & Styling:** HTML5, CSS3, Tabler v1.8.1 / Bootstrap 5 (`assets/vendors/tabler/`), self-hosted `Plus Jakarta Sans` & `Inter` (`assets/vendors/fonts/`)
- **Design System:** Dark-first academic command center (`#090E1A` canvas, `#111827` surface, `#6366F1` accent) — see [docs/design-system.md](./docs/design-system.md) and dev showcase [design-system.html](./design-system.html)
- **Scripting:** ES6+ JavaScript, jQuery v4.1.0 (`assets/vendors/jquery/`)
- **Data & Graph Visualizations:**
  - Chart.js v4.6.2 (`assets/vendors/chartjs/`)
  - FullCalendar v6.1.22 (`assets/vendors/fullcalendar/`)
  - Cytoscape.js v3.35.0 (`assets/vendors/cytoscape/`)
- **Icons & Motion:** Tabler Icons v3.55.0 (`assets/vendors/tabler-icons/`), GSAP v3.15.1 (`assets/vendors/gsap/`)

---

## Folder Structure

```text
CampusPilot/
├── index.html                  # 14-section public product landing page
├── dashboard.html              # Mission Control flagship dashboard
├── courses.html                # My Courses (API-wired shell)
├── notebooks.html              # Academic Notebooks & Notes (API-wired shell)
├── notebook.html               # Single Notebook detail shell
├── radar.html                  # Academic Radar (API-wired to /api/deadlines)
├── planner.html                # Smart Planner (API-wired to /api/study-plans/current)
├── learning.html               # Learning Hub shell
├── knowledge-map.html          # Knowledge Map shell
├── privacy.html                # Privacy Shield shell
├── agent-activity.html         # Agent Activity shell
├── settings.html               # Workspace Settings shell
├── design-system.html          # Development-only component showcase
├── components/                 # Reusable HTML partials
│   ├── sidebar.html
│   ├── topbar.html
│   ├── copilot-drawer.html
│   ├── footer.html
│   └── status-banner.html
├── assets/
│   ├── css/                    # tokens.css, global.css, components.css, landing.css, responsive.css
│   ├── js/                     # config.js, utils.js, ui.js, auth.js (demo shim), api.js, copilot.js, layout.js
│   │   └── modules/            # Per-page ES6+ modules
│   ├── icons/                  # Brand mark & favicon
│   ├── images/                 # SVG assets
│   └── vendors/                # Self-hosted Tabler, fonts, jQuery, Chart.js, FullCalendar, Cytoscape, GSAP
├── mocks/                      # Synthetic fixtures for explicit ?mock=1 dev previews
└── docs/
    ├── api-contract.md         # Confirmed live OpenAPI 3.1.0 inventory & backend status
    └── design-system.md        # Design tokens & reusable component reference
```

---

## Local Development

Serve the repository over HTTP (do not open HTML files directly via `file://`, as layout partials use `fetch()`):

```bash
python -m http.server 5500
```

Then open [http://127.0.0.1:5500/index.html](http://127.0.0.1:5500/index.html) or jump straight into [http://127.0.0.1:5500/dashboard.html](http://127.0.0.1:5500/dashboard.html).

---

## Configuration & Live Backend Integration

Edit `assets/js/config.js`:

- `API_BASE_URL`: `https://backend-lms-gdgk.vercel.app` (with `API_PREFIX: '/api'`, confirmed via `/openapi.json`).
- `USE_MOCKS`: Defaults to `false` (live backend mode). Append `?mock=1` to any page URL for an explicit offline synthetic UI preview. Never silently falls back to mock data when the live API returns an error.
- **Public Demo Workspace:** No login, registration, onboarding, or client-side Supabase auth is used. All demo requests map to the backend's seeded demo student context.

See [docs/api-contract.md](./docs/api-contract.md) for the confirmed endpoint inventory and current live backend diagnostic notes.

---

## Static Deployment

Deploy the repository root directly to any static host (Vercel, Netlify, Cloudflare Pages, or GitHub Pages) with zero build step. Ensure the backend CORS policy allows your deployed frontend origin.

---

## Security & Privacy Rules

- **Never** embed Gemini API keys, Supabase `service_role` keys, or database credentials in this repository.
- **Never** invoke Gemini or database services directly from browser JavaScript.
- **Never** render unsanitized AI-generated HTML; use `CampusPilot.Utils.escapeHtml()` or `setSafeText()`.
- **Never** store real student PII in `mocks/`.
