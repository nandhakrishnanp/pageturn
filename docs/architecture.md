# Architecture

PageTurn is a microservices-based e-commerce bookstore. Each service is independently deployable, owns its own PostgreSQL database, and communicates with other services through a central message broker (RabbitMQ). An Nginx API gateway handles routing, authentication, rate limiting, and trace ID generation.

## System Diagram

```
                         ┌─────────────┐
                         │   Clients   │
                         │(Browser/CLI)│
                         └──────┬──────┘
                                │ :80
                                ▼
┌──────────────────────────────────────────────────┐
│                 Nginx API Gateway                  │
│  ┌──────────────────────────────────────────────┐  │
│  │  / ──────────────▶ frontend-app (static SPA) │  │
│  │  /api/auth/* ─────▶ auth-service:8080        │  │
│  │  /api/users/* ────▶ user-service:8081        │  │
│  │  /api/orders/* ────▶ order-service:8082       │  │
│  │  /api/products/* ──▶ product-service:8083     │  │
│  └──────────────────────────────────────────────┘  │
│  Features: auth subrequest, rate limiting, W3C     │
│  traceparent generation, CORS                      │
└──────────────────────────────────────────────────┘
     │          │          │          │
     ▼          ▼          ▼          ▼
┌────────┐ ┌────────┐ ┌────────┐ ┌──────────┐
│ Auth   │ │ User   │ │ Order  │ │ Product  │
│ Service│ │ Service│ │ Service│ │ Service  │
│ :8080  │ │ :8081  │ │ :8082  │ │ :8083    │
└───┬────┘ └───┬────┘ └───┬────┘ └────┬─────┘
    │          │          │           │
    │          │          │           │
    ▼          ▼          ▼           ▼
┌──────────────────────────────────────────────┐
│         PostgreSQL 16 (Shared Instance)       │
│  ┌─────────┐ ┌────────┐ ┌────────┐ ┌───────┐ │
│  │ auth_db  │ │ user_db│ │order_db│ │prod_db│ │
│  └─────────┘ └────────┘ └────────┘ └───────┘ │
└──────────────────────────────────────────────┘
                          │
                    ┌─────┴─────┐
                    │ RabbitMQ  │
                    │ Fanout    │
                    │ Exchange  │
                    └─────┬─────┘
                          │
              ┌───────────┼───────────┐
              ▼           ▼           ▼
        ┌──────────┐ ┌──────────┐ ┌──────────┐
        │ Product  │ │  Email   │ │  Jaeger   │
        │ Stock    │ │  Notif.  │ │  Tracing  │
        │ Consumer │ │ Consumer │ │  UI:16686 │
        └──────────┘ └──────────┘ └──────────┘
```

## Services

### 1. API Gateway (Nginx)
- **Port:** 80
- **Role:** Entry point for all traffic
- **Responsibilities:**
  - Routes requests to the appropriate backend service
  - Authenticates protected routes via `auth_request` subrequest to auth-service
  - Rate-limits login attempts (10 req/s, burst 5)
  - Generates W3C `traceparent` header for distributed tracing
  - Sets `X-User-Id` header on authenticated requests
- **Config:** `nginx/nginx.conf`

### 2. Frontend (Nginx static server)
- **Port:** 3000
- **Role:** Serves the SPA
- **Stack:** Vanilla HTML, CSS (warm bookstore theme), JavaScript (hash-routing SPA)
- **Auth:** JWT stored in `localStorage`, sent as `Authorization: Bearer` header
- **Routing:** Hash-based (`#products`, `#login`, `#order/:id`, etc.)
- **Design:** Warm brown/cream/gold palette, serif headings, responsive grid

### 3. Auth Service (Node.js + Express)
- **Port:** 8080
- **DB:** `auth_db`
- **Endpoints:**
  - `POST /api/auth/register` — creates user, returns JWT
  - `POST /api/auth/login` — validates credentials, returns JWT
  - `GET /api/auth/validate` — internal endpoint for Nginx auth subrequest
- **Auth:** JWT (24h expiry) + bcrypt password hashing
- **Schema:** `users(id, email, password_hash, name, created_at)`

