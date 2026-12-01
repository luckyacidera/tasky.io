# Tasky — redesigned UI and n-tier .NET API

Tasky is a React task workspace backed by ASP.NET Core 8 and PostgreSQL. This revision preserves the existing task manager workflows while separating the backend into four projects and restyling the frontend around a neutral, typographic design system.

## Architecture

```text
client/                         React 19 + Vite + TypeScript
  src/pages/                    Overview, task directory, task form, task details,
                                categories, team, account, login and registration
  src/styles/                   Shared tokens + screen styles
  src/services/                 Authenticated API requests
server/
  TaskManagerBackend/           Presentation: HTTP endpoints, auth, middleware, DI
  Tasky.Application/            Use cases/services, DTOs, interface contracts, mapping
  Tasky.Domain/                 Data entities and core task/user models
  Tasky.Infrastructure/         EF Core DbContext/migrations and repository implementations
  TaskManagerBackend.sln        All four .NET projects
```

**Dependency direction:** API → Application + Infrastructure → Application → Domain. Infrastructure also depends on the Domain transitively via Application. The existing entity names and `TaskManagerBackend.*` namespaces are deliberately preserved so the PostgreSQL migration and API JSON contract remain compatible with the original application.

## Requirements

- .NET **8 SDK**
- Node.js **20+** and npm
- PostgreSQL instance with a writable database

## Backend setup (PowerShell, Windows)

Run these commands from the repository root. Supply your **own** database credentials and a strong random signing key; no reusable passwords or signing keys are included.

```powershell
$env:ConnectionStrings__TaskManagerConnection = 'Host=localhost;Port=5432;Database=tasky;Username=YOUR_USER;Password=YOUR_PASSWORD'
$env:Jwt__Key = 'REPLACE_WITH_A_LONG_RANDOM_SECRET_AT_LEAST_32_CHARACTERS'
$env:Jwt__Issuer = 'Tasky'
$env:Jwt__Audience = 'Tasky.Client'

# Optional: seed the initial admin account on a fresh database.
$env:Seed__AdminEmail = 'admin@yourdomain.example'
$env:Seed__AdminPassword = 'REPLACE_WITH_A_STRONG_UNIQUE_PASSWORD'

cd server
dotnet restore TaskManagerBackend.sln
dotnet build TaskManagerBackend.sln
dotnet run --project TaskManagerBackend --launch-profile http
```

API: **http://localhost:5105**. Swagger in Development: **http://localhost:5105/swagger**. On startup, the backend runs its EF Core migrations and ensures `Admin`/`User` roles exist. The optional admin seed creates the account if missing; it does not overwrite an existing account's password. Remove the seed password environment variable after the first successful setup. Do not commit real credentials or secrets.

## Frontend setup (second PowerShell terminal)

```powershell
cd client
npm ci
Copy-Item .env.example .env
npm run dev
```

Frontend: **http://localhost:5173**. It calls the API at the `VITE_API_URL` in `.env`. Change `Cors:AllowedOrigins` and cookie/session settings deliberately if you deploy the UI and API on different hosts. The local development configuration uses HTTP on `localhost` for both sides and HTTP-only JWT cookies. For production, configure HTTPS, strong secrets, appropriate host restrictions, and CSRF protections if you require cross-site cookies.

## Redesigned screens

- **Overview:** condensed KPI band, upcoming due dates, task progress and recent tasks from API data (no demo metrics).
- **Tasks:** searchable directory, category/priority/status/assignment filters, list/grid view and pagination.
- **Task create/edit:** clean two-column forms, responsible team members, checklist, due date and attachment handling.
- **Task details:** status controls, checklist, team information, discussion and permission-checked file downloads.
- **Categories:** create, rename, delete and reassign tasks when deleting a used category.
- **Team:** real account activation and deactivation, search and pagination; administrator only.
- **Account:** live profile and password update endpoints; no fabricated account counters.
- **Login, registration, navigation, error pages:** consistent design tokens and responsive layouts.

