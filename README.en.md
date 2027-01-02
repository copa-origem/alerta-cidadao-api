<h1 align="center">Alerta Cidadão · API</h1>

<p align="center">
  City problems on a map, checked by the people who use it.
</p>

<p align="center">
  <a href="README.md">Português</a> · <strong>English</strong> · <a href="https://alerta-cidadao.rafaelrangelalmeida.com/">Site</a> · <a href="https://api-alerta.rafaelrangelalmeida.com/api">Swagger</a> · <a href="https://github.com/copa-origem/alerta-cidadao-web/blob/main/README.en.md">Web code</a>
</p>

<p align="center">
  <img alt="NestJS" src="https://img.shields.io/badge/NestJS-E0234E?logo=nestjs&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white">
  <img alt="Prisma" src="https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white">
  <img alt="RabbitMQ" src="https://img.shields.io/badge/RabbitMQ-FF6600?logo=rabbitmq&logoColor=white">
  <img alt="Redis" src="https://img.shields.io/badge/Redis-FF4438?logo=redis&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white">
</p>

![Map of Salvador in Alerta Cidadão, with four reports pinned](https://raw.githubusercontent.com/copa-origem/alerta-cidadao-web/main/public/map.jpg)

Potholes, dead streetlights, piled-up trash: someone pins it on the map, and other people confirm or deny it. When three say the problem isn't there, the report goes away.

This API handles reports, votes, live updates and PDF exports. It started on Express and Firebase, and was rewritten in NestJS and PostgreSQL. Sign-in still uses Firebase.

## Architecture

```mermaid
flowchart LR
    W["Site · Next.js"] -->|HTTPS and WebSocket| C["Caddy"]
    C --> A["API · NestJS"]
    A --> DB[("PostgreSQL")]
    A -->|cache| R[("Redis")]
    A <-->|PDF exports| Q[["RabbitMQ"]]
    A -->|photos| CL["Cloudinary"]
    A -.->|verifies the token| F["Firebase Auth"]
```

The stack runs on Docker Compose on a VPS. Only Caddy receives outside traffic.

## How it works

### Voting

1. The API checks whether the person has already voted on that problem.
2. The vote, the count and the possible hiding happen in one transaction.
3. On the third "not there", the problem is deleted, and the map updates for everyone connected.

### PDF export

```mermaid
sequenceDiagram
    participant S as Site
    participant A as API
    participant Q as RabbitMQ
    S->>A: POST /reports/export
    A->>Q: queues the request
    A-->>S: 202 Accepted
    Q->>A: delivers the request
    A->>A: generates the PDF
    A-->>S: report_ready or report_failed (WebSocket)
```

## Decisions that could have gone another way

<details>
<summary><strong>One vote per person, enforced by the database</strong></summary>
<br>

Checking before writing is not enough: two simultaneous clicks would both get through. The guarantee is a unique key on user and problem, and the API translates the violation into `409 Conflict`.

</details>

<details>
<summary><strong>The PDF never holds up the request</strong></summary>
<br>

The request returns `202` right away and the work goes to the queue. The notice arrives over WebSocket, including when generation fails, so nobody is left waiting for nothing.

</details>

<details>
<summary><strong>Without Redis, the API keeps going</strong></summary>
<br>

The cache only speeds up reads. If Redis goes down, the API logs a warning and reads straight from PostgreSQL. Responses for signed-in users are never cached.

</details>

<details>
<summary><strong>A database error is not an "invalid token"</strong></summary>
<br>

Only Firebase verification returns `401`. A database failure shows up as a server error, instead of telling people to sign in again for no reason.

</details>

## Running it

You need Node 24, Docker, a [Cloudinary](https://cloudinary.com) account and a [Firebase](https://firebase.google.com) project.

```bash
git clone https://github.com/copa-origem/alerta-cidadao-api.git
cd alerta-cidadao-api
npm install
```

Create the `.env` file:

```env
DB_USER=postgres
DB_PASS=postgres
DB_NAME=alerta_cidadao
DATABASE_URL=postgresql://postgres:postgres@localhost:5433/alerta_cidadao
RABBITMQ_URL=amqp://user:password@localhost:5672
REDIS_HOST=localhost
REDIS_PORT=6379
CLOUDINARY_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Fill in the Cloudinary values and save the Firebase service account key as `firebase-config.json` in the project root. Then:

```bash
docker compose up -d
npx prisma migrate dev
npx prisma db seed
npm run start:dev
```

Swagger opens at http://localhost:3000/api.

> [!WARNING]
> The seed deletes the categories before recreating them. Run it only the first time.

| Command | What it does |
|---|---|
| `npm test` | Unit tests |
| `npm run test:e2e` | E2E tests, with the infrastructure running |
| `npm run test:cov` | Coverage |

## Deployment

GitHub Actions runs the build, the tests and the Docker image on every PR. When CI passes on `main`, the VPS deploy happens on its own. The steps are in [`deploy/README.md`](deploy/README.md).

## What this does not solve

- The PDF is not stored. Anyone who closes the page before the notice has to request it again.
- An export includes at most the 100 most recent reports matching the filter.
- Three votes hide a report without deleting it. There is no moderation screen yet: restoring one means clearing `hiddenAt` and resetting `votesNotExistsCount` in the database.

## Author

**Rafael Rangel** · [Portfolio](https://portifolio.rafaelrangelalmeida.com/en/#alerta) · [LinkedIn](https://www.linkedin.com/in/rafael-rangel1/) · [GitHub](https://github.com/Rafael19722)
