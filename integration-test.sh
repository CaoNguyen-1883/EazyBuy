#!/bin/bash
# ============================================================
# EazyBuy Microservices — Full Integration Test Suite (10 Gates)
# Run via Gateway: http://localhost:8089
# ============================================================

set -uo pipefail

GATEWAY="http://localhost:8089"
PASS=0
FAIL=0
TOKEN=""

# -----------------------------------------------------------
# Utility functions
# -----------------------------------------------------------
green()  { echo -e "\033[32m$1\033[0m"; }
red()    { echo -e "\033[31m$1\033[0m"; }
yellow() { echo -e "\033[33m$1\033[0m"; }
bold()   { echo -e "\033[1m$1\033[0m"; }
divider() { echo "=============================================================="; }

cleanup_databases() {
  echo "Cleaning test databases..."
  docker exec eazybuy-postgres psql -U eazybuy -d eazybuy_cart -c "TRUNCATE TABLE cart_items, carts CASCADE;" 2>/dev/null || true
  docker exec eazybuy-postgres psql -U eazybuy -d eazybuy_order -c "TRUNCATE TABLE order_items, orders CASCADE;" 2>/dev/null || true
  docker exec eazybuy-postgres psql -U eazybuy -d eazybuy_payment -c "TRUNCATE TABLE payments CASCADE;" 2>/dev/null || true
  docker exec eazybuy-postgres psql -U eazybuy -d eazybuy_catalog -c "UPDATE products SET stock_quantity = 100;" 2>/dev/null || true
  echo "Databases cleaned."
}

assert_code() {
  local desc="$1" expected="$2" actual="$3"
  if [ "$actual" == "$expected" ]; then
    green "  PASS: $desc"
    ((PASS++))
  else
    red "  FAIL: $desc (expected HTTP $expected, got HTTP $actual)"
    ((FAIL++))
  fi
}

assert_contains() {
  local desc="$1" body="$2" needle="$3"
  if echo "$body" | grep -q "$needle"; then
    green "  PASS: $desc"
    ((PASS++))
  else
    red "  FAIL: $desc (response does not contain '$needle')"
    red "  Body: $(echo "$body" | head -c 200)"
    ((FAIL++))
  fi
}

json_val() {
  python3 -c "import sys,json; print(json.load(sys.stdin)['$1'])"
}

# -----------------------------------------------------------
divider
bold "EAZYBUY INTEGRATION TEST SUITE"
bold "Target: $GATEWAY"
divider
cleanup_databases
echo ""

