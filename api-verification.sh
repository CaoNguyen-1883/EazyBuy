#!/bin/bash
set -uo pipefail

GATEWAY="http://localhost:8089"
PASS=0; FAIL=0
GREEN='\033[32m'; RED='\033[31m'; YELLOW='\033[33m'; BOLD='\033[1m'; NC='\033[0m'

pass() { echo -e "${GREEN}[SUCCESS]${NC} $1"; PASS=$((PASS + 1)); }
fail() { echo -e "${RED}[FAILED]${NC} $1"; FAIL=$((FAIL + 1)); }
info() { echo -e "${YELLOW}[INFO]${NC} $1"; }

json() { python3 -c "import sys,json; d=json.load(sys.stdin); print($1 if $1 else '')" 2>/dev/null; }

clean_test_env() {
  docker exec eazybuy-postgres psql -U eazybuy -d eazybuy_cart -c "TRUNCATE cart_items, carts CASCADE;" 2>/dev/null > /dev/null
  docker exec eazybuy-postgres psql -U eazybuy -d eazybuy_order -c "TRUNCATE order_items, orders CASCADE;" 2>/dev/null > /dev/null
  docker exec eazybuy-postgres psql -U eazybuy -d eazybuy_catalog -c "UPDATE products SET stock_quantity = 100;" 2>/dev/null > /dev/null
  info "Test databases cleaned"
}

echo -e "${BOLD}╔══════════════════════════════════════════╗${NC}"
echo -e "${BOLD}║  EazyBuy API — Full Verification Suite  ║${NC}"
echo -e "${BOLD}╚══════════════════════════════════════════╝${NC}"
clean_test_env

# ──────────────────────────────────────────────
# STEP 1: Public — Fetch Product Catalog
# ──────────────────────────────────────────────
echo -e "\n${BOLD}STEP 1:${NC} Public — Fetch Product Catalog"
RES=$(curl -s -w "\n%{http_code}" "$GATEWAY/api/v1/products?size=3")
HTTP=$(echo "$RES" | tail -1)
BODY=$(echo "$RES" | head -n -1)
TOTAL=$(echo "$BODY" | json "d['totalElements']")

[[ "$HTTP" == "200" ]] && pass "GET /api/v1/products → $HTTP (total=$TOTAL)" \
  || fail "GET /api/v1/products → $HTTP"

