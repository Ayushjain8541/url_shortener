# Momos URL Shortener

## Tech Stack
- React + Vite + TypeScript
- Node.js + Fastify + TypeScript
- PostgreSQL
- Docker Compose

## Core Features
- Create shortened URL with unique 5-character code
- Redirect from short URL to original URL
- View recent shortened URLs
- Single-command local startup

## API
- GET /api/v1/health
- POST /api/v1/urls
- GET /api/v1/urls
- GET /:code

## Local Run
- docker compose up --build