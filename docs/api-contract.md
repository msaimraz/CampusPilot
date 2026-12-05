# CampusPilot API Contract (Confirmed Live Backend OpenAPI 3.1.0)

> **Deployed Backend:** `https://backend-lms-gdgk.vercel.app`  
> **Swagger UI:** `https://backend-lms-gdgk.vercel.app/docs`  
> **OpenAPI Spec:** `https://backend-lms-gdgk.vercel.app/openapi.json`  
> **API Version:** `0.1.0`  
> **Auth Model (MVP):** Public Demo — *No login: every call acts as the seeded demo student.*  
> **CORS:** `Access-Control-Allow-Origin: *` confirmed on `GET /api/health` and `/`.

---

## 1. Live Inspection Status (Observed)

During read-only inspection of `https://backend-lms-gdgk.vercel.app`:

- `GET /` returned `200 OK`: `{"name":"CampusPilot API","docs":"/docs","health":"/api/health"}`
- `GET /api/health` returned `200 OK`:
  - `database`: `"ok"` (connected to Supabase PostgreSQL seeded demo dataset)
  - `storage_mode`: `"supabase"`
  - `embeddings`: `"off (keyword search)"`
  - `agent`: `{"name": "stub", "connected": false}`
  - `notebooklm`: `{"status": "not_configured", ...}`
  - `lms`: `{"connector": "mock", "label": "Simulated university registration (demo)"}`
- Live database `GET` endpoints verified at `200 OK`: `/api/me`, `/api/dashboard`, `/api/courses`, `/api/deadlines`, `/api/availability`, `/api/documents` (`[]`), `/api/notes` (`[]`), `/api/enrollment/proposals` (`[]`), `/api/semesters`, `/api/faqs`.
- `/api/study-plans/current` returns `404 {"error":{"code":"not_found","message":"Active study plan not found"}}` until a plan is generated for the seeded demo student.
- `/api/notebooklm/status` returns `200 OK` with `{"status": "not_configured", ...}`.

---

## 2. Confirmed Endpoints Inventory

Base URL: `https://backend-lms-gdgk.vercel.app` (prefix `/api`, **not** `/api/v1`).

### Dashboard & Academic Core

| Endpoint | Method | Parameters / Body | Response Status Observed |
|---|---|---|---|
| `/api/health` | `GET` | None | `200 OK` |
| `/api/me` | `GET` | None | `503` until `DATABASE_URL` set |
| `/api/dashboard` | `GET` | None | `503` until `DATABASE_URL` set |
| `/api/courses` | `GET` | `?include_past=bool` | `503` until `DATABASE_URL` set |
| `/api/courses/{course_id}` | `GET` | `course_id` (UUID) | Requires `course_id` |

### Documents

| Endpoint | Method | Parameters / Body | Notes |
|---|---|---|---|
| `/api/documents` | `GET` | `?course_id=uuid` | Lists uploaded documents |
| `/api/documents` | `POST` | `multipart/form-data`: `course_id` (UUID, req), `file` (binary, req), `title` (opt) | Uploads document |
| `/api/documents/{doc_id}` | `GET` | `doc_id` (UUID) | Fetches document metadata |
| `/api/documents/{doc_id}` | `DELETE` | `doc_id` (UUID) | Deletes document (`204`) |
| `/api/documents/{doc_id}/reprocess` | `POST` | `doc_id` (UUID) | Re-indexes document |

### AI Assistant & Notes

| Endpoint | Method | Request Schema | Confirmed Response Schema |
|---|---|---|---|
| `/api/chat` | `POST` | `ChatRequest`: `{ message (1..4000, req), kind ("general" \| "assignment_help" \| "notes" \| "study_plan" \| "enrollment"), course_id?, assessment_id?, conversation_id? }` | `{ conversation_id, message: { id, role, content, citations: [], created_at }, agent: { name, connected }, grounded: bool }` |
| `/api/conversations` | `GET` | `?course_id=uuid` | `[{ id, kind, title, course_id, course_code, assessment_id, updated_at }]` |
| `/api/conversations/{conv_id}` | `GET` | `conv_id` (UUID) | `{ id, student_id, kind, course_id, assessment_id, title, messages: [{ id, role, content, citations, created_at }] }` |
| `/api/notes` | `GET` | `?course_id=uuid` | Array of saved revision notes |
| `/api/notes` | `POST` | `NoteRequest`: `{ course_id (UUID, req), topic (2..200, req) }` | `{ saved: bool, found: bool, message: string }` (or created note when saved) |

*Notes on `/api/chat` observed behavior:* Non-streaming JSON response. Currently returns `agent: { name: "stub", connected: false }`, `grounded: false` when agent LLM is disconnected or no matching uploaded document exists.

### Policy FAQ & Enrollment Recommendations (Live `200 OK`)

| Endpoint | Method | Request Schema | Confirmed Response Schema |
|---|---|---|---|
| `/api/faqs` | `GET` | `?category=string` | `[{ id, category, question, answer, source_url, updated_at }]` |
| `/api/faqs/ask` | `POST` | `{ question (3..500, req) }` | `{ found: bool, answer: string, sources: [{ faq_id, question, category, source_url }] }` |
| `/api/enrollment/recommendations` | `POST` | `{ semester_id?, interests?, max_credits? }` | `{ recommended: [...], not_recommended: [...], total_credits, max_credits, semester_id, note }` |