# ──────────────────────────────────────────────
# STEP 2: Identity — Login + Extract Tokens
# ──────────────────────────────────────────────
echo -e "\n${BOLD}STEP 2:${NC} Identity — Login"
LOGIN=$(curl -s -w "\n%{http_code}" -X POST "$GATEWAY/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"qa@eazybuy.com","password":"Test12345"}')
HTTP=$(echo "$LOGIN" | tail -1)
BODY=$(echo "$LOGIN" | head -n -1)
ACCESS=$(echo "$BODY" | json "d['accessToken']" | tr -d '"')
REFRESH=$(echo "$BODY" | json "d['refreshToken']" | tr -d '"')

[[ "$HTTP" == "200" && -n "$ACCESS" ]] && pass "POST /api/v1/auth/login → $HTTP" \
  || fail "POST /api/v1/auth/login → $HTTP (accessToken=$([ -n "$ACCESS" ] && echo 'OK' || echo 'MISSING'))"

# ──────────────────────────────────────────────
# STEP 3: Auth — Add Item to Cart
# ──────────────────────────────────────────────
echo -e "\n${BOLD}STEP 3:${NC} Authenticated — Add to Cart"
CART_ADD=$(curl -s -w "\n%{http_code}" -X POST "$GATEWAY/api/v1/cart/items" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ACCESS" \
  -d '{"productId":1,"quantity":2}')
HTTP=$(echo "$CART_ADD" | tail -1)

[[ "$HTTP" == "200" ]] && pass "POST /api/v1/cart/items → $HTTP" \
  || fail "POST /api/v1/cart/items → $HTTP"

# ──────────────────────────────────────────────
# STEP 4: Auth — View Cart & Verify Math
# ──────────────────────────────────────────────
echo -e "\n${BOLD}STEP 4:${NC} Authenticated — View Cart"
CART=$(curl -s -w "\n%{http_code}" "$GATEWAY/api/v1/cart" \
  -H "Authorization: Bearer $ACCESS")
HTTP=$(echo "$CART" | tail -1)
BODY=$(echo "$CART" | head -n -1)
ITEMS=$(echo "$BODY" | json "len(d['items'])")
TOTAL=$(echo "$BODY" | json "d['totalCartPrice']")

[[ "$HTTP" == "200" && "$ITEMS" == "1" ]] \
  && pass "GET /api/v1/cart → $HTTP (items=$ITEMS, total=$TOTAL)" \
  || fail "GET /api/v1/cart → $HTTP (items=$ITEMS)"

# ──────────────────────────────────────────────
# STEP 5: Auth — Checkout (Place Order)
# ──────────────────────────────────────────────
echo -e "\n${BOLD}STEP 5:${NC} Authenticated — Checkout"
ORDER=$(curl -s -w "\n%{http_code}" -X POST "$GATEWAY/api/v1/orders" \
  -H "Authorization: Bearer $ACCESS")
HTTP=$(echo "$ORDER" | tail -1)
BODY=$(echo "$ORDER" | head -n -1)
STATUS=$(echo "$BODY" | json "d['status']" | tr -d '"')

[[ "$HTTP" == "201" && "$STATUS" == "CONFIRMED" ]] \
  && pass "POST /api/v1/orders → $HTTP $STATUS" \
  || fail "POST /api/v1/orders → $HTTP (status=$STATUS)"

# ──────────────────────────────────────────────
# STEP 6: Resilience — .99 Payment Failure
# ──────────────────────────────────────────────
echo -e "\n${BOLD}STEP 6:${NC} Resilience — .99 Payment Failure Audit"

# Add .99-total item
curl -s -X DELETE "$GATEWAY/api/v1/cart" -H "Authorization: Bearer $ACCESS" > /dev/null
curl -s -X POST "$GATEWAY/api/v1/cart/items" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ACCESS" \
  -d '{"productId":1,"quantity":1}' > /dev/null

RES=$(curl -s -w "\n%{http_code}" -X POST "$GATEWAY/api/v1/orders" \
  -H "Authorization: Bearer $ACCESS")
HTTP=$(echo "$RES" | tail -1)
BODY=$(echo "$RES" | head -n -1)
MSG=$(echo "$BODY" | json "d['message']" | tr -d '"')
PATH_ERR=$(echo "$BODY" | json "d['path']" | tr -d '"')

# Check: 402 status, path is /api/v1/orders (NOT /api/v1/payments)
[[ "$HTTP" == "402" ]] && pass "Payment declined → HTTP $HTTP" \
  || fail "Payment declined → HTTP $HTTP (expected 402)"

[[ "$PATH_ERR" == "/api/v1/orders" ]] \
  && pass "Error path = $PATH_ERR (Order's own path, no internal leak)" \
  || fail "Error path = $PATH_ERR (expected /api/v1/orders)"

[[ "$MSG" != *"payment-service"* && "$MSG" != *"Feign"* && "$MSG" != *"ProcessPayment"* ]] \
  && pass "No internal hostname/Feign leaked in error message" \
  || fail "Internal details leaked: $MSG"

# Verify FAILED payment persisted in DB
FAILED_DB=$(docker exec eazybuy-postgres psql -U eazybuy -d eazybuy_payment -t -c \
  "SELECT COUNT(*) FROM payments WHERE status='FAILED';" 2>/dev/null | tr -d ' ')
[[ "$FAILED_DB" -gt 0 ]] \
  && pass "FAILED payment row persists in DB (count=$FAILED_DB)" \
  || fail "FAILED payment NOT in DB"

# ──────────────────────────────────────────────
# SUMMARY
# ──────────────────────────────────────────────
echo ""
echo -e "${BOLD}══════════════════════════════════════════${NC}"
echo -e "${GREEN}  PASSED: $PASS${NC}"
echo -e "${RED}  FAILED: $FAIL${NC}"
echo -e "${BOLD}══════════════════════════════════════════${NC}"
[[ "$FAIL" -eq 0 ]] && echo -e "${GREEN}ALL VERIFICATIONS PASSED${NC}" && exit 0
echo -e "${RED}ISSUES DETECTED — review above${NC}" && exit 1
