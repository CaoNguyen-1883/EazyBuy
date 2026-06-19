# EazyBuy — API Documentation

**Base URL:** `http://localhost:8089` (API Gateway)
**Content-Type:** `application/json`
**Auth Scheme:** `Bearer <JWT access_token>`

All endpoints are accessed through the Spring Cloud API Gateway. CORS is configured for `http://localhost:3000`.

---

## Uniform Error Response Schema

Every error returned by the platform follows this exact JSON structure:

```json
{
  "timestamp": "2026-06-19T07:44:53.884Z",
  "status": 404,
  "error": "Not Found",
  "message": "Human-readable error description",
  "path": "/api/v1/endpoint-path"
}
```

| Field | Type | Description |
|-------|------|-------------|
| `timestamp` | String (ISO-8601) | Server time when the error occurred |
| `status` | Integer | HTTP status code |
| `error` | String | HTTP reason phrase |
| `message` | String | Human-readable error — safe for frontend display |
| `path` | String | Request URI that triggered the error |

**Critical:** The `path` always reflects the **Gateway** route, never an internal service path. No internal hostnames, Feign method names, or downstream service paths are exposed.

---

## HTTP Status Code Quick Reference

| Code | Meaning | When |
|------|---------|------|
| 200 | OK | Successful GET/PUT |
| 201 | Created | Resource created (register, place order) |
| 204 | No Content | Successful DELETE (logout) |
| 400 | Bad Request | Validation failure, empty cart checkout |
| 401 | Unauthorized | Invalid/expired credentials |
| 402 | Payment Required | Payment declined by provider |
| 403 | Forbidden | Missing Authorization header or insufficient role |
| 404 | Not Found | Resource does not exist |
| 409 | Conflict | Duplicate email, insufficient stock |
| 500 | Internal Server Error | Unexpected server failure |

---

## 1. Identity Service — Authentication

All endpoints in this group are **Public** (no Bearer token required).

### 1.1 Login

```
POST /api/v1/auth/login
```

**Request Body:**

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `email` | String | Yes | Must be valid email format |
| `password` | String | Yes | Non-empty |

```json
{
  "email": "qa@eazybuy.com",
  "password": "Test12345"
}
```

**Success Response (200):**

```json
{
  "accessToken": "eyJhbGciOiJIUzM4NCJ9...",
  "expiresIn": 900000,
  "refreshToken": "eyJhbGciOiJIUzM4NCJ9...",
  "refreshTokenExpiresIn": 604800000
}
```

| Field | Type | Description |
|-------|------|-------------|
| `accessToken` | String | JWT (HS384) — expires in 15 minutes |
| `expiresIn` | Number | 900000 ms (15 minutes) |
| `refreshToken` | String | JWT — stored in Redis, expires in 7 days |
| `refreshTokenExpiresIn` | Number | 604800000 ms (7 days) |

**JWT Claims (decoded):**

```json
{
  "sub": "qa@eazybuy.com",
  "id": 5,
  "role": "ADMIN",
  "iat": 1781835085,
  "exp": 1781835985
}
```

**Error Responses:**

| Status | Message | When |
|--------|---------|------|
| 401 | `Invalid email or password` | Wrong credentials or non-existent user |
| 400 | `email: Must be valid; password: Password is required` | Missing fields |

---

### 1.2 Register

```
POST /api/v1/auth/register
```

**Request Body:**

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `email` | String | Yes | Valid email, unique |
| `password` | String | Yes | Non-empty |
| `firstName` | String | Yes | Non-empty |
| `lastName` | String | Yes | Non-empty |
| `phoneNumber` | String | No | — |

```json
{
  "email": "newuser@eazybuy.com",
  "password": "securePass123",
  "firstName": "John",
  "lastName": "Doe",
  "phoneNumber": "+84123456789"
}
```

**Success Response (201):** Same shape as Login response.

**Error Responses:**

| Status | Message | When |
|--------|---------|------|
| 409 | `Email already registered: {email}` | Duplicate email |
| 400 | Validation field errors | Missing required fields |

---

### 1.3 Refresh Token

```
POST /api/v1/auth/refresh
```

**Request Body:**

```json
{
  "refreshToken": "eyJhbGciOiJIUzM4NCJ9..."
}
```

**Success Response (200):** New accessToken + new refreshToken pair. Old refresh token is revoked in Redis.

**Error Responses:**

| Status | Message | When |
|--------|---------|------|
| 401 | `Invalid or revoked refresh token` | Token expired, already used, or not in Redis |

---

### 1.4 Logout

```
POST /api/v1/auth/logout
```

**Request Body:**

```json
{
  "refreshToken": "eyJhbGciOiJIUzM4NCJ9..."
}
```

**Success Response (204):** Empty body. Refresh token purged from Redis.

---

### 1.5 List Users (Admin)

