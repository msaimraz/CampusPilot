# CampusPilot — Frontend Workspace

> **Intelligence without intrusion.**  
> Privacy-first academic intelligence operating system for university students.

This repository contains the **frontend application** for CampusPilot. Backend services (FastAPI, Supabase PostgreSQL) and controlled AI agent orchestration (Gemini) live in a separate repository.

---

## Tech Stack (Zero Build Step)

- **Markup & Styling:** HTML5, CSS3, Tabler v1.8.1 / Bootstrap 5 (`assets/vendors/tabler/`), self-hosted `Plus Jakarta Sans` & `Inter` (`assets/vendors/fonts/`)
- **Design System:** Dark-first academic command center (`#090E1A` canvas, `#111827` surface, `#6366F1` accent) — see [docs/design-system.md](./docs/design-system.md) and dev showcase `design-system.html`
- **Scripting:** ES6+ JavaScript, jQuery v4.1.0 (`assets/vendors/jquery/`)
- **Authentication:** Supabase JavaScript SDK v2 (`assets/vendors/supabase/`)
- **Data & Graph Visualizations:**
  - Chart.js v4.6.2 (`assets/vendors/chartjs/`)
  - FullCalendar v6.1.22 (`assets/vendors/fullcalendar/`)
  - Cytoscape.js v3.35.0 (`assets/vendors/cytoscape/`)
- **Icons & Motion:** Tabler Icons v3.55.0 (`assets/vendors/tabler-icons/`), GSAP v3.15.1 (`assets/vendors/gsap/`)

---

## Folder Structure

```text
CampusPilot/
├── index.html                  # Public landing page
├── login.html                  # Student sign-in
├── register.html               # Student registration
├── onboarding.html             # Initial academic setup shell
├── dashboard.html              # Command center shell
├── courses.html                # Courses workspace shell
├── notebooks.html              # Notebooks index shell
├── notebook.html               # Single notebook detail shell
├── radar.html                  # Deadline conflict radar shell
├── planner.html                # Adaptive study planner shell
├── learning.html               # Learning gaps & mastery shell
├── knowledge-map.html          # Concept graph shell
├── privacy.html                # Privacy vault & controls shell
├── agent-activity.html         # Agent audit transparency shell
├── settings.html               # User preferences shell
├── components/                 # Reusable HTML layout partials
│   ├── sidebar.html
│   ├── topbar.html
│   ├── footer.html
│   └── status-banner.html
├── assets/
│   ├── css/                    # tokens.css, global.css, components.css, responsive.css
│   ├── js/                     # config.js, utils.js, auth.js, api.js, layout.js
│   │   └── modules/            # Per-page ES6+ modules
│   ├── icons/                  # Brand mark & favicon
│   ├── images/                 # SVG illustrations
│   └── vendors/                # Local vendored Tabler & JS dependencies
├── mocks/                      # Synthetic development JSON payloads
└── docs/
    └── api-contract.md         # Provisional Frontend <-> FastAPI contract
```

---

## Local Development

Because the frontend uses ES `fetch()` for shared HTML partials (`components/*.html`) and mock JSON files (`mocks/*.json`), serve the repository over HTTP (do not open HTML files directly via `file://`).

### Option 1: Python built-in HTTP server (recommended)

```bash
python -m http.server 5500
```

Then open [http://127.0.0.1:5500/index.html](http://127.0.0.1:5500/index.html) or [http://127.0.0.1:5500/dashboard.html](http://127.0.0.1:5500/dashboard.html).

### Option 2: Node `serve`

```bash
npx --yes serve -l 5500 .
```

---

## Configuration & Live Backend Integration

Edit `assets/js/config.js`:

- `API_BASE_URL`: Set to `https://backend-lms-gdgk.vercel.app` (with `API_PREFIX: '/api'`, confirmed via `/openapi.json`).
- `USE_MOCKS`: Defaults to `false` (live backend mode). Append `?mock=1` to any page URL for an explicit offline synthetic UI preview.
- **No Login Required:** Public MVP demo operates directly via the backend's seeded demo student context without client-side login or Supabase authentication.

See [docs/api-contract.md](./docs/api-contract.md) for the confirmed endpoint inventory and current backend status.

---

## Static Deployment

CampusPilot Frontend is a zero-build static web application. Deploy the repository root directly to any static host (Vercel, Netlify, Cloudflare Pages, or GitHub Pages) with no build command or output directory transformation needed. Ensure the backend CORS policy allows your deployed frontend origin.

---

## Security & Privacy Rules

- **Never** commit or embed Gemini API keys, Supabase `service_role` keys, or database credentials in this repository.
- **Never** invoke Gemini or external AI APIs directly from browser JavaScript.
- **Never** render unsanitized AI-generated HTML; use `CampusPilot.Utils.escapeHtml()` or `setSafeText()`.
- **Never** store real student PII in `mocks/`.

