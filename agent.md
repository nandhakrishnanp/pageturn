# 📚 PageTurn: Microservices E-Commerce Book Store

A production-ready blueprint for an event-driven microservices application implementing centralized authentication, distributed database isolation, asynchronous message queuing, and distributed tracing.

---

## 🎯 Project Objective & Core Concepts

### Objective
The core objective of **PageTurn** is to build a highly scalable, fault-tolerant online book store using a microservices architecture. The system enables users to browse books, manage profiles, purchase inventory securely, and receive real-time email order confirmations.

### Core Architecture Concepts
* **Database per Service**: Zero database sharing to maintain strict domain boundaries and independent deployments.
* **Centralized Security Entrypoint**: Utilizing an API Gateway to handle rate-limiting and enforce unified token authentication boundaries.
* **Hybrid Communication Orchestration**: Combining synchronous HTTP REST for instant billing authorization with asynchronous Pub/Sub messaging for non-blocking fulfillment operations.
* **Distributed Observability**: Injecting tracing metrics across containerized boundary runtimes to easily profile distributed bottlenecks.

---

## 🏗️ Phase 1: Project Setup & Structure

Create the following file architecture on your host computer. Each service contains its own functional domain code and an isolated environment definition. Notice that the frontend application is kept in its own dedicated workspace folder, decoupled from backend microservices.

```text
pageturn-bookstore/
├── init-multiple-databases.sh
├── docker-compose.yml
├── nginx/
│   ├── Dockerfile
│   └── nginx.conf
├── frontend/
│   ├── Dockerfile
│   └── [source files]
├── auth-service/
│   ├── Dockerfile
│   └── [source files]
├── user-service/
│   ├── Dockerfile
│   └── [source files]
├── order-service/
│   ├── Dockerfile
│   └── [source files]
├── product-service/
│   ├── Dockerfile
│   └── [source files]
└── email-service/
    ├── Dockerfile
    └── [source files]
```

---

## 🗄️ Phase 2: Database Isolation Setup

To implement the **Database per Service** pattern without exhausting system RAM, create a shell initialization script. This provisions 5 logically isolated schemas inside a single Postgres container process.

### `init-multiple-databases.sh`
```bash
#!/bin/bash
set -e
set -u

function create_database() {
    local database=$1
    echo "  Creating database '$database'"
    psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
        CREATE DATABASE $database;
EOSQL
}

if [ -n "$POSTGRES_MULTIPLE_DATABASES" ]; then
    for db in $(echo $POSTGRES_MULTIPLE_DATABASES | tr ',' ' '); do
        create_database $db
    done
fi
```

---

## 🛡️ Phase 3: API Gateway & Traffic Control

Configure Nginx as the single entry point. It manages security boundaries, protects against traffic spikes with a rate limiter, and intercepts requests to forward token handshakes.

### `nginx/nginx.conf`
```nginx
events { worker_connections 1024; }

http {
    # Rate Limiting: Max 10 requests per second per IP address
    limit_req_zone $binary_remote_addr zone=api_limit_zone:10m rate=10r/s;

    server {
        listen 80;

        # --- Frontend Web Application Routing ---
        location / {
            proxy_pass http://frontend-app:3000;
        }

        # --- Public Endpoints ---
        location /api/auth/login {
            limit_req zone=api_limit_zone burst=5 nodelay;
            proxy_pass http://auth-service:8080;
        }

        # --- Protected Endpoints (Token Verification Hooks) ---
        location /api/orders {
            auth_request /internal-auth-check;
            auth_request_set $user_id $upstream_http_x_user_id;
            proxy_set_header X-User-Id $user_id;

            proxy_pass http://order-service:8082;
        }

        location /api/users {
            auth_request /internal-auth-check;
            proxy_pass http://user-service:8081;
        }

        location /api/products {
            proxy_pass http://product-service:8083;
        }

        # --- Internal Auth Guard Verification Route ---
        location = /internal-auth-check {
            internal;
            proxy_pass http://auth-service:8080/api/auth/validate;
            proxy_pass_request_body off;
            proxy_set_header Content-Length "";
        }
    }
}
```

### `nginx/Dockerfile`
```dockerfile
FROM nginx:alpine
COPY nginx.conf /etc/nginx/nginx.conf
```

---

## 📦 Phase 4: Message Queue Engine (RabbitMQ)

Services interact asynchronously via an exchange topology to ensure decoupled messaging execution. 

