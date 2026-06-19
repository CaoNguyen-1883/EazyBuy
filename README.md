# EazyBuy — Microservices E-Commerce Platform

Spring Boot 4.0.7 + Next.js 15 + PostgreSQL + Redis + VNPay + Cloudinary

---

## Architecture

```
                    ┌─────────────┐
                    │  Next.js 15  │  :3000
                    │  Frontend    │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ API Gateway │  :8089
                    └──┬──┬──┬──┬─┘
                       │  │  │  │
        ┌──────────────┼──┼──┼──┼──────────────┐
        │              │  │  │  │              │
   ┌────▼────┐  ┌──────▼──▼──▼──▼──────┐  ┌───▼────┐
   │ Eureka  │  │    Microservices     │  │ Cloud  │
   │ :8761   │  │ :8080 product-svc    │  │inary   │
   └─────────┘  │ :8081 identity-svc   │  └────────┘
                │ :8083 cart-svc        │
                │ :8084 order-svc       │
                │ :8085 payment-svc     │
                │ :8086 media-svc       │
                └──────────────────────┘
```

---

## Quick Start

### 1. Prerequisites

- Docker & Docker Compose
- Java 21, Maven 3.8+
- Node.js 22+ / pnpm

### 2. Clone & Configure

```bash
git clone <repo-url> && cd eazybuy

# Edit environment variables
cp .env.example .env
# Set your Cloudinary + VNPay credentials in .env
```

### 3. Run with Docker (Recommended)

```bash
cd docker-compose

# Build all 8 Docker images using Jib
bash build-images.sh

# Start everything (infra + 8 microservices)
docker compose -f docker-compose.yml up -d
```

### 4. Run with Terminal + Docker Infra

```bash
# Start infrastructure only
docker compose -f infra/docker-compose.yml up -d

# Run each service via Maven (separate terminals)
cd eurekaserver && mvn spring-boot:run &
cd identityservice && mvn spring-boot:run &
cd productservice && mvn spring-boot:run &
cd cartservice && mvn spring-boot:run &
cd orderservice && mvn spring-boot:run &
cd paymentservice && mvn spring-boot:run &
cd mediaservice && mvn spring-boot:run &
cd gatewayserver && mvn spring-boot:run &

# Frontend
cd frontend && pnpm install && pnpm dev
```

### 5. Open

| URL | Description |
|-----|-------------|
| http://localhost:3000 | Frontend (Next.js) |
| http://localhost:3000/admin/dashboard | Admin Dashboard |
| http://localhost:8089/swagger-ui/index.html | API Docs (Swagger) |
| http://localhost:8761 | Eureka Dashboard |

---

## First-Time Admin Login

On first startup, identity-service auto-seeds an admin from `.env`:

```env
EAZYBUY_ADMIN_EMAIL=admin@eazybuy.com
EAZYBUY_ADMIN_PASSWORD=SuperSecureAdminPassword123!
EAZYBUY_ADMIN_FIRSTNAME=System
EAZYBUY_ADMIN_LASTNAME=Admin
```

Login at http://localhost:3000/login. Seed only runs on empty database — subsequent restarts skip it.

---

## Environment Variables (`.env`)

| Variable | Used By | Default |
|----------|---------|---------|
| `JWT_SECRET` | All services | `404E6352...` |
| `CLOUDINARY_CLOUD_NAME` | media-svc | — |
| `CLOUDINARY_API_KEY` | media-svc | — |
| `CLOUDINARY_API_SECRET` | media-svc | — |
| `VNPAY_TMN_CODE` | payment-svc | `VNI7PPK6` |
| `VNPAY_HASH_SECRET` | payment-svc | — |
| `VNPAY_RETURN_URL` | payment-svc | `localhost:3000/payment/callback` |
| `VNPAY_URL` | payment-svc | `sandbox.vnpayment.vn` |
| `EAZYBUY_ADMIN_EMAIL` | identity-svc | `admin@eazybuy.com` |
| `EAZYBUY_ADMIN_PASSWORD` | identity-svc | — |
| `EAZYBUY_ADMIN_FIRSTNAME` | identity-svc | `System` |
| `EAZYBUY_ADMIN_LASTNAME` | identity-svc | `Admin` |
| `IMAGE_PREFIX` | docker-compose | `caonguyen1883` |

---

## Services

