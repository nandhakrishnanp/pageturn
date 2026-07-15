# Distributed Tracing

PageTurn uses **OpenTelemetry** for distributed tracing with **Jaeger** as the trace backend. Every HTTP request, database query, and RabbitMQ message is captured in a unified trace across all microservices.

## Architecture

```
┌──────────────┐
│   Client     │
└──────┬───────┘
       │ HTTP
       ▼
┌──────────────────────────────────────┐
│         Nginx API Gateway            │
│                                      │
│  map $http_traceparent $w3c_traceparent {
│    ~^00-[a-f0-9]{32}-[a-f0-9]{16}-[a-f0-9]{2}$  $http_traceparent;  # preserve
│    default "00-$request_id$request_id-0000000000000000-00";           # generate
│  }                                      │
│  proxy_set_header traceparent $w3c_traceparent;  │
│  proxy_set_header X-Trace-Id $request_id;        │
└──────────┬───────────────────────────┘
           │ traceparent header
           ▼
┌─────────────────┐     ┌──────────────────────┐
│  Node.js Service │     │    Jaeger             │
│                  │     │                       │
│  ┌───────────┐   │     │  ┌─────────────────┐  │
│  │ tracing.js │   │     │  │ OTLP HTTP       │  │
│  │ (SDK)     │──┼─────┼─▶│ receiver         │  │
│  └───────────┘   │     │  │ port 4318        │  │
│                  │     │  └────────┬────────┘  │
│  Auto-           │     │           │           │
│  instrumented:   │     │  ┌────────▼────────┐  │
│  ├ express       │     │  │  Storage + UI   │  │
│  ├ http          │     │  │  port 16686     │  │
│  ├ pg            │     │  └─────────────────┘  │
│  ├ amqplib       │     └──────────────────────┘
│  └ fs            │
└─────────────────┘
```

## How It Works

### 1. Trace ID Generation (Nginx Edge)

When a request arrives with no `traceparent` header, Nginx generates one:

```
traceparent: 00-<32-hex-trace-id>-<16-hex-span-id>-00
```

- **Trace ID:** `$request_id$request_id` — two copies of Nginx's built-in 16-byte random ID form the required 32-byte hex string
- **Span ID:** `0000000000000000` — a placeholder (the first service creates the real root span)
- **Version:** `00` — W3C Trace Context version
- **Trace flags:** `00` — not sampled (the SDK decides sampling)

If the client already sends a valid `traceparent`, Nginx preserves it unchanged.

### 2. SDK Bootstrap (`tracing.js`)

Each service imports `./tracing.js` as its **very first import**:

```js
import './tracing.js';  // must be first — hooks modules before they load
import express from 'express';
// ...
```

The module initializes the OpenTelemetry `NodeSDK`:

```js
import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { Resource } from '@opentelemetry/resources';
import { SEMRESATTRS_SERVICE_NAME } from '@opentelemetry/semantic-conventions';

const sdk = new NodeSDK({
  resource: new Resource({
    [SEMRESATTRS_SERVICE_NAME]: process.env.OTEL_SERVICE_NAME || 'unknown',
  }),
  traceExporter: new OTLPTraceExporter({
    url: `${process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://jaeger:4318'}/v1/traces`,
  }),
  instrumentations: [getNodeAutoInstrumentations()],
});

sdk.start();
```

### 3. Context Propagation

When a span is created, the trace context (`trace-id`, `parent-span-id`) flows across service boundaries:

| Boundary | Mechanism | Instrumentation |
|---|---|---|
| HTTP → Service | `traceparent` header | `@opentelemetry/instrumentation-http` |
| Express Route | Incoming request | `@opentelemetry/instrumentation-express` |
| DB Query | pg client.query() | `@opentelemetry/instrumentation-pg` |
| RabbitMQ Publish | message.properties.headers | `@opentelemetry/instrumentation-amqplib` |
| RabbitMQ Consume | message.properties.headers | `@opentelemetry/instrumentation-amqplib` |

### 4. Span Export

The `OTLPTraceExporter` batches spans and sends them via HTTP to `http://jaeger:4318/v1/traces`. The default batch interval is 5 seconds. Spans are sent as JSON payloads conforming to the OTLP protocol.

## What Gets Traced

### HTTP Server Spans (express + http)
```
POST /api/auth/login
├── http.method=POST
├── http.target=/api/auth/login
├── http.status_code=200
├── http.url=http://auth-service:8080/api/auth/login
├── net.peer.ip=::ffff:172.19.0.11
└── duration=482ms
```

### Database Spans (pg)
```
pg-pool.connect
├── db.system=postgresql
├── db.name=auth_db
├── db.user=root
├── net.peer.name=postgres_shared
└── net.peer.port=5432
```

### RabbitMQ Spans (amqplib)
```
order_exchange publish
├── messaging.system=rabbitmq
├── messaging.destination=order_exchange
├── messaging.destination_kind=exchange
└── messaging.protocol=AMQP
```

### File System Spans (fs)
```
fs readFile
fs readFileSync
fs realpathSync
```

## Viewing Traces

Open the Jaeger UI at **http://localhost:16686**:

1. Select a **service** (e.g., `auth-service`) from the dropdown
2. Choose an **operation** (or leave as `all`)
3. Set a **time range** (e.g., last 15 minutes)
4. Click **Find Traces**
5. Click any trace to see the waterfall view

### Trace Waterfall Example

A complete order flow generates spans across 5 services:

```
Service          Span                                    Duration
────────────────────────────────────────────────────────────────
Nginx            (trace origin — generates traceparent)
auth-service     POST /api/auth/login                    482ms
└─ auth-service  pg-pool.connect                         2ms
order-service    POST /api/orders                         120ms
└─ order-service pg INSERT INTO orders                     5ms
└─ order-service order_exchange publish                   3ms
product-service  consume order.created                    85ms
└─ product-service pg UPDATE products SET stock            4ms
email-service    consume order.created                    62ms
└─ email-service  pg INSERT INTO emails                    3ms
└─ email-service  POST api.resend.com (email send)       450ms
```

## Configuration

| Env Variable | Default | Description |
|---|---|---|
| `OTEL_EXPORTER_OTLP_ENDPOINT` | `http://jaeger:4318` | Jaeger OTLP HTTP collector URL |
| `OTEL_SERVICE_NAME` | `unknown` | Service name shown in Jaeger UI |
| `OTEL_TRACES_SAMPLER` | `parentbased_always_on` | Sampling strategy |

All OpenTelemetry SDK environment variables are supported. See the [OpenTelemetry docs](https://opentelemetry.io/docs/languages/js/).

## OTEL Packages

Each service's `package.json` includes:

| Package | Version | Purpose |
|---|---|---|
| `@opentelemetry/sdk-node` | ^0.52.0 | Node.js SDK bootstrap |
| `@opentelemetry/auto-instrumentations-node` | ^0.44.0 | All auto-instrumentations in one package |
| `@opentelemetry/exporter-trace-otlp-http` | ^0.52.0 | OTLP HTTP trace exporter |
| `@opentelemetry/resources` | ^1.25.0 | Resource attributes (service name, etc.) |
| `@opentelemetry/semantic-conventions` | ^1.25.0 | Semantic convention constants |
