# KeyTickets

[![CI](https://github.com/VitorNunes320/keytickets/actions/workflows/ci.yml/badge.svg)](https://github.com/VitorNunes320/keytickets/actions/workflows/ci.yml)

Full-stack helpdesk and ticket management platform built with .NET 11, ASP.NET Core, PostgreSQL 18, and React 19. The monorepo pairs a layered C# REST API with a Vite/TypeScript frontend and a hardened Docker Compose stack designed for single-command deployment.

## Architecture

```mermaid
flowchart LR
    Web["React 19 + Vite 8 (nginx :8082)"] -->|/api| Api["ASP.NET Core API (.NET 11 :8080)"]
    Api --> Db[("PostgreSQL 18")]
    Api --> Uploads["Volume /app/uploads"]
```

## Key features

- Ticket lifecycle management with status workflow, priority levels, unique codes (`TCK-XXXXX`), assignee tracking, categories, and soft delete.
- Full audit trail recording status transitions, reassignments, and account changes.
- File attachments with MIME/extension validation, size limits, isolated storage, and strict same-origin content URL checks on the frontend.
- JWT authentication with rotating HttpOnly refresh cookies, live database role re-validation on every token check, and role-based access control (RBAC).
- Per-IP rate limiting (global, login, and session policies), security response headers (`X-Content-Type-Options`, `Referrer-Policy`, `Cache-Control: no-store`), and strict CORS origin validation.
- Dashboard with ticket counts, 7-day trend charts (Recharts), and personal assigned-ticket queues.
- Hardened Docker Compose deployment using non-root containers, `cap_drop: [ALL]`, `no-new-privileges`, read-only nginx filesystem, and PostgreSQL `scram-sha-256`.

## Tech stack

Backend (`/backend`):
- .NET 11, ASP.NET Core Web API, Entity Framework Core, Npgsql (PostgreSQL 18)
- FluentValidation, Mapster, Serilog (with CorrelationId), and Swashbuckle OpenAPI/Swagger
- xUnit security, storage, repository, and domain regression test suite (49 tests)

Frontend (`/frontend`):
- React 19, TypeScript, Vite 8, and Tailwind CSS 4
- React Router, TanStack Query, React Hook Form + Zod, Radix UI, and Recharts
- Vitest (20 unit tests covering auth refresh interception and URL/attachment security) and ESLint

Infrastructure and CI:
- Docker and Docker Compose (`compose.yaml`) with PostgreSQL initialization script and health checks
- GitHub Actions running .NET 11 Release build + xUnit tests and React typecheck + lint + Vitest + production build

## Project layout

```text
keytickets/
|-- backend/
|   |-- KeyTickets.Api/         # ASP.NET Core host, controllers, filters, Dockerfile
|   |-- AppService/      # Application services, DTOs, Mapster profiles
|   |-- Domain/          # Entities, enums, domain rules
|   |-- Data/            # EF Core DbContext, entity maps, migrations, seeds
|   |-- Repository/      # Repository implementations
|   |-- Validators/      # FluentValidation rules
|   |-- CrossCutting/    # Shared results, hashing, and messages
|   |-- Tests/           # xUnit automated tests
|   |-- deploy/          # PostgreSQL app-user bootstrap script
|   |-- KeyTickets.slnx
|-- frontend/
|   |-- src/             # Pages, components, hooks, API clients, Vitest specs
|   |-- deploy/          # Nginx reverse-proxy template
|   |-- Dockerfile
|-- .github/workflows/ci.yml
|-- compose.yaml
|-- .env.example
```

## Running with Docker Compose

Copy the environment template and fill in strong secrets for your environment:

```bash
cp .env.example .env
docker compose config --quiet
docker compose up -d --build
```

The frontend listens on `http://127.0.0.1:8082` (configurable via `FRONTEND_PORT`) and proxies `/api` to the backend container. Health checks are exposed at `/healthz`.

To stop containers:

```bash
docker compose down
```

Use `docker compose down -v` only if you want to delete the `postgres_data` and `uploads` volumes.

## Local development

### Backend (requires .NET 11 SDK and PostgreSQL)

Configure user secrets in `backend/`:

```bash
cd backend
dotnet user-secrets set "ConnectionStrings:Database" "Host=localhost;Port=5432;Database=keytickets;Username=keytickets;Password=YOUR_PASSWORD" --project KeyTickets.Api
dotnet user-secrets set "Jwt:Key" "REPLACE_WITH_AT_LEAST_32_BYTE_SECRET" --project KeyTickets.Api
dotnet user-secrets set "Jwt:Issuer" "KeyTicketsAPI" --project KeyTickets.Api
dotnet user-secrets set "Jwt:Audience" "KeyTicketsUser" --project KeyTickets.Api
dotnet user-secrets set "RootUser:Name" "Admin" --project KeyTickets.Api
dotnet user-secrets set "RootUser:Email" "admin@example.com" --project KeyTickets.Api
dotnet user-secrets set "RootUser:Password" "YOUR_ADMIN_PASSWORD" --project KeyTickets.Api
dotnet user-secrets set "CorsOrigins:0" "http://localhost:8080" --project KeyTickets.Api

dotnet run --project KeyTickets.Api --launch-profile http
```

- API: `http://localhost:5053/api`
- Swagger UI: `http://localhost:5053/swagger`
- Health check: `http://localhost:5053/healthz`

### Frontend (requires Node.js 26)

```bash
cd frontend
cp .env.example .env.local
npm ci
npm run dev
```

Set `VITE_API_URL=http://localhost:5053/api` in `frontend/.env.local` and open `http://localhost:8080`.

## Running tests and checks

Backend:

```bash
cd backend
dotnet build KeyTickets.slnx -c Release
dotnet test Tests/Tests.csproj -c Release
```

Frontend:

```bash
cd frontend
npm run check
```

`npm run check` runs TypeScript type checking, ESLint, Vitest, and the Vite production build.

## Security highlights

- Refresh tokens are hashed before persistence and rotated on refresh.
- `OnTokenValidated` reloads account status and roles from PostgreSQL so account deactivation or role demotion takes effect immediately even for unexpired JWTs.
- Attachment downloads validate UUID structure, same-origin host, and protocol on the client and verify file headers and storage boundaries on the server.
- Containers drop all Linux capabilities (`cap_drop: [ALL]`) and run under non-root users.
