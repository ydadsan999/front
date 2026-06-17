# Frontline Inventory Frontend

React frontend for the Frontline Inventory system.

This app is intentionally separate from the ASP.NET Core API in `../backend`.

## Local Setup

```powershell
copy .env.example .env
npm install
npm start
```

The app runs at:

```text
http://localhost:3000
```

By default it calls the backend API at:

```text
http://localhost:5095/api
```

Change the API URL in `.env` when the backend is hosted somewhere else:

```text
REACT_APP_API_URL=https://your-api-host.example.com/api
```

## Scripts

```powershell
npm start
npm run build
npm test
```

## Project Structure

```text
frontend/
  public/
  src/
    App.js
    index.js
    index.css
    services/
      api.js
  package.json
```

## Backend Requirement

Start the API from `../backend` before using the app:

```powershell
cd ..\backend
dotnet run --launch-profile http
```

Swagger is available at:

```text
http://localhost:5095/swagger
```