### Planner & Deadlines

| Endpoint | Method | Request Schema | Notes |
|---|---|---|---|
| `/api/deadlines` | `GET` | `?include_past=bool&course_id=uuid` | Lists deadlines |
| `/api/deadlines` | `POST` | `DeadlineCreate`: `{ title (req), due_at (date-time, req), type?, course_id?, instructions?, weight_percent?, topics? }` | Creates deadline |
| `/api/deadlines/{deadline_id}` | `PATCH` | `DeadlineUpdate` | Updates deadline |
| `/api/deadlines/{deadline_id}` | `DELETE` | `deadline_id` (UUID) | Deletes deadline (`204`) |
| `/api/availability` | `GET` | None | Fetches weekly availability slots |
| `/api/availability` | `PUT` | `AvailabilityPut`: `{ slots: [{ day_of_week (0..6), start_time, end_time }] }` | Replaces weekly availability |
| `/api/study-plans` | `GET` | None | Lists plan history |
| `/api/study-plans` | `POST` | `StudyPlanRequest`: `{ starts_on?, ends_on?, block_minutes (30..180, default 60), notes? }` | Generates study plan |
| `/api/study-plans/current` | `GET` | None | Fetches active study plan |
| `/api/study-plans/{plan_id}/revise` | `POST` | `StudyPlanRequest` | Revises existing plan |
| `/api/study-plans/items/{item_id}` | `PATCH` | `PlanItemUpdate`: `{ is_done?, starts_at?, ends_at? }` | Updates plan session item |

### Enrollment (Mock LMS Connector)

| Endpoint | Method | Parameters / Body | Notes |
|---|---|---|---|
| `/api/semesters` | `GET` | None | Lists semesters |
| `/api/catalog` | `GET` | `?semester_id=uuid` | Course catalog |
| `/api/enrollment/recommendations` | `POST` | `RecommendationRequest`: `{ semester_id?, interests?, max_credits? }` | Enrollment recommendations |
| `/api/enrollment/proposals` | `GET` / `POST` | `ProposalCreate` | Lists or creates enrollment proposals |
| `/api/enrollment/proposals/{proposal_id}` | `GET` | `proposal_id` (UUID) | Fetches proposal |
| `/api/enrollment/proposals/{proposal_id}/items` | `PUT` | `ProposalItemsPut` | Replaces proposal items |
| `/api/enrollment/proposals/{proposal_id}/validate` | `POST` | `proposal_id` (UUID) | Validates proposal |
| `/api/enrollment/proposals/{proposal_id}/approve` | `POST` | `proposal_id` (UUID) | Approves proposal |
| `/api/enrollment/proposals/{proposal_id}/submit` | `POST` | Header `Idempotency-Key` | Submits to mock LMS |

### FAQs & NotebookLM

| Endpoint | Method | Parameters / Body | Notes |
|---|---|---|---|
| `/api/faqs` | `GET` | `?category=string` | Lists FAQs |
| `/api/faqs/ask` | `POST` | `FaqAsk`: `{ question (3..500, req) }` | Asks FAQ |
| `/api/notebooklm/status` | `GET` | None | Returns `200` (`not_configured`) |
| `/api/courses/{course_id}/notebook/sync` | `POST` | `course_id` (UUID) | Syncs NotebookLM course |
| `/api/courses/{course_id}/notebook/audio-overview` | `POST` | `course_id`, `?focus=string` | Generates audio overview |

---

## 3. Unsupported / Unmapped Legacy Phase 01 Concepts

The following Phase 01–04 provisional endpoints do **not** exist in the deployed backend OpenAPI specification:
- `/api/v1/*` prefix (backend uses `/api/*` directly)
- `/api/v1/radar/conflicts` (conflict detection is not exposed as a standalone route; deadlines live at `/api/deadlines`)
- `/api/v1/learning/diagnostics` and `/api/v1/knowledge-map/graph` (no backend endpoints exist yet)
- `/api/v1/privacy/controls`, `/api/v1/agents/activity`, `/api/v1/settings/preferences` (no backend endpoints exist yet)
- `/api/v1/notifications` (no backend endpoint exists yet)

---

## 4. Public Demo Safety & Write-Isolation Limitations

Per the OpenAPI specification (`"No login: every call acts as the seeded demo student"`), the deployed backend does not isolate sessions or writes per visitor:
- **Read-Only First:** The frontend prioritizes read-only `GET` endpoints across `dashboard.html`, `courses.html`, `radar.html`, `planner.html`, `notebooks.html`, and `notebook.html`.
- **Destructive Endpoints Disabled:** `DELETE /api/documents/{doc_id}` and `DELETE /api/deadlines/{deadline_id}` are exposed in `api.js` for completeness but intentionally omitted from public UI controls so visitors cannot delete shared seeded demo records.
- **Recommended Backend Hardening:** Scope public mutations to resettable sandbox sessions or rate-limited demo tokens before enabling unrestricted public writes.