### Pub/Sub Messaging Pattern
1. **Order Service (Publisher)**: Emits a `JSON` string payload to a target exchange when a book payment clears:
   ```json
   { "orderId": "ord_99", "userId": "usr_12", "amount": 49.99 }
   ```
2. **RabbitMQ Broker**: Evaluates routing rules and clones the message into connected listener structures.
3. **Email Service (Subscriber)**: Extracts the data payload from its private tracking queue to cleanly trigger bookstore notifications without degrading upstream user interactions.

---

## 📡 Phase 5: Observability Core (OpenTelemetry & Jaeger)

To achieve deep distributed trace visibility across disparate asynchronous runtimes, services emit metrics through an OpenTelemetry collector channel.

### Context Trace Propagation Chain
```text
[Frontend Application Request]
       │  (Initiates purchase user action)
       ▼
[API Gateway / Nginx]
       │  (Forwards headers)
       ▼
[Order Service Microservice]
       │  (Injects traceparent meta: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01)
       ▼
[RabbitMQ Queue Broker Message Envelope]
       │  (Carries context fields natively)
       ▼
[Email Service Background Worker]
          (Extracts tracking token to cleanly bind execution timelines)
```

---

## 🏛️ Phase 6: Core Orchestration Blueprint (`docker-compose.yml`)

This orchestrator ties your networks, frontend, persistence nodes, brokers, and telemetry backends into a unified private container environment.

```yaml
version: '3.8'

services:
  # Shared Multi-Tenant Database
  postgres_shared:
    image: postgres:16-alpine
    container_name: ms_postgres
    environment:
      POSTGRES_USER: root
      POSTGRES_PASSWORD: secret_password
      POSTGRES_DB: default_db
      POSTGRES_MULTIPLE_DATABASES: auth_db,user_db,order_db,product_db,email_db
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./init-multiple-databases.sh:/docker-entrypoint-initdb.d/init-multiple-databases.sh
    ports:
      - "5432:5432"

  # Async Message Broker
  rabbitmq:
    image: rabbitmq:3-management-alpine
    container_name: ms_rabbitmq
    ports:
      - "5672:5672"   # Native AMQP communication interface
      - "15672:15672" # Web Management Console UI (guest / guest)

  # Distributed Tracing Dashboard Backend
  jaeger:
    image: jaegertracing/all-in-one:latest
    container_name: ms_jaeger
    ports:
      - "16686:16686" # Web User Interface Diagnostic Dashboard
      - "4317:4317"   # OpenTelemetry Native OTLP gRPC endpoint 
      - "4318:4318"   # OpenTelemetry Native OTLP HTTP endpoint

  # Central Reverse Proxy Gateway
  api-gateway:
    build: ./nginx
    ports:
      - "80:80"
    depends_on:
      - frontend-app
      - auth-service
      - order-service

  # Frontend Web Client application
  frontend-app:
    build: ./frontend
    environment:
      - NODE_ENV=production
    # The application port matches what Nginx forwards internally

  # Microservices Configurations
  auth-service:
    build: ./auth-service
    environment:
      - DB_HOST=postgres_shared
      - DB_NAME=auth_db
      - OTEL_EXPORTER_OTLP_ENDPOINT=http://jaeger:4318
      - OTEL_SERVICE_NAME=auth-service
    depends_on:
      - postgres_shared

  order-service:
    build: ./order-service
    environment:
      - DB_HOST=postgres_shared
      - DB_NAME=order_db
      - RABBITMQ_HOST=rabbitmq
      - OTEL_EXPORTER_OTLP_ENDPOINT=http://jaeger:4318
      - OTEL_SERVICE_NAME=order-service
    depends_on:
      - rabbitmq
      - postgres_shared

volumes:
  postgres_data:
```

---

## 🚀 Execution & Verification Checks

1. **Boot Environment Cluster**: Execute within project workspace root:
   ```bash
   docker-compose up --build -d
   ```
2. **Inspect Infrastructure Interfaces**:
   * UI Home and Gateway Entrypoint: [http://localhost:80](http://localhost:80)
   * Queue Management UI: [http://localhost:15672](http://localhost:15672) *(Credentials: guest / guest)*
   * Distributed Trace System: [http://localhost:16686](http://localhost:16686)
3. **Trace System Behavior**: Fire a book transaction query downstream via your frontend client dashboard. Open your Jaeger dashboard browser interface, select `order-service` via the system search panel, and trace the workflow as it creates a database transaction, routes across your asynchronous message queue, and triggers the background consumer!