Design rules: neutral surfaces, restrained ink-blue accent, Geist / Geist Mono typography, small corner radii, one-pixel borders, clear empty/error/loading states, reduced-motion support. Existing Bootstrap dependencies are retained for compatibility, while redesigned screens use semantic HTML and dedicated scoped classes.

## API and workflow repairs

| Area | Change |
| --- | --- |
| URL consistency | All frontend requests resolve to `/api/{Controller}`; legacy service paths are prefixed centrally. |
| Task visibility | Non-admins only list and read tasks that they created or are assigned to. |
| Task status | Authenticated task creators/assignees and administrators may update status. |
| Task edit | The existing creator authorization is maintained; task updates also process checklist items. |
| User assignment | `/api/User/AssignableUsers` makes active assignable accounts available without granting admin directory access. |
| Task-related GETs | Checklist, comment and assignment reads check task access before returning data. |
| Empty collections | Empty categories, comments and checklists use successful empty arrays. |
| Attachments | Files live under private storage, not public static hosting; `/api/Attachment/download/{id}` verifies permission. |
| Create task with files | Files passed by the create form now upload after task and checklist creation. |
| Account settings | Added `/api/User/Profile` and `/api/User/ChangePassword`; account activation is enforced on JWT validation. |
| Default credentials | Removed bundled connection/JWT secrets and fixed admin password. Configure via environment variables. |
| Errors | Auth and exception handling return consistent `success` / `message` / `errors` JSON. |

### Important behavior notes

- Creating a task with multiple files is **not a single transaction**. If a file upload fails after task creation, the task may exist. Inspect the task before submitting it again.
- Backend upload validation allows JPEG, PNG, PDF, DOCX, XLSX and PPTX, up to 10 MB per file.
- The overview queries the first **200** tasks and labels counts derived from that subset when more tasks exist; the total is the API-provided count. This is intentional rather than inventing an all-time aggregate.
- Administrators must create at least one task category before users can create tasks. Priorities and task statuses are seeded by the migration.
- The app is a refactor of the original backend, not a new greenfield API; Domain models still depend on ASP.NET Identity and Application uses EF Core in some query paths.

## Verification

The codebase was checked for local frontend import paths and TypeScript/TSX parser diagnostics, and the source routes were examined for frontend/backend consistency. **Full `npm run build`, `dotnet build`, database migrations, and live endpoint tests were not executed in the authoring environment** because the .NET SDK and downloadable npm dependencies were unavailable. Run these commands on your Windows development machine:

```powershell
cd client
npm ci
npm run build
npm run lint

cd ../server
dotnet restore TaskManagerBackend.sln
dotnet build TaskManagerBackend.sln

# With the API running and a real account configured:
cd ..
./scripts/smoke-api.ps1 -Email 'you@example.com' -Password 'YOUR_PASSWORD'
```

Do not interpret a static check as proof that every endpoint works against your actual PostgreSQL schema or browser environment. Use Swagger for CRUD mutation verification after supplying a test database.
## Organizations and team leaders

Members can use **Organizations** to join a team with an invite code or submit a team leader application (20–1,000 characters). Administrators review pending requests on the same page. Approval grants organization creation immediately; no new sign-in is required. Rejected applicants can submit another request.

An organization creator becomes its leader and first member. Only that leader can see and manually refresh its invite code. Refreshing replaces the code without changing membership; old codes stop accepting new joins. Joining twice does not create duplicate memberships.

Leaders create tasks in their organizations and assign only organization members. Existing task visibility remains limited to creators, assignees, and administrators. Members see their organizations with accessible open-task counts and can filter their tasks by organization. Personal tasks remain available. Existing tasks cannot be moved between organizations.

The admin overview includes completion rate, overdue tasks, tasks due within seven days, unassigned open work, status distribution, upcoming due dates, and open assignments per person. Analytics load all result pages. **Add sample tasks** creates 12 labeled sample records and prevents adding a duplicate set.

Destructive actions use an accessible confirmation modal; task, category, and account operations use dismissible toast notifications. Grid view uses compact cards with full-width status strips.