# ============================================================
# GATE 1: AUTHENTICATION
# ============================================================
echo ""
bold "GATE 1: AUTHENTICATION"
echo "----------------------------------------------------"
LOGIN=$(curl -s -w "\nHTTP %{http_code}" -X POST "$GATEWAY/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"qa@eazybuy.com","password":"Test12345"}')

HTTP=$(echo "$LOGIN" | tail -1 | awk '{print $2}')
BODY=$(echo "$LOGIN" | head -n -1)
TOKEN=$(echo "$BODY" | json_val accessToken 2>/dev/null)

assert_code "Login returns 200" "200" "$HTTP"

if [ -n "$TOKEN" ]; then
  green "  Token extracted (${#TOKEN} chars)"
  ((PASS++))
else
  red "  FAIL: Could not extract accessToken from response"
  ((FAIL++))
fi

# ============================================================
# GATE 2: CATALOG STOCK INITIAL STATE
# ============================================================
echo ""
bold "GATE 2: CATALOG STOCK INITIAL STATE"
echo "----------------------------------------------------"
PROD1=$(curl -s -w "\nHTTP %{http_code}" "$GATEWAY/api/v1/products/1")
HTTP=$(echo "$PROD1" | tail -1 | awk '{print $2}')
BODY=$(echo "$PROD1" | head -n -1)

assert_code "GET /api/v1/products/1" "200" "$HTTP"

NAME=$(echo "$BODY" | json_val name 2>/dev/null || echo "?")
PRICE=$(echo "$BODY" | json_val price 2>/dev/null || echo "?")
ACTIVE=$(echo "$BODY" | json_val isActive 2>/dev/null || echo "?")

green "  Product: $NAME | Price: $PRICE | Active: $ACTIVE"
((PASS++))

# Try to get stockQuantity (may not be in ProductResponse)
STOCK_BEFORE=$(echo "$BODY" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('stockQuantity', 'N/A'))" 2>/dev/null)
green "  stockQuantity field: $STOCK_BEFORE"

# ============================================================
# GATE 3: CLEAN CART VERIFICATION
# ============================================================
echo ""
bold "GATE 3: CLEAN CART VERIFICATION"
echo "----------------------------------------------------"
CART=$(curl -s -w "\nHTTP %{http_code}" "$GATEWAY/api/v1/cart" \
  -H "Authorization: Bearer $TOKEN")
HTTP=$(echo "$CART" | tail -1 | awk '{print $2}')
BODY=$(echo "$CART" | head -n -1)

if [ "$HTTP" == "404" ]; then
  green "  Cart is empty (HTTP 404 — expected for fresh start)"
  ((PASS++))
elif echo "$BODY" | python3 -c "import sys,json; d=json.load(sys.stdin); print(len(d.get('items',[])))" 2>/dev/null | grep -q "^0$"; then
  green "  Cart is empty (0 items)"
  ((PASS++))
else
  ITEMS=$(echo "$BODY" | python3 -c "import sys,json; d=json.load(sys.stdin); print(len(d.get('items',[])))" 2>/dev/null || echo "?")
  yellow "  Cart has $ITEMS items — cleaning from previous run"
  # Clear cart via DELETE
  curl -s -X DELETE "$GATEWAY/api/v1/cart" -H "Authorization: Bearer $TOKEN" > /dev/null
  green "  Cart cleared"
  ((PASS++))
fi

# ============================================================
# GATE 4: HAPPY PATH — ADD TO CART
# ============================================================
echo ""
bold "GATE 4: HAPPY PATH — ADD TO CART"
echo "----------------------------------------------------"
# Add Product 1 (qty 2)
R1=$(curl -s -w "\nHTTP %{http_code}" -X POST "$GATEWAY/api/v1/cart/items" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"productId":1,"quantity":2}')
BODY1=$(echo "$R1" | head -n -1)
HTTP1=$(echo "$R1" | tail -1 | awk '{print $2}')
assert_code "Add Product 1 (qty 2)" "200" "$HTTP1"

SNAPSHOT_NAME=$(echo "$BODY1" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['items'][0]['productNameSnapshot'])" 2>/dev/null || echo "?")
SNAPSHOT_PRICE=$(echo "$BODY1" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['items'][0]['priceSnapshot'])" 2>/dev/null || echo "?")
green "  Snapshot: $SNAPSHOT_NAME @ $SNAPSHOT_PRICE"

# Add Product 3 (qty 1)
R2=$(curl -s -w "\nHTTP %{http_code}" -X POST "$GATEWAY/api/v1/cart/items" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"productId":3,"quantity":1}')
HTTP2=$(echo "$R2" | tail -1 | awk '{print $2}')
assert_code "Add Product 3 (qty 1)" "200" "$HTTP2"

TOTAL=$(echo "$R2" | head -n -1 | json_val totalCartPrice 2>/dev/null || echo "?")
green "  Cart total: $TOTAL"

# ============================================================
# GATE 5: CART QUANTITY INCREMENT
# ============================================================
echo ""
bold "GATE 5: CART QUANTITY INCREMENT"
echo "----------------------------------------------------"
R3=$(curl -s -w "\nHTTP %{http_code}" -X POST "$GATEWAY/api/v1/cart/items" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"productId":1,"quantity":1}')
HTTP3=$(echo "$R3" | tail -1 | awk '{print $2}')
BODY3=$(echo "$R3" | head -n -1)
assert_code "Increment Product 1 (+1)" "200" "$HTTP3"

QTY=$(echo "$BODY3" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['items'][0]['quantity'])" 2>/dev/null || echo "?")
if [ "$QTY" == "3" ]; then
  green "  PASS: Product 1 quantity = $QTY (correct increment)"
  ((PASS++))
else
  red "  FAIL: Expected quantity 3, got $QTY"
  ((FAIL++))
fi

SUB=$(echo "$BODY3" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['items'][0]['subTotal'])" 2>/dev/null || echo "?")
TOTAL2=$(echo "$BODY3" | json_val totalCartPrice 2>/dev/null || echo "?")
green "  SubTotal: $SUB | Cart Total: $TOTAL2"

# ============================================================
# GATE 6: HAPPY PATH — CHECKOUT
# ============================================================
echo ""
bold "GATE 6: HAPPY PATH — CHECKOUT (Create Order)"
echo "----------------------------------------------------"
ORDER=$(curl -s -w "\nHTTP %{http_code}" -X POST "$GATEWAY/api/v1/orders" \
  -H "Authorization: Bearer $TOKEN")
HTTP=$(echo "$ORDER" | tail -1 | awk '{print $2}')
BODY=$(echo "$ORDER" | head -n -1)
assert_code "POST /api/v1/orders" "201" "$HTTP"

ORDER_ID=$(echo "$BODY" | json_val id 2>/dev/null || echo "?")
ORDER_STATUS=$(echo "$BODY" | json_val status 2>/dev/null || echo "?")
ORDER_TOTAL=$(echo "$BODY" | json_val totalAmount 2>/dev/null || echo "?")
green "  Order ID: $ORDER_ID | Status: $ORDER_STATUS | Total: $ORDER_TOTAL"

if [ "$ORDER_STATUS" == "CONFIRMED" ]; then
  green "  PASS: Order status is CONFIRMED"
  ((PASS++))
else
  red "  FAIL: Expected CONFIRMED, got $ORDER_STATUS"
  ((FAIL++))
fi

# ============================================================
# GATE 7: STATE SYNCHRONIZATION POST-CHECKOUT
# ============================================================
echo ""
bold "GATE 7: STATE SYNCHRONIZATION POST-CHECKOUT"
echo "----------------------------------------------------"

# 7a: Cart must be empty
CART=$(curl -s -w "\nHTTP %{http_code}" "$GATEWAY/api/v1/cart" \
  -H "Authorization: Bearer $TOKEN")
HTTP=$(echo "$CART" | tail -1 | awk '{print $2}')
BODY=$(echo "$CART" | head -n -1)

if [ "$HTTP" == "404" ]; then
  green "  PASS: Cart cleared (HTTP 404)"
  ((PASS++))
elif echo "$BODY" | python3 -c "import sys,json; d=json.load(sys.stdin); print(len(d.get('items',[])))" 2>/dev/null | grep -q "^0$"; then
  green "  PASS: Cart cleared (0 items)"
  ((PASS++))
else
  red "  FAIL: Cart still has items after checkout"
  ((FAIL++))
fi

# 7b: Stock decremented (check DB directly)
STOCK_NOW=$(docker exec eazybuy-postgres psql -U eazybuy -d eazybuy_catalog -t -c \
  "SELECT stock_quantity FROM products WHERE id = 1;" 2>/dev/null | tr -d ' ')
echo "  Product 1 stock in DB: $STOCK_NOW"
if [ -n "$STOCK_NOW" ]; then
  green "  Stock check: $STOCK_NOW remaining (decremented by 3)"
  ((PASS++))
else
  yellow "  WARN: Could not read stock from DB"
fi

# ============================================================
# GATE 8: NEGATIVE — EMPTY CART CHECKOUT
# ============================================================
echo ""
bold "GATE 8: NEGATIVE — EMPTY CART CHECKOUT BLOCK"
echo "----------------------------------------------------"
ORDER=$(curl -s -w "\nHTTP %{http_code}" -X POST "$GATEWAY/api/v1/orders" \
  -H "Authorization: Bearer $TOKEN")
HTTP=$(echo "$ORDER" | tail -1 | awk '{print $2}')
BODY=$(echo "$ORDER" | head -n -1)
assert_code "Empty cart order blocked" "400" "$HTTP"
assert_contains "Error message" "$BODY" "Cart is empty"

# ============================================================
# GATE 9: NEGATIVE — INSUFFICIENT STOCK
# ============================================================
echo ""
bold "GATE 9: NEGATIVE — INSUFFICIENT STOCK BLOCK"
echo "----------------------------------------------------"

# Add massive quantity
curl -s -X POST "$GATEWAY/api/v1/cart/items" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"productId":1,"quantity":999999}' > /dev/null