### 4. User Service (Node.js + Express)
- **Port:** 8081
- **DB:** `user_db`
- **Endpoints:**
  - `GET /api/users/profile` — get authenticated user's profile
  - `PUT /api/users/profile` — create or update profile
  - `DELETE /api/users/profile` — delete profile
- **Schema:** `profiles(id, user_id, full_name, address, phone, created_at)`

### 5. Order Service (Node.js + Express)
- **Port:** 8082
- **DB:** `order_db`
- **Endpoints:**
  - `POST /api/orders` — create order, publish to RabbitMQ
  - `GET /api/orders` — list user's orders
  - `GET /api/orders/:id` — get order detail
- **Messaging:** Publishes to `order_exchange` (fanout)
- **Schema:** `orders(id, user_id, product_id, quantity, total, status, created_at)`

### 6. Product Service (Node.js + Express)
- **Port:** 8083
- **DB:** `product_db`
- **Endpoints:**
  - `GET /api/products` — list all products
  - `GET /api/products/:id` — get single product
  - `POST /api/products` — create product
  - `PUT /api/products/:id` — update product
  - `DELETE /api/products/:id` — delete product
  - `POST /api/products/seed` — seed 10 demo books with OpenLibrary cover images
- **Consumer:** Subscribes to `product_stock_queue` bound to `order_exchange` — decrements stock on order
- **Schema:** `products(id, title, author, price, stock, isbn, cover_image, created_at)`

### 7. Email Service (Node.js + Express)
- **Port:** 8084
- **DB:** `email_db`
- **Consumer:** Subscribes to `email_notification_queue` bound to `order_exchange`
- **Email Provider:** Resend SDK
- **Schema:** `emails(id, order_id, recipient, status, resend_id, body, created_at)`

### 8. RabbitMQ (Message Broker)
- **Port:** 5672 (AMQP), 15672 (Management UI)
- **Exchange:** `order_exchange` (fanout)
- **Queues:**
  - `product_stock_queue` → consumed by Product Service
  - `email_notification_queue` → consumed by Email Service
- **Behavior:** When an order is created, the Order Service publishes a message. Both consumers receive it simultaneously (fanout pattern).

### 9. Jaeger (Distributed Tracing)
- **Port:** 16686 (UI), 4318 (OTLP HTTP), 4317 (OTLP gRPC)
- **Role:** Collects and visualizes distributed traces from all services
- **Integration:** Auto-instrumentation via OpenTelemetry Node.js SDK

## Database Strategy

All services share a single PostgreSQL instance but each has its own database:

```
postgres_shared:5432
├── auth_db      (auth service)
├── user_db      (user service)
├── order_db     (order service)
├── product_db   (product service)
└── email_db     (email service)
```

Databases are created on first startup by `init-multiple-databases.sh`. Tables are synced by each service's `db.js` via Drizzle ORM's `CREATE TABLE IF NOT EXISTS` on startup.

## Request Flow Example

### Browse Books (unauthenticated)
```
Browser ──GET /api/products──▶ Nginx ──▶ Product Service ──SELECT──▶ product_db
                                                                     │
                                                      Response (JSON array of products)
```

### Buy a Book (authenticated)
```
Browser ──POST /api/orders──▶ Nginx
                               │
                          auth_request ──▶ Auth Service (validate JWT)
                               │
                               ├──▶ Order Service ──INSERT──▶ order_db
                               │       │
                               │       └──publish──▶ RabbitMQ (order_exchange)
                               │                       │
                               │             ┌─────────┼─────────┐
                               │             ▼         ▼         ▼
                               │       Product Service  Email Service
                               │       (decrement stock) (send email)
                               │
                               └──Response──▶ Browser
```

## Security

- **Passwords:** bcrypt (10 salt rounds)
- **Tokens:** JWT with 24h expiry
- **Auth guard:** Nginx `auth_request` / internal subrequest — token validated on every protected route call
- **Rate limiting:** Login endpoint limited to 10 requests/second with burst of 5
- **Secrets:** JWT secret via environment variable; Resend API key via `.env` file (excluded from git)

## Tracing

See [tracing.md](tracing.md) for detailed documentation on the OpenTelemetry + Jaeger setup.
