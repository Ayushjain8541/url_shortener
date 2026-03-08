# Momos URL Shortener

A simple full-stack URL shortener built for the Momos take-home assessment.

It lets users:
- paste a long URL and generate a short link
- view previously shortened URLs
- redirect from the short URL to the original URL
- track click counts
- view a lightweight dashboard summary

## Tech stack

- **Frontend:** React + Vite
- **Backend:** Node.js + Express
- **Database:** PostgreSQL
- **Containerization:** Docker Compose
- **Load testing:** autocannon

## Features

### Core
- Shorten a long URL into a unique 5-character code
- Store and list previously shortened URLs
- Redirect from short URL to original URL
- Run the full app locally with one command

### Bonus / extra work
- Click tracking
- Lightweight dashboard summary
- Redirect lookup cache
- Batched click-count persistence for better redirect throughput
- Local benchmarking with autocannon

## How it works

Each shortened URL is based on the database-generated numeric ID.

I used a deterministic approach:
1. insert the URL into the database
2. get the generated numeric ID
3. convert that ID to base62
4. left-pad it to exactly 5 characters
5. save that as the short code

This avoids random code generation and collision-retry logic, while keeping the implementation easy to reason about.

## Project structure

```text
apps/
  api/   # Express + PostgreSQL backend
  web/   # React frontend
docker-compose.yml
```

## Running locally

### Recommended
Run the whole app with Docker:

```bash
docker compose up --build
```

After that:
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8080`

### Manual local development
You can also run the frontend and backend separately with your own local PostgreSQL setup.

## API overview

### `POST /api/v1/urls`
Creates a new shortened URL.

Request body:

```json
{
  "longUrl": "https://example.com"
}
```

### `GET /api/v1/urls`
Returns previously shortened URLs.

### `GET /:code`
Redirects to the original URL.

### `GET /api/v1/stats/summary`
Returns lightweight dashboard stats such as total URLs, total clicks, and top links.

## Performance approach

I made two focused optimizations on the redirect path:

1. **In-memory redirect cache**  
   Short-code lookups are cached in memory, so repeated redirects do not need to read from PostgreSQL every time.

2. **Batched click tracking**  
   Instead of writing click counts to PostgreSQL on every redirect, clicks are buffered in memory and flushed periodically in batches. This removes synchronous database writes from the hot redirect path and improves throughput significantly.

### Local benchmark notes

I used `autocannon` to benchmark the redirect endpoint locally.

A representative redirect benchmark after the cache and batched click tracking changes was roughly:
- around **4k req/sec** average with a simpler setup
- around **6k req/sec** average with a more aggressive client benchmark setup

These results are for a local machine and depend heavily on:
- hardware
- benchmark settings
- concurrency/pipelining
- the fact that redirects return `302`, not `200`


### What I would do next with more time
- move click analytics to a more robust asynchronous pipeline
- batch database updates more aggressively
- consider Redis for hot redirect lookups / counters
- separate redirect-serving concerns from analytics persistence

## Load testing

From `apps/api`:

### Redirect benchmark

```bash
npm run load:redirect -- http://localhost:8080/00001
```

Replace `00001` with a real short code.

### Create benchmark

```bash
npm run load:create
```

## AI usage

AI tools were used during development, as allowed by the assessment.

I used **Cursor** as an implementation assistant for parts of the project, mainly to speed up coding, refactoring, and iteration once the structure and design choices were decided. I reviewed and adjusted the generated code as I built the project.

I will include the exported Cursor conversation log alongside the submission as requested.

## Notes

- Docker Compose is the intended way for a reviewer to run the app locally.
- The short code format is intentionally deterministic and currently starts with values like `00001`, `00002`, etc. for early rows. This is expected given the ID-to-base62 approach.
- Click counts are eventually consistent within a short interval because they are flushed in batches rather than written synchronously on every redirect.

