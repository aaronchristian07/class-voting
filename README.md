# Class Voting App
A web application to host voting sessinos in the lab classrooms locally.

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