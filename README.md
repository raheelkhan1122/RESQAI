# RESQAI – Disaster Intelligence Dashboard

RESQAI is a disaster-monitoring dashboard prototype. It provides an interactive map, incident reports, basic statistics, and a lightweight Node.js API.

## Features

- Dashboard with incident statistics
- Map with incident locations
- Create and update incident reports
- Node.js backend with JSON-file storage
- Responsive interface

## Requirements

- Node.js 18 or newer
- npm
- Internet connection for online map tiles

## Run locally

```bash
npm install
npm run dev
```

Open the local URL shown in your terminal (usually `http://localhost:5173`).

The frontend runs through Vite, and the backend API runs on port `4000`.

## API endpoints

- `GET /api/health` – check whether the API is running
- `GET /api/incidents` – get incidents
- `GET /api/stats` – get incident statistics
- `POST /api/incidents` – add an incident
- `PATCH /api/incidents/:id` – update an incident

Incident data is stored in `data/incidents.json`.

## Important

This is a prototype. Included incidents and weather information are sample data, not verified live emergency information. Do not use it for real emergency dispatch or public-safety decisions without verified data sources, authentication, security review, and operational testing.
