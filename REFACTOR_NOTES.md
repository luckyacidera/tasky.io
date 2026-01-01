# Refactor Notes

## Scope discovered
- Available repositories in this workspace:
  - `server/TaskManagerBackend` (ASP.NET Core 8 backend)
  - `client` (React + TypeScript frontend)
- A second backend (`backend-b`) was not present in this checkout.

## Architecture issues found (before refactor)
- Backend mixed controller/service/repository wiring in `Program.cs` and lacked CQRS boundaries.
- Backend had custom exception JSON but no RFC 7807 `ProblemDetails` shape.
- Backend task endpoints had business orchestration in service layer only; no MediatR command/query boundaries.
- Frontend had page/component/service files mixed in broad folders with no `app/features/shared` separation.
- No Docker deployment for full stack in repo root.

## New backend structure (added)
```
server/TaskManagerBackend/
  Application/
    Abstractions/
    Behaviors/
    DependencyInjection/
    Tasks/
      Commands/
      Queries/
      Validators/
  Infrastructure/
    DependencyInjection/
```

## New frontend structure (added)
```
client/src/
  app/
    App.tsx
    providers/
    router/
  features/
    tasks/
  shared/
    api/
    config/
```

## Run locally (without Docker)
### Backend
```bash
cd server/TaskManagerBackend
dotnet restore
dotnet build
dotnet run
```

### Frontend
```bash
cd client
npm ci
npm run dev
```

## Run with Docker Compose
```bash
cp .env.example .env
docker compose up --build
```

Services:
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8080`
- Health: `http://localhost:8080/health`
- SQL Server: `localhost:1433`

## EF migration steps
From backend folder:
```bash
cd server/TaskManagerBackend
dotnet ef database update
```

If you add entities:
```bash
dotnet ef migrations add <MigrationName>
dotnet ef database update
```