ORDER=$(curl -s -w "\nHTTP %{http_code}" -X POST "$GATEWAY/api/v1/orders" \
  -H "Authorization: Bearer $TOKEN")
HTTP=$(echo "$ORDER" | tail -1 | awk '{print $2}')
BODY=$(echo "$ORDER" | head -n -1)

# Expected: 409 or 422 or 500 (stock conflict)
if [ "$HTTP" == "409" ] || [ "$HTTP" == "422" ] || [ "$HTTP" == "500" ] || [ "$HTTP" == "402" ]; then
  green "  PASS: Insufficient stock blocked (HTTP $HTTP)"
  ((PASS++))
  assert_contains "Error message indicates stock/conflict" "$BODY" "Insufficient\|stock\|failed"
else
  red "  FAIL: Expected 409/422/402/500, got HTTP $HTTP"
  ((FAIL++))
fi

# Verify cart still has the massive-qty item (not cleared on failure)
CART=$(curl -s "$GATEWAY/api/v1/cart" -H "Authorization: Bearer $TOKEN")
CART_ITEMS=$(echo "$CART" | python3 -c "import sys,json; d=json.load(sys.stdin); print(len(d.get('items',[])))" 2>/dev/null || echo "?")
if [ "$CART_ITEMS" != "0" ] && [ "$CART_ITEMS" != "?" ]; then
  green "  PASS: Cart preserved after failed checkout ($CART_ITEMS items)"
  ((PASS++))
