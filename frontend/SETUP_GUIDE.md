# Frontline Inventory Frontend Setup

## Prerequisites

- Node.js 16 or newer
- Backend API running from `../backend`

## Start The Backend

From the project root:

```powershell
cd backend
dotnet run --launch-profile http
```

Backend URLs:

```text
API:     http://localhost:5095
Swagger: http://localhost:5095/swagger
```

## Start The Frontend

Open a second terminal from the project root:

```powershell
cd frontend
copy .env.example .env
npm install
npm start
```

Frontend URL:

```text
http://localhost:3000
```

## API Configuration

The frontend reads its API URL from `.env`:

```text
REACT_APP_API_URL=http://localhost:5095/api
```

Use a different value only when the backend is running on another host or port.

## Common Issues

### The frontend cannot connect to the API

Confirm the backend is running and Swagger opens at:

```text
http://localhost:5095/swagger
```

### Port 3000 is already in use

Start React on a different port:

```powershell
$env:PORT=3001
npm start
```

### Backend build says apphost.exe is denied

A running `dotnet` process may be locking the build artifact. Stop the running backend and build again, or use:

```powershell
dotnet build -p:UseAppHost=false
```