```
GET /api/v1/users?page=0&size=10&sort=createdAt,desc
```

**Access Control:** Requires `ROLE_ADMIN`. Bearer token required.

**Query Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `page` | Integer | 0 | Zero-based page number |
| `size` | Integer | 20 | Items per page |
| `sort` | String | — | Comma-separated `field,direction` (e.g., `createdAt,desc`) |

**Success Response (200):**

```json
{
  "content": [
    {
      "id": 5,
      "email": "qa@eazybuy.com",
      "role": "ADMIN",
      "firstName": "QA",
      "lastName": "Tester",
      "phoneNumber": null,
      "isActive": true,
      "createdAt": "2026-06-19T01:44:03.899003"
    }
  ],
  "pageable": { "offset": 0, "pageNumber": 0, "pageSize": 10, "paged": true },
  "totalPages": 1,
  "totalElements": 1,
  "last": true,
  "first": true,
  "size": 10,
  "number": 0,
  "numberOfElements": 1,
  "empty": false
}
```

---

## 2. Product Service — Catalog

### 2.1 List Products

```
GET /api/v1/products?page=0&size=12&categoryId=1
```

**Access Control:** Public (no auth required).

**Query Parameters:**

| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `page` | Integer | No | Zero-based page |
| `size` | Integer | No | Page size |
| `categoryId` | Long | No | Filter by category |

**Success Response (200):**

```json
{
  "content": [
    {
      "id": 1,
      "name": "Gaming Laptop Pro",
      "sku": "SKU-LAP-001",
      "description": null,
      "price": 1499.99,
      "isActive": true,
      "createdAt": "2026-06-19T03:34:09.47447",
      "imageUrl": null,
      "categoryId": 1,
      "categoryName": "Electronics"
    }
  ],
  "pageable": { "offset": 0, "pageNumber": 0, "pageSize": 12, "paged": true },
  "totalPages": 1,
  "totalElements": 5,
  "last": true,
  "first": true,
  "size": 12,
  "number": 0,
  "numberOfElements": 5,
  "empty": false
}
```

### 2.2 Get Single Product

```
GET /api/v1/products/{id}
```

**Access Control:** Public.

**Success Response (200):** Single product object (same shape as content array items).

**Error Response:**

| Status | Message |
|--------|---------|
| 404 | `Product not found with id: {id}` |

---

### 2.3 Create Product (Admin)

```
POST /api/v1/products
```

**Access Control:** Requires `ROLE_ADMIN`. Bearer token required.

**Request Body:**

```json
{
  "name": "New Product",
  "sku": "SKU-001",
  "description": "Product description",
  "price": 99.99,
  "categoryId": 1,
  "imageUrl": "https://example.com/image.jpg"
}
```

**Success Response (201):** Created product object.

---

### 2.4 List Categories

```
GET /api/v1/categories
```

**Access Control:** Public.

**Success Response (200):**

```json
[
  {
    "id": 1,
    "name": "Electronics",
    "code": "ELEC",
    "description": "Electronic items",
    "createdAt": "2026-06-19T03:34:09.410806"
  }
]
```

---

## 3. Cart Service — Shopping Cart

All endpoints require **Bearer token** (authenticated).

### 3.1 View Cart

```
GET /api/v1/cart
```

**Success Response (200):**

```json
{
  "id": 1,
  "userId": 5,
  "items": [
    {
      "id": 1,
      "productId": 1,
      "productNameSnapshot": "Gaming Laptop Pro",
      "priceSnapshot": 1499.99,
      "quantity": 2,
      "subTotal": 2999.98
    }
  ],
  "totalCartPrice": 2999.98
}
```

| Field | Type | Description |
|-------|------|-------------|
| `productNameSnapshot` | String | Product name at time of add-to-cart |
| `priceSnapshot` | BigDecimal | Price at time of add-to-cart |
| `subTotal` | BigDecimal | `priceSnapshot × quantity` |
| `totalCartPrice` | BigDecimal | Sum of all subTotals |

**Error Response:**

| Status | Message |
|--------|---------|
| 404 | `Cart not found for user: {userId}` |

---

### 3.2 Add Item to Cart

```
POST /api/v1/cart/items
```

**Request Body:**

```json
{
  "productId": 1,
  "quantity": 2
}
```

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `productId` | Long | Yes | Must exist in catalog |
| `quantity` | Integer | No (default 1) | Must be ≥ 1 |

**Success Response (200):** Updated cart object.

**Side Effects:** Validates product existence + isActive via Feign call to Product Service. If product already in cart, increments quantity and updates price snapshot.

**Error Responses:**

| Status | Message |
|--------|---------|
| 400 | `quantity: Quantity must be at least 1` |

---

### 3.3 Clear Cart

```
DELETE /api/v1/cart
```

**Success Response (204):** Empty body. Cart and all cart_items deleted.

---

