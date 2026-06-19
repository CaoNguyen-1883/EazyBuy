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
                    │ Spring Cloud│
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

## First-Time Run — Admin Auto-Seeding

On the very first startup, `identity-service` detects an empty database and automatically creates a default admin account using credentials from `.env`:

```env
EAZYBUY_ADMIN_EMAIL=admin@eazybuy.com
EAZYBUY_ADMIN_PASSWORD=SuperSecureAdminPassword123!
EAZYBUY_ADMIN_FIRSTNAME=System
EAZYBUY_ADMIN_LASTNAME=Admin

# ── JWT Secret ──
JWT_SECRET=

# ── Cloudinary ──
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# ── VNPay Sandbox ──
VNPAY_TMN_CODE=
VNPAY_HASH_SECRET=
VNPAY_RETURN_URL=
VNPAY_URL=
```

### How to change the default admin credentials

1. Open `.env` at the project root
2. Modify the `EAZYBUY_ADMIN_*` variables
3. Start the system:

```bash
# Start infrastructure (PostgreSQL, Redis, Kafka)
docker compose -f docker-compose/infra/docker-compose.yml up -d

# Start all microservices
docker compose -f docker-compose/docker-compose.yml up -d
```

### Verify

1. Open `http://localhost:3000/login`
2. Log in with `admin@eazybuy.com` / `SuperSecureAdminPassword123!`
3. You will be redirected to `/admin/dashboard` (ADMIN role)

**Note:** The auto-seed only runs if the database has zero users. On subsequent restarts, it is skipped.

---

## Quick Start (Development)

```bash
# 1. Clone & install
git clone <repo-url> && cd eazybuy

# 2. Start infrastructure
docker compose -f docker-compose/infra/docker-compose.yml up -d

# 3. Backend — start all services
cd eurekaserver && mvn spring-boot:run &
cd productservice && mvn spring-boot:run &
cd identityservice && mvn spring-boot:run &
cd cartservice && mvn spring-boot:run &
cd orderservice && mvn spring-boot:run &
cd paymentservice && mvn spring-boot:run &
cd mediaservice && mvn spring-boot:run &
cd gatewayserver && mvn spring-boot:run &

# 4. Frontend
cd frontend && pnpm dev

# 5. Open http://localhost:3000
```

---

## Services

| Service | Port | Database | Description |
|---------|------|----------|-------------|
| eurekaserver | 8761 | — | Service registry |
| gatewayserver | 8089 | — | API Gateway + CORS |
| identityservice | 8081 | eazybuy_identity | Auth, JWT, user management |
| productservice | 8080 | eazybuy_catalog | Product catalog |
| cartservice | 8083 | eazybuy_cart | Shopping cart |
| orderservice | 8084 | eazybuy_order | Order orchestration |
| paymentservice | 8085 | eazybuy_payment | VNPay integration |
| mediaservice | 8086 | — (Cloudinary) | File upload |
| frontend | 3000 | — | Next.js 15 App Router |

---

## API Documentation

Swagger UI: `http://localhost:8089/swagger-ui/index.html`

Individual service Swagger:

| Service | Swagger UI |
|---------|-----------|
| Identity | <http://localhost:8081/swagger-ui/index.html> |
| Product | <http://localhost:8080/swagger-ui/index.html> |
| Cart | <http://localhost:8083/swagger-ui/index.html> |
| Order | <http://localhost:8084/swagger-ui/index.html> |
| Payment | <http://localhost:8085/swagger-ui/index.html> |

---

## Testing

```bash
# Integration tests (backend)
bash api-verification.sh

# Playwright E2E tests (frontend)
cd frontend && npx playwright test
```

---

## Environment Variables

All configuration is centralized in `.env`:

| Variable | Service | Purpose |
|----------|---------|---------|
| CLOUDINARY_CLOUD_NAME | media | Cloudinary cloud name |
| CLOUDINARY_API_KEY | media | Cloudinary API key |
| CLOUDINARY_API_SECRET | media | Cloudinary API secret |
| EAZYBUY_ADMIN_EMAIL | identity | Default admin email |
| EAZYBUY_ADMIN_PASSWORD | identity | Default admin password |
| EAZYBUY_ADMIN_FIRSTNAME | identity | Admin first name |
| EAZYBUY_ADMIN_LASTNAME | identity | Admin last name |

---

## License

Proprietary — EazyBuy Team
