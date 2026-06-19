#!/bin/bash
PROJECT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT"
source .env 2>/dev/null || true

SERVICES=(
  eurekaserver
  identityservice
  productservice
  cartservice
  orderservice
  paymentservice
  mediaservice
  gatewayserver
)

case "${1:-start}" in
  start)
    echo "Starting Eureka..."
    (cd "$PROJECT/eurekaserver" && mvn spring-boot:run -q > /tmp/eureka.log 2>&1 &)
    sleep 15
    echo "Starting 6 services..."
    for svc in identityservice productservice cartservice orderservice paymentservice mediaservice; do
      (cd "$PROJECT/$svc" && mvn spring-boot:run -q > "/tmp/${svc}.log" 2>&1 &)
    done
    sleep 25
    echo "Starting Gateway..."
    (cd "$PROJECT/gatewayserver" && mvn spring-boot:run -q > /tmp/gateway.log 2>&1 &)
    sleep 25
    echo "=== Status ==="
    ss -tlnp | grep -E "8761|808[0-69]" | sort -t: -k2 -n
    ;;
  stop)
    echo "Stopping all..."
    pkill -f "EurekaserverApplication" 2>/dev/null
    pkill -f "IdentityserviceApplication" 2>/dev/null
    pkill -f "ProductserviceApplication" 2>/dev/null
    pkill -f "CartserviceApplication" 2>/dev/null
    pkill -f "OrderserviceApplication" 2>/dev/null
    pkill -f "PaymentserviceApplication" 2>/dev/null
    pkill -f "MediaserviceApplication" 2>/dev/null
    pkill -f "GatewayserverApplication" 2>/dev/null
    sleep 2
    echo "Stopped."
    ;;
  status)
    ss -tlnp | grep -E "8761|808[0-69]" | sort -t: -k2 -n
    ;;
  *)
    echo "Usage: run.sh [start|stop|status]"
    ;;
esac
