# PageTurn API Documentation

## Base URL
```
http://localhost:80
```

All protected endpoints require `Authorization: Bearer <token>` header obtained from `/api/auth/login`.

---

## Auth Service (port 8080)

### POST /api/auth/register
Register a new user.

**Body:**
```json
{ "email": "user@example.com", "password": "secret123", "name": "John Doe" }
```

**Response 200:**
```json
{ "token": "jwt...", "user": { "id": 1, "email": "user@example.com", "name": "John Doe" } }
```

---

### POST /api/auth/login
Authenticate and receive JWT.

**Body:**
```json
{ "email": "user@example.com", "password": "secret123" }
```

**Response 200:**
```json
{ "token": "jwt...", "user": { "id": 1, "email": "user@example.com", "name": "John Doe" } }
```

**Response 401:**
```json
{ "error": "Invalid credentials" }
```

---

### GET /api/auth/validate *(internal only)*
Internal endpoint used by Nginx `auth_request`. Verifies JWT and returns `X-User-Id` header.

**Headers:** `Authorization: Bearer <token>`

**Response 200:** `{ "valid": true }`

**Response 401:** `{ "error": "Invalid token" }`

---

## User Service (port 8081)

All endpoints require authentication.

### GET /api/users/profile
Get authenticated user's profile.

**Response 200:**
```json
{ "id": 1, "userId": 1, "fullName": "John Doe", "address": "123 Main St", "phone": "555-0100" }
```

**Response 404:** `{ "error": "Profile not found" }`

---

### PUT /api/users/profile
Create or update authenticated user's profile.

**Body:**
```json
{ "fullName": "John Doe", "address": "123 Main St", "phone": "555-0100" }
```

**Response 200:**
```json
{ "id": 1, "userId": 1, "fullName": "John Doe", "address": "123 Main St", "phone": "555-0100" }
```

### DELETE /api/users/profile
Delete authenticated user's profile.

**Response 200:** `{ "deleted": true }`

---

## Order Service (port 8082)

All endpoints require authentication. `X-User-Id` is forwarded by the API Gateway.

### POST /api/orders
Create a new order. Publishes a message to RabbitMQ `order_exchange`.

**Body:**
```json
{ "productId": 1, "quantity": 2 }
```

**Response 201:**
```json
{ "id": 1, "userId": 1, "productId": 1, "quantity": 2, "total": "39.98", "status": "pending" }
```

---

### GET /api/orders
List authenticated user's orders.

**Response 200:**
```json
[
  { "id": 1, "userId": 1, "productId": 1, "quantity": 2, "total": "39.98", "status": "pending" }
]
```

---

### GET /api/orders/:id
Get a single order by ID (must belong to authenticated user).

**Response 200:**
```json
{ "id": 1, "userId": 1, "productId": 1, "quantity": 2, "total": "39.98", "status": "pending" }
```

**Response 404:** `{ "error": "Order not found" }`

---

## Product Service (port 8083)

Public endpoints (no authentication).

### GET /api/products
List all products.

**Response 200:**
```json
[
  { "id": 1, "title": "The Great Gatsby", "author": "F. Scott Fitzgerald", "price": "19.99", "stock": 10 }
]
```

---

### GET /api/products/:id
Get a single product.

**Response 200:**
```json
{ "id": 1, "title": "The Great Gatsby", "author": "F. Scott Fitzgerald", "price": "19.99", "stock": 10 }
```

**Response 404:** `{ "error": "Product not found" }`

---

### POST /api/products
Create a new product.

**Body:**
```json
{ "title": "The Great Gatsby", "author": "F. Scott Fitzgerald", "price": 19.99, "stock": 10 }
```

**Response 201:**
```json
{ "id": 1, "title": "The Great Gatsby", "author": "F. Scott Fitzgerald", "price": "19.99", "stock": 10 }
```

---

### PUT /api/products/:id
Update a product.

**Body:**
```json
{ "title": "The Great Gatsby", "price": 14.99, "stock": 5 }
```

**Response 200:**
```json
{ "id": 1, "title": "The Great Gatsby", "author": "F. Scott Fitzgerald", "price": "14.99", "stock": 5 }
```

---

### DELETE /api/products/:id
Delete a product.

**Response 200:** `{ "deleted": true }`

---

## Email Service (port 8084)

No HTTP endpoints. Listens on RabbitMQ `email_notification_queue` bound to `order_exchange`.

### GET /health
Health check.

**Response 200:** `{ "status": "ok" }`

---

## RabbitMQ Message Format

Published to `order_exchange` (fanout) after order creation.

```json
{
  "orderId": 1,
  "userId": 1,
  "productId": 1,
  "quantity": 2,
  "total": 39.98
}
```

| Queue | Consumer | Action |
|---|---|---|
| `product_stock_queue` | Product Service | Checks stock, decrements if available |
| `email_notification_queue` | Email Service | Logs to console, inserts into `emails` table |
