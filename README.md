# Tasky

A task management app for organizing work, collaborating with teams, and tracking progress.

## Screenshots

**Dashboard**

![Tasky dashboard](docs/screenshots/dashboard.png)

**Tasks and organization tabs**

![Task cards and organization tabs](docs/screenshots/tasks.png)

## Features

- Tasks with multiple assignees, priorities, deadlines, and checklists
- Organizations with invite codes and customizable task tabs
- Team leader applications with admin approval
- Discussions with file attachments
- Admin dashboard with charts and task summaries
- Role-based access, confirmation dialogs, and toast notifications

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Bootstrap, Recharts
- **Backend:** ASP.NET Core 8, C#, Entity Framework Core
- **Database:** PostgreSQL
- **Authentication:** ASP.NET Core Identity and JWT cookies

## Run Locally

Requires Node.js 20+, .NET 8 SDK, and PostgreSQL.

Start the backend in PowerShell using your database credentials and a random JWT key of at least 32 characters:

```powershell
$env:ConnectionStrings__TaskManagerConnection = 'Host=localhost;Port=5432;Database=tasky;Username=YOUR_USER;Password=YOUR_PASSWORD'
$env:Jwt__Key = 'YOUR_RANDOM_SECRET_AT_LEAST_32_CHARACTERS'
dotnet run --project server/TaskManagerBackend --launch-profile http
```

Start the frontend in another terminal:

```powershell
cd client
npm ci
Copy-Item .env.example .env
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The API runs at [http://localhost:5105/swagger](http://localhost:5105/swagger).
