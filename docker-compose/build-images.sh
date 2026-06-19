#!/bin/bash
set -e
source ../.env 2>/dev/null || true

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

echo "Building all EazyBuy Docker images with Jib..."
echo ""

for svc in "${SERVICES[@]}"; do
  echo "── Building $svc ──"
  (cd "../$svc" && mvn compile jib:dockerBuild -DskipTests -q)
  echo "✅ $svc done"
  echo ""
done

echo "All images built:"
docker images --filter "reference=caonguyen1883/*" --format "  {{.Repository}}:{{.Tag}}  ({{.Size}})"
