<div align="center">
  <img src="https://png.pngtree.com/png-clipart/20240619/original/pngtree-open-book-logo-png-image_15366757.png" alt="PageTurn Logo" width="120" height="120">
  <h1>PageTurn</h1>
  <p><em>Microservices Bookstore</em></p>
</div>

A warm, cozy-themed e-commerce bookstore built with a microservices architecture. Each service owns its own PostgreSQL database, communicates asynchronously via RabbitMQ, and is fronted by an Nginx API gateway.

## Architecture

```
                    ┌─────────────┐
                    │   Nginx     │  (port 80 — gateway, auth guard, rate limiting)
                    │  API Proxy  │
                    └──────┬──────┘
         ┌─────────────────┼──────────────────┐
         ▼                 ▼                  ▼
   ┌──────────┐    ┌──────────────┐    ┌──────────────┐
   │ Frontend │    │ Auth Service │    │ User Service │
   │ (nginx)  │    │  (port 8080) │    │  (port 8081) │
   └──────────┘    └──┬───────────┘    └──┬───────────┘
                      │                   │
                 ┌────▼──────────────┐    │
                 │   Order Service   │    │
                 │   (port 8082)     │    │
                 └────┬──────────────┘    │
                      │                   │
                 ┌────▼────┐        ┌────▼────┐
                 │ RabbitMQ│        │PostgreSQL│
                 │  Fanout  │        │ (shared)│
                 └────┬────┘        └─────────┘
                      │
          ┌───────────┼───────────┐
          ▼           ▼           ▼
   ┌──────────┐ ┌──────────┐ ┌──────────┐
   │ Product  │ │  Email   │ │  Jaeger  │
   │ Service  │ │ Service  │ │Tracing   │
   │(8083)    │ │(8084)    │ │(16686)   │
   └──────────┘ └──────────┘ └──────────┘
```

## Services

| Service | Tech | DB | Description |
|---|---|---|---|
| **API Gateway** | Nginx | — | Routes, auth guard, rate limiting |
| **Frontend** | Vanilla HTML/CSS/JS | — | SPA with hash routing, warm bookstore theme |
| **Auth Service** | Node.js + Express + JWT | `auth_db` | Register, login, token validation |
| **User Service** | Node.js + Express | `user_db` | Profile CRUD |
| **Order Service** | Node.js + Express + RabbitMQ | `order_db` | Order creation, publishes to fanout exchange |
| **Product Service** | Node.js + Express + RabbitMQ | `product_db` | Product CRUD, stock consumer |
| **Email Service** | Node.js + Express + RabbitMQ + Resend | `email_db` | Email notifications consumer |
| **Jaeger** | OpenTelemetry | — | Distributed tracing UI on port 16686 |

## Quick Start

```bash
# Clone and start all services
git clone https://github.com/nandhakrishnanp/pageturn.git
cd pageturn
docker-compose up -d

# Seed demo books
curl -X POST http://localhost/api/products/seed

# Open the frontend
open http://localhost
```

## API

Full API documentation: [docs/api-doc.md](docs/api-doc.md)

| Endpoint | Auth | Description |
|---|---|---|
| `POST /api/auth/register` | — | Register user |
| `POST /api/auth/login` | — | Login, receive JWT |
| `GET /api/users/profile` | ✓ | Get profile |
| `PUT /api/users/profile` | ✓ | Upsert profile |
| `DELETE /api/users/profile` | ✓ | Delete profile |
| `GET /api/products` | — | List products |
| `GET /api/products/:id` | — | Get product |
| `POST /api/products/seed` | — | Seed demo books |
| `POST /api/orders` | ✓ | Create order |
| `GET /api/orders` | ✓ | List my orders |
| `GET /api/orders/:id` | ✓ | Get order detail |

## Tech Stack

- **Runtime:** Node.js 20 LTS (Alpine)
- **Framework:** Express.js (plain JS)
- **ORM:** Drizzle ORM
- **Database:** PostgreSQL 16 (per service)
- **Message broker:** RabbitMQ (fanout exchange)
- **Gateway:** Nginx (with auth subrequest)
- **Auth:** JWT + bcrypt
- **Email:** Resend SDK
- **Tracing:** OpenTelemetry + Jaeger
- **Frontend:** Vanilla HTML/CSS/JS SPA