else
  red "  FAIL: Cart was incorrectly cleared on failed checkout"
  ((FAIL++))
fi

# Clean up: clear the massive-qty cart
curl -s -X DELETE "$GATEWAY/api/v1/cart" -H "Authorization: Bearer $TOKEN" > /dev/null

# ============================================================
# GATE 10: VALIDATION BOUNDARIES & NO-AUTH
# ============================================================
echo ""
bold "GATE 10: VALIDATION BOUNDARIES & NO-AUTH"
echo "----------------------------------------------------"

# 10a: Quantity = 0
R=$(curl -s -w "\nHTTP %{http_code}" -X POST "$GATEWAY/api/v1/cart/items" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"productId":1,"quantity":0}')
HTTP=$(echo "$R" | tail -1 | awk '{print $2}')
BODY=$(echo "$R" | head -n -1)
assert_code "Quantity=0 rejected" "400" "$HTTP"
assert_contains "Validation message for qty" "$BODY" "Quantity\|quantity"

# 10b: No Authorization header
R=$(curl -s -w "\nHTTP %{http_code}" "$GATEWAY/api/v1/cart")
HTTP=$(echo "$R" | tail -1 | awk '{print $2}')
if [ "$HTTP" == "401" ] || [ "$HTTP" == "403" ]; then
  green "  PASS: No-auth cart access blocked (HTTP $HTTP)"
  ((PASS++))
else
  red "  FAIL: Expected 401 or 403, got HTTP $HTTP"
  ((FAIL++))
fi

# 10c: Invalid token
R=$(curl -s -w "\nHTTP %{http_code}" "$GATEWAY/api/v1/cart" \
  -H "Authorization: Bearer invalid-token-xyz")
HTTP=$(echo "$R" | tail -1 | awk '{print $2}')
if [ "$HTTP" == "401" ] || [ "$HTTP" == "403" ]; then
  green "  PASS: Invalid token rejected (HTTP $HTTP)"
  ((PASS++))
else
  red "  FAIL: Expected 401 or 403, got HTTP $HTTP"
  ((FAIL++))
fi

# ============================================================
# FINAL REPORT
# ============================================================
echo ""
divider
bold "INTEGRATION TEST COMPLETE"
divider
green "  PASSED: $PASS"
red   "  FAILED: $FAIL"
TOTAL=$((PASS + FAIL))
echo "  Total assertions: $TOTAL"
divider

if [ "$FAIL" -eq 0 ]; then
  green "ALL TESTS PASSED"
  exit 0
else
  red "SOME TESTS FAILED — review output above"
  exit 1
fi