## 4. Order Service — Checkout

All endpoints require **Bearer token** (authenticated).

### 4.1 Place Order (Checkout)

```
POST /api/v1/orders
```

**Request Body:** None (userId extracted from JWT).

**Flow (server-side):**

1. Fetch cart via Feign (cart-service)
2. Validate each item: product active, price from live catalog
3. Atomic stock decrement per item (product-service)
4. If any decrement fails → rollback all, return error
5. Persist order with status `PENDING`
6. Call payment-service via Feign
7. On payment SUCCESS → `CONFIRMED`, best-effort clear cart
8. On payment FAILED → `FAILED`, rollback stock, keep cart

**Success Response (201):**

```json
{
  "id": 7,
  "userId": 5,
  "status": "CONFIRMED",
  "totalAmount": 2999.98,
  "createdAt": "2026-06-19T07:45:03.040Z",
  "items": [
    {
      "id": 1,
      "productId": 1,
      "productNameSnapshot": "Gaming Laptop Pro",
      "unitPriceSnapshot": 1499.99,
      "quantity": 2,
      "lineTotal": 2999.98
    }
  ]
}
```

| Field | Type | Description |
|-------|------|-------------|
| `status` | String | `CONFIRMED` or `FAILED` |
| `totalAmount` | BigDecimal | Sum of all lineTotals (live prices) |
| `unitPriceSnapshot` | BigDecimal | Price from catalog at checkout time |

**Error Responses:**

| Status | Error Code (for i18n) | Message | When |
|--------|----------------------|---------|------|
| 400 | `CART_EMPTY` | `Cart is empty for user: {id}` | Cart has no items |
| 402 | `PAYMENT_DECLINED` | `Payment failed: Thanh toán bị từ chối bởi ngân hàng. Vui lòng kiểm tra lại số dư.` | Amount ends in .99 (test rule) or payment-service down |

**Critical:** The 402 error response has `path: "/api/v1/orders"` (Order's own path). No internal hostname, Feign method name, or downstream service path is leaked. Frontend should key on `status: 402` or `error: "Payment Required"` for i18n.

---

## 5. Payment Service — Internal

### 5.1 Process Payment

```
POST /api/v1/payments
```

**Access Control:** Internal (called by Order Service via Eureka). Not exposed through Gateway routes.

**Request Body:**

```json
{
  "orderId": 7,
  "amount": 2999.98
}
```

**Test Rule:** If `amount % 1 == 0.99` (i.e., the amount ends in `.99`), payment is declined.

**Success Response (201):**

```json
{
  "id": 2,
  "orderId": 7,
  "amount": 2999.98,
  "status": "SUCCESS",
  "transactionReference": "TX-AB12CD34",
  "createdAt": "2026-06-19T07:45:03.040Z"
}
```

---

## 6. Gateway Configuration

### CORS

```yaml
allowedOrigins: http://localhost:3000
allowedMethods: [GET, POST, PUT, DELETE, OPTIONS]
allowedHeaders: [Authorization, Content-Type]
allowCredentials: true
maxAge: 3600
add-to-simple-url-handler-mapping: true
```

### Gateway Routes

| Client Path | Downstream Service |
|-------------|-------------------|
| `/api/v1/auth/**` | identity-service |
| `/api/v1/users/**` | identity-service |
| `/api/v1/products/**` | product-service |
| `/api/v1/categories/**` | product-service |
| `/api/v1/cart/**` | cart-service |
| `/api/v1/orders/**` | order-service |
| `/swagger-ui/**` | identity-service |

---

## 7. Frontend Integration Notes

### Token Lifecycle

1. **On login/register success:** Store `accessToken` + `refreshToken` in Zustand (auto-persisted to localStorage).
2. **On every API call:** Axios interceptor attaches `Authorization: Bearer <accessToken>`.
3. **On 401 response:** Axios interceptor fires `/api/v1/auth/refresh` once (Promise singleton). If refresh succeeds, retry original request. If refresh fails, logout + redirect to `/login`.
4. **On logout:** Call `/api/v1/auth/logout` with refreshToken, then clear Zustand store.

### Error Handling Pattern

Frontend should use a single `status`-based mapping:

```typescript
if (error.response?.status === 401) {
  // Token expired — handled by interceptor
  return;
}
if (error.response?.status === 402) {
  showToast("Payment was declined by the bank. Please check your balance.");
  return;
}
if (error.response?.status === 409) {
  showToast(error.response.data.message);
  return;
}
// ...etc
```

### Product Price Precision

All monetary values are `BigDecimal` (Java) serialized as numbers in JSON. In JavaScript, use `Number(precision)` carefully, or parse as string for display:

```typescript
const formattedPrice = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
}).format(price);
```

---

**Document Version:** 1.0.0
**Last Updated:** 2026-06-19
**Maintainer:**= CaoNguyen-1883
