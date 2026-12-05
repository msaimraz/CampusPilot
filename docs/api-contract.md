# CampusPilot API Contract (Frontend <-> FastAPI Backend)

> **Status:** Provisional Contract (Phase 01 Foundation)  
> All endpoints, payloads, and status fields below are marked **PROVISIONAL** until confirmed jointly with the Backend and AI Agent teams.

---

## 1. Architecture & Security Boundaries

- **Frontend Origin:** Static HTML5 / ES6+ application (`CampusPilot.Config.API_BASE_URL` defaults to `http://127.0.0.1:8000` with prefix `/api/v1`).
- **Authentication:** Managed by Supabase Auth in the browser using the **publishable (anon)** key only.
- **Token Flow:** For authenticated backend routes, the frontend attaches:
  ```http
  Authorization: Bearer <supabase_access_token>
  ```
- **Strict Isolation Rules:**
  1. The frontend **never** calls Gemini or external AI providers directly.
  2. The frontend **never** stores or forwards Supabase `service_role` keys, database credentials, or Gemini API keys.
  3. All AI orchestration is mediated exclusively by the FastAPI backend and controlled AI services.
  4. Any text returned from AI-assisted endpoints must be treated as untrusted plain text or strictly sanitized before DOM rendering.

---

## 2. Standard Response Envelope

All FastAPI endpoints and frontend mock files follow a uniform JSON envelope:

```json
{
  "ok": true,
  "data": {},
  "meta": {
    "synthetic": false,
    "source": "live",
    "requestId": "req_01J..."
  },
  "error": null
}
```

### Error Envelope

```json
{
  "ok": false,
  "data": null,
  "meta": {
    "synthetic": false,
    "source": "live",
    "requestId": "req_01J..."
  },
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Human-readable error description."
  }
}
```

---

## 3. Provisional Endpoints

### Health & Session

| Endpoint | Method | Auth | Status | Mock File |
|---|---|---|---|---|
| `/api/v1/health` | `GET` | Public | Provisional | `mocks/health.json` |
| `/api/v1/auth/me` | `GET` | Bearer JWT | Provisional | `mocks/user-profile.json` |
| `/api/v1/onboarding/status` | `GET` | Bearer JWT | Provisional | `mocks/onboarding.json` |
| `/api/v1/onboarding/complete` | `POST` | Bearer JWT | Provisional | — |

#### `GET /api/v1/auth/me` *(Provisional)*
Returns authenticated student profile metadata (non-sensitive display attributes).

```json
{
  "ok": true,
  "data": {
    "id": "uuid",
    "displayName": "string",
    "email": "string",
    "institution": "string",
    "activeTerm": "string",
    "onboardingComplete": true
  }
}
```

---

### Dashboard & Academic Core

| Endpoint | Method | Auth | Status | Mock File |
|---|---|---|---|---|
| `/api/v1/dashboard/summary` | `GET` | Bearer JWT | Provisional | `mocks/dashboard.json` |
| `/api/v1/courses` | `GET` | Bearer JWT | Provisional | `mocks/courses.json` |
| `/api/v1/courses` | `POST` | Bearer JWT | Provisional | — |
| `/api/v1/notebooks` | `GET` | Bearer JWT | Provisional | `mocks/notebooks.json` |
| `/api/v1/notebooks/detail?id={id}` | `GET` | Bearer JWT | Provisional | `mocks/notebook-detail.json` |
| `/api/v1/notebooks/{id}/query` | `POST` | Bearer JWT | Provisional | — |

#### `POST /api/v1/notebooks/{id}/query` *(Provisional)*
Request body:
```json
{
  "prompt": "Summarize the time complexity tradeoffs in Lecture 07.",
  "sourceIds": ["src-001"]
}
```
Response `data`:
```json
{
  "answerPlainText": "Plain-text grounded answer.",
  "citations": [
    { "sourceId": "src-001", "page": 12, "excerpt": "Quoted plain text..." }
  ]
}
```

---

### Radar, Planner, Learning & Knowledge Map

| Endpoint | Method | Auth | Status | Mock File |
|---|---|---|---|---|
| `/api/v1/radar/conflicts` | `GET` | Bearer JWT | Provisional | `mocks/radar.json` |
| `/api/v1/planner/schedule` | `GET` | Bearer JWT | Provisional | `mocks/planner.json` |
| `/api/v1/planner/replan` | `POST` | Bearer JWT | Provisional | — |
| `/api/v1/learning/diagnostics` | `GET` | Bearer JWT | Provisional | `mocks/learning.json` |
| `/api/v1/knowledge-map/graph` | `GET` | Bearer JWT | Provisional | `mocks/knowledge-map.json` |

---

### Privacy, Agent Transparency & Settings

| Endpoint | Method | Auth | Status | Mock File |
|---|---|---|---|---|
| `/api/v1/privacy/controls` | `GET` | Bearer JWT | Provisional | `mocks/privacy.json` |
| `/api/v1/privacy/controls` | `PATCH` | Bearer JWT | Provisional | — |
| `/api/v1/agents/activity` | `GET` | Bearer JWT | Provisional | `mocks/agent-activity.json` |
| `/api/v1/settings/preferences` | `GET` | Bearer JWT | Provisional | `mocks/settings.json` |
| `/api/v1/settings/preferences` | `PATCH` | Bearer JWT | Provisional | — |
| `/api/v1/notifications` | `GET` | Bearer JWT | Provisional | `mocks/notifications.json` |
| `/api/v1/copilot/query` | `POST` | Bearer JWT | Provisional | `mocks/copilot.json` |

#### `POST /api/v1/copilot/query` *(Provisional)*
Request body:
```json
{
  "page": "dashboard",
  "contextLabel": "Mission Control",
  "prompt": "Summarize active context scope"
}
```
Response `data`:
```json
{
  "connected": true,
  "status": "ok",
  "message": "Plain-text contextual response from controlled backend agent."
}
```

---

## 4. Switching Between Mock Mode and FastAPI

In `assets/js/config.js`:

```js
USE_MOCKS: false,
API_BASE_URL: 'https://api.campuspilot.example.com',
```

Because every page module consumes `window.CampusPilot.API`, no individual HTML page or module script needs to be rewritten when transitioning to live endpoints.