### Local validation of this revision

Frontend production build and backend solution build passed. `scripts/smoke-organizations.ps1` exercises registration, application approval/rejection, duplicate application protection, authorization, membership, code rotation, cross-organization assignment rejection, and task filtering. It creates labeled sample organizations/tasks and local test users; run only against a development database. This machine's sample sign-ins are saved outside the repository at `%LOCALAPPDATA%\TaskyLocal\sample-accounts.json`.

Browser checks covered desktop/mobile layouts, toast delivery, confirmation cancellation and acceptance, organization task creation/deletion, and a member switching between two organizations. Existing package vulnerability warnings and the frontend bundle-size warning remain separate maintenance work.
### Checklist completion ownership

Checking an item from task details requires confirmation and records the authenticated user's ID, name, and completion time. Completed checkboxes are locked for other assignees. Only the checker, the owner of the task's organization, or an administrator can reopen them. Reopening clears the current completion attribution. Older completions are explicitly displayed as predating attribution tracking.

The API enforces these rules on both completion endpoints and protects completed-item deletion. Task edits preserve checklist IDs and completion attribution; completion changes use the dedicated endpoint. Version checks reject stale concurrent updates with HTTP 409. `scripts/smoke-checklist-ownership.ps1` checks the three permitted reopen actors, forbidden assignee actions, stale requests, metadata preservation, and attempts to bypass completion permissions through task edits. It uses local sample accounts and retains a labeled shared-checklist demonstration task.

Task organization filters are now keyboard-accessible tabs above the task list. Category, Priority, Status, and Assignment share one row; on narrow screens, the filter row and organization tabs scroll horizontally.
### Custom organization tabs

Organization tabs can be hidden with their × button (or Delete while the tab is focused). Hiding is saved per member in the database and does not change organization membership or task access. The permanent All tasks tab remains available. Hiding the active organization returns to All tasks.

Hover, click, or tap **+** to open a searchable organization picker. Existing visible tabs are marked with a check; hidden teams can be added back and selected. The picker supports keyboard navigation, Escape, and outside-click dismissal.

A genuinely new assignment to a member restores that member's hidden organization tab in the same database save as the assignment. Unchanged assignees on ordinary task edits do not restore tabs. The page refreshes tab preferences every 15 seconds while visible and immediately on focus. Direct organization links also restore their selected tab.

`scripts/smoke-organization-tabs.ps1` verifies per-user preference persistence, membership authorization, manual restoration, creation/direct-assignment/bulk-update restoration, and unchanged-assignee behavior. Browser checks covered hiding the active tab, reload persistence, hover and touch pickers, manual addition, and automatic restoration after another session assigned a task.
### Organization directory and discussions

The Organizations workspace separates **Organizations** and **Applications** into URL-backed tabs. Its organization directory uses a table; clicking a row or its keyboard-accessible name opens `/organizations/{id}`. The detail page shows accessible tasks, members, and leader invite controls. Creation and joining navigate directly to the organization page. Existing `?id=` links redirect to the new route.

Administrators list and access every organization without becoming members. Their tab preferences for organizations they have not joined are stored separately from memberships. Admins can post comments and upload files on any task. Other users still need task participation to comment, upload, or download files.

Discussion comments support up to 10 attachments (existing image/PDF/Office formats, up to 10 MB each). Files are linked to the specific comment and downloaded through authenticated endpoints. The API accepts only the author's unused uploads belonging to that same task. Upload retries retain successful uploads; deleting a comment leaves its files available in task attachments. Discussion history is keyboard-scrollable and capped at 440px, with the composer below it.

`scripts/smoke-discussions.ps1` verifies admin access without membership changes, participant restrictions, upload ownership, attachment reuse rejection, linked-file responses, protected downloads, and cleanup. Browser checks cover organization row navigation, Applications tab persistence, desktop/mobile layouts, admin posting on an unassigned task, file selection/posting, and scrolling a 13-comment thread.
