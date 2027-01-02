<h1 align="center">Alerta Cidadão · API</h1>

<p align="center">
  Problemas da cidade no mapa, conferidos por quem usa.
</p>

<p align="center">
  <strong>Português</strong> · <a href="README.en.md">English</a> · <a href="https://alerta-cidadao.rafaelrangelalmeida.com/">Site</a> · <a href="https://api-alerta.rafaelrangelalmeida.com/api">Swagger</a> · <a href="https://github.com/copa-origem/alerta-cidadao-web">Código do site</a>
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

![Mapa de Salvador no Alerta Cidadão, com quatro ocorrências marcadas](https://raw.githubusercontent.com/copa-origem/alerta-cidadao-web/main/public/map.jpg)

Buraco, poste apagado, lixo acumulado: a pessoa marca no mapa, e outras confirmam ou desmentem. Quando três dizem que o problema não existe, o alerta some.

Esta API cuida das ocorrências, dos votos, dos avisos ao vivo e dos relatórios em PDF. Ela começou em Express e Firebase, e foi reescrita em NestJS e PostgreSQL. O login continua no Firebase.

## Arquitetura

```mermaid
flowchart LR
    W["Site · Next.js"] -->|HTTPS e WebSocket| C["Caddy"]
    C --> A["API · NestJS"]
    A --> DB[("PostgreSQL")]
    A -->|cache| R[("Redis")]
    A <-->|relatórios| Q[["RabbitMQ"]]
    A -->|fotos| CL["Cloudinary"]
    A -.->|valida o token| F["Firebase Auth"]
```

A stack roda em Docker Compose numa VPS. Só o Caddy recebe tráfego de fora.

## Como funciona

### O voto

1. A API confere se a pessoa já votou naquele problema.
2. O voto, a contagem e a possível ocultação acontecem na mesma transação.
3. No terceiro "não existe", o problema é apagado, e o mapa de quem está conectado se atualiza.

### O relatório

```mermaid
sequenceDiagram
    participant S as Site
    participant A as API
    participant Q as RabbitMQ
    S->>A: POST /reports/export
    A->>Q: enfileira o pedido
    A-->>S: 202 Accepted
    Q->>A: entrega o pedido
    A->>A: gera o PDF
    A-->>S: report_ready ou report_failed (WebSocket)
```

## Decisões que podiam ter sido outras

<details>
<summary><strong>Um voto por pessoa, garantido no banco</strong></summary>
<br>

Conferir antes de gravar não basta: dois cliques ao mesmo tempo passariam os dois. Quem garante é a chave única de usuário e problema, e a API traduz a violação para `409 Conflict`.

</details>

<details>
<summary><strong>O PDF não segura a requisição</strong></summary>
<br>

O pedido responde `202` na hora e o trabalho vai para a fila. O aviso chega por WebSocket, inclusive quando a geração falha, para ninguém ficar esperando à toa.

</details>

<details>
<summary><strong>Sem Redis, a API continua</strong></summary>
<br>

O cache só acelera a leitura. Se o Redis cai, a API registra o aviso e busca direto no PostgreSQL. Respostas de usuário logado nunca entram no cache.

</details>

<details>
<summary><strong>Erro do banco não vira "token inválido"</strong></summary>
<br>

Só a validação do Firebase responde `401`. Uma falha no banco aparece como erro do servidor, em vez de mandar a pessoa entrar de novo sem motivo.

</details>

## Como rodar

Você precisa de Node 24, Docker, uma conta no [Cloudinary](https://cloudinary.com) e um projeto no [Firebase](https://firebase.google.com).

```bash
git clone https://github.com/copa-origem/alerta-cidadao-api.git
cd alerta-cidadao-api
npm install
```

Crie o `.env`:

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

Preencha os dados do Cloudinary e salve a chave da conta de serviço do Firebase como `firebase-config.json`, na raiz do projeto. Depois:

```bash
docker compose up -d
npx prisma migrate dev
npx prisma db seed
npm run start:dev
```

O Swagger abre em http://localhost:3000/api.

> [!WARNING]
> O seed apaga as categorias antes de recriá-las. Rode só na primeira vez.

| Comando | O que faz |
|---|---|
| `npm test` | Testes unitários |
| `npm run test:e2e` | Testes e2e, com a infraestrutura no ar |
| `npm run test:cov` | Cobertura |

## Deploy

O GitHub Actions roda o build, os testes e a imagem Docker em cada PR. Quando o CI passa na `main`, o deploy na VPS sai sozinho. O passo a passo está em [`deploy/README.md`](deploy/README.md).

## O que isso não resolve

- O PDF não fica guardado. Quem fecha a página antes do aviso precisa pedir de novo.
- O relatório traz no máximo as 100 ocorrências mais recentes do filtro.
- Três votos ocultam um alerta, sem apagá-lo. Ainda não há tela de moderação: para restaurar, é preciso limpar `hiddenAt` e zerar `votesNotExistsCount` no banco.

## Autor

**Rafael Rangel** · [Portfólio](https://portifolio.rafaelrangelalmeida.com/#alerta) · [LinkedIn](https://www.linkedin.com/in/rafael-rangel1/) · [GitHub](https://github.com/Rafael19722)
