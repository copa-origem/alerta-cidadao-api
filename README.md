# 🚀 Alerta Cidadão API (Core Service)

![NestJS](https://img.shields.io/badge/nestjs-%23E0234E.svg?style=for-the-badge&logo=nestjs&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/Rabbitmq-FF6600?style=for-the-badge&logo=rabbitmq&logoColor=white)
![Postgres](https://img.shields.io/badge/postgres-%23316192.svg?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/docker-%230db7ed.svg?style=for-the-badge&logo=docker&logoColor=white)
![Jest](https://img.shields.io/badge/-jest-%23C21325?style=for-the-badge&logo=jest&logoColor=white)

> The backend powerhouse behind the Alerta Cidadão platform, designed for high availability and event-driven processing.

---

## 🔗 Live Documentation & Access

🟢 **Live Swagger UI:** [https://api-alerta.rafaelrangelalmeida.com/api](https://api-alerta.rafaelrangelalmeida.com/api)  
*(Try the endpoints directly in your browser!)*

---

## 📖 Context: The Evolution

This project represents a significant architectural evolution. Originally built with **Express.js (MVP)**, this system has been completely re-engineered using **NestJS**.

The goal was to transition from a monolithic script to a **Enterprise-Grade Architecture**, leveraging:
- **Event-Driven Design** with RabbitMQ (to handle heavy background tasks).
- **Real-Time Communication** via WebSockets.
- **Relational Integrity** with PostgreSQL & Prisma.
- **Automated CI/CD Pipelines** for reliable deployments to a VPS.

## 🏗️ Architecture & Infrastructure

The system runs on a **Hostinger VPS** as a Docker Compose stack behind a shared Caddy reverse proxy. Setup steps are in [`deploy/README.md`](./deploy/README.md).

```mermaid
graph LR
    User((Usuário))
    
    subgraph Frontend_App ["Frontend (Vercel)"]
        Next["Next.js Client"]
    end

    subgraph Internet ["Internet / DNS"]
        Domain["api-alerta.rafaelrangelalmeida.com"]
    end

    subgraph VPS_Infra ["Hostinger VPS"]
        direction TB
        
        subgraph VM ["Docker Host (Linux)"]
            Caddy["Caddy (Reverse Proxy + SSL)"]
            
            subgraph Containers ["Docker Compose Cluster"]
                API["NestJS API"]
                DB[("PostgreSQL")]
                Rabbit[("RabbitMQ")]
                Redis[("Redis")]
            end
        end
    end
    
    %% CI/CD Flow
    GitHub["GitHub Repo"] -. "Actions CI/CD" .-> VM

    %% User Flow
    User -->|Acessa| Next
    
    %% Requests Flow
    Next -- "HTTPS" --> Domain
    User -- "WSS (WebSocket)" --> Domain
    
    %% Ingress Flow
    Domain -- "Port 443" --> Caddy
    
    %% Internal Docker Networking
    Caddy -- "Reverse Proxy :3000" --> API
    
    API <-->|"Prisma"| DB
    API <-->|"Events"| Rabbit
    API <-->|"Cache/WS"| Redis

    %% ESTILIZAÇÃO (High Contrast)
    %% Cores fortes com texto branco para leitura fácil
    
    %% Azul para o Core (API, Banco, Fila)
    classDef container fill:#2962ff,stroke:#0039cb,stroke-width:2px,color:#ffffff;
    
    %% Verde para Entrada/Segurança (Caddy)
    classDef gateway fill:#00c853,stroke:#009624,stroke-width:2px,color:#ffffff;
    
    %% Amarelo para o DNS (Destaque visual de conexão)
    classDef dns fill:#ffd600,stroke:#fbc02d,stroke-width:2px,color:#000000;
    
    %% Cinza Escuro para Externos (User, Git, Vercel)
    classDef external fill:#263238,stroke:#000000,stroke-width:2px,color:#ffffff;
    
    %% Fundo da Cloud mais neutro
    classDef cloud fill:#f5f5f5,stroke:#90a4ae,stroke-width:2px,stroke-dasharray: 5 5,color:#37474f;
    
    %% Aplicando as classes
    class API,DB,Rabbit,Redis container;
    class Caddy gateway;
    class Domain dns;
    class GitHub,Next,User external;
    class VPS_Infra,VM cloud;
```

## ✨ Key Engineering Features
- **Event-Driven Architecture:** Uses **RabbitMQ** to decouple PDF generation from the main API. The API returns 202 Accepted immediately, and the heavy processing happens in the background.  
- **Real-Time Feedback:** MOnce the background job is done, the server pushes the result to the client via **WebSockets**.  
- **Modular Design:** Strictly follows NestJS modular architecture (Controllers, Services, Guards, DTOs).  
- **Security:**  
  - **JWT Authentication** (Middleware integrated with Firebase Auth).  
  - **Data Validation** using class-validator and DTOs.  
  - **Rate Limiting** (Throttler) to prevent abuse.
- **Testing:**
  - Unit Tests (**Jest**) for business logic.
  - E2E Tests (**Supertest**) for critial endpoints.

## ☁️ DevOps Strategy
- **CI/CD:** GitHub Actions runs the tests and validates the Docker image. When CI passes on `main`, it triggers the deploy on the VPS via SSH.  
- **Docker:** Multi-stage builds (Alpine Linux) to minimize image size and RAM usage.    
- **Caddy:** Reverse proxy with automatic HTTPS (Let's Encrypt). It is the only entry point: no service of this stack publishes a port on the host.  

## 🛠️ Tech Stack

- **Framework:** [NestJS](https://nestjs.com/)
- **Message Broker:** RabbitMQ
- **Database:** PostgreSQL + Prisma ORM
- **Cache/WS Adapter:** Redis 
- **Hosting:** Hostinger VPS
- **Containerization:** Docker & Docker Compose

## 🚀 Getting Started

Follow these steps to run the complete stack locally (API + DB + RabbitMQ + Redis).

### Prerequisites

- Node.js (v18+)
- Docker & Docker Compose

### Installation

1. **Clone the repository**
  ```bash
  git clone https://github.com/copa-origem/alerta-cidadao-api.git
  cd alerta-cidadao-api
  ```

2. **Install dependencies**
  ```bash
  npm install
  ```

3. **Environment Setup**  
  Create a .env file in the root directory based on .env.example
  ```bash
  DATABASE_URL="postgresql://postgres:password@localhost:5432/mydb?schema=public"
  CLOUDINARY_NAME="your_cloudinary_name"
  CLOUDINARY_API_KEY="your_api_cloudinary_key"
  CLOUDINARY_API_SECRET="your_cloudinary_api_secret"
  # Default local RabbitMQ connection
  RABBITMQ_URL="amqp://guest:guest@localhost:5672"
  ```
> Note: You must place your firebase-config.json in the root folder for JWT Auth to work.

4. **Start Infrastructure (DB, Rabbit, Redis)**
  ```bash
  docker compose up -d
  ```

5. **Database Migration & Seeding**
  ```bash
  npx prisma migrate dev
  npx prisma db seed
  ```

6. **Run the Application**
  ```bash
  npm run start:dev
  ```
  Access Swagger at: http://localhost:3000/api

## 🧪 Running Tests  
To ensure everything is working correctly, run the test suites:
  ```bash
  # Unit tests
  npm run test

  # End-to-End tests
  npm run test:e2e

  # Test coverage
  npm run test:cov
  ```

## 👤 Author  
**Rafael Silva Rangel de Almeida**  
- Linkedin: https://www.linkedin.com/in/rafael-rangel1/  
- GitHub: @Rafael19722  
- Portfolio: https://rafaelrangel.vercel.app/  

*Made with 💜 and TypeScript.*