| Service | Port | Database | Description |
|---------|------|----------|-------------|
| eurekaserver | 8761 | — | Service registry |
| identityservice | 8081 | eazybuy_identity | Auth, JWT, refresh tokens, user mgmt |
| productservice | 8080 | eazybuy_catalog | Product catalog, stock management |
| cartservice | 8083 | eazybuy_cart | Shopping cart |
| orderservice | 8084 | eazybuy_order | Order orchestration, stock compensation |
| paymentservice | 8085 | eazybuy_payment | VNPay sandbox integration |
| mediaservice | 8086 | — (Cloudinary) | Image upload |
| gatewayserver | 8089 | — | API Gateway, CORS, routing |
| frontend | 3000 | — | Next.js 15 App Router |

---

## Docker Compose Files

| File | Contents |
|------|----------|
| `docker-compose/docker-compose.yml` | Full stack: infra + 8 microservices |
| `docker-compose/infra/docker-compose.yml` | Infra only: MySQL, PostgreSQL, Redis, Kafka |
| `docker-compose/build-images.sh` | Build all 8 Jib Docker images |
| `docker-compose/run.sh` | One-command: `build \| up \| down \| restart` |
| `docker-compose/init-postgres.sh` | Create multiple PostgreSQL databases |

### Infrastructure Containers

| Service | Port | Image |
|---------|------|-------|
| MySQL 8.0 | 3306 | `mysql:8.0` |
| PostgreSQL 16 | 5432 | `postgres:16` |
| Redis 7 | 6379 | `redis:7-alpine` |
| Kafka | 9092 | `confluentinc/cp-kafka:7.6.0` |
| Zookeeper | 2181 | `confluentinc/cp-zookeeper:7.6.0` |

---

## API Documentation

| Service | Swagger UI |
|---------|-----------|
| Gateway (all 5 services) | http://localhost:8089/swagger-ui/index.html |
| Identity | http://localhost:8081/swagger-ui/index.html |
| Product | http://localhost:8080/swagger-ui/index.html |
| Cart | http://localhost:8083/swagger-ui/index.html |
| Order | http://localhost:8084/swagger-ui/index.html |
| Payment | http://localhost:8085/swagger-ui/index.html |

---

## Testing

```bash
# Backend integration test
bash api-verification.sh

# All Playwright E2E tests
cd frontend && npx playwright test

# Specific test suites
npx playwright test playwright/auth-flow.spec.ts
npx playwright test playwright/admin-crud.spec.ts
npx playwright test playwright/register-profile.spec.ts
npx playwright test playwright/search-filter.spec.ts
npx playwright test playwright/e2e-journey.spec.ts
npx playwright test playwright/vnpay-flow.spec.ts
```

---

## Payment (VNPay)

```
Cart → Pay with VNPay → Create order → VNPay sandbox
     → Enter VNPay test card → Redirect to /payment/callback
     → Verify hash → ✅ Success or ❌ Failed
```

USD → VND conversion: server-side at 1 USD = 25,500 VND. Frontend never handles conversion.

---

## Key Features

- **JWT Auth**: HS384 tokens with refresh rotation (Redis-backed)
- **Stock Management**: Atomic decrement with compensation rollback
- **Soft Delete**: Products deactivated, not removed
- **Cloud Storage**: Cloudinary for product images
- **VNPay Sandbox**: Real VNPay test environment integration
- **Admin Auto-Seed**: First-run admin account from .env
- **Swagger**: Per-service + aggregated at gateway

---

## Project Structure

```
eazybuy/
  .env                          # Environment variables
  .gitignore
  README.md
  API_DOCUMENTATION.md
  api-verification.sh
  integration-test.sh
  docker-compose/
    docker-compose.yml          # Full stack (Docker)
    infra/docker-compose.yml    # Infra only (terminal dev)
    build-images.sh             # Build all Jib images
    run.sh                      # Build/start/restart/stop
    init-postgres.sh            # Create PostgreSQL databases
  eurekaserver/                 # :8761 — Service registry
  gatewayserver/                # :8089 — API Gateway
  identityservice/              # :8081 — Auth + Users
  productservice/               # :8080 — Catalog
  cartservice/                  # :8083 — Cart
  orderservice/                 # :8084 — Orders
  paymentservice/               # :8085 — VNPay
  mediaservice/                 # :8086 — Uploads
  frontend/                     # :3000 — Next.js 15
```
