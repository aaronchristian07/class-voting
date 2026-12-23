# Class Voting App
A web application to host voting sessions in the lab classrooms locally.

## Tech Stack
- Frontend: React Typescript
- Backend: Microsoft ASP.NET 10 Core

## Setup App
1. Navigate to the backend folder
```bash
cd backend/src
```

2. Initialize secrets
```bash
dotnet user-secrets init"
```

3. Set the password hash for the host user
```bash
dotnet user-secrets set "Auth:PasswordHash" "<paste hash here>"
```

4. Set the JWT key
```bash
dotnet user-secrets set "Auth:JwtKey" "<paste key here>"
```

*Refer to the .env for the secrets*


## Tests
1. Backend Unit & Integration Tests (stop the running backend.exe first):

```powershell
dotnet test backend\tests\backend.Tests.csproj
```

2. Frontend Unit Tests:

```powershell
npm.cmd --prefix frontend test
```

3. Playwright E2E Tests (one-time browser install, then run with both backend on :5049 and frontend on :5173 running):

```powershell
# One-time setup: install Chromium for Playwright
npx.cmd --prefix frontend playwright install chromium
# With backend & frontend dev servers running:
$env:E2E_HOST_PASSWORD="YOUR_HOST_PASSWORD"
npm.cmd --prefix frontend run test:e2e
```