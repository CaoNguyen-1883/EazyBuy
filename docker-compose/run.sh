#!/bin/bash
set -e
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

RED='\033[31m'; GREEN='\033[32m'; YELLOW='\033[33m'; BOLD='\033[1m'; NC='\033[0m'
log()  { echo -e "${GREEN}[INFO]${NC}  $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC}  $1"; }
err()  { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }
step() { echo ""; echo -e "${BOLD}── $1 ──${NC}"; }

SERVICES=( eurekaserver identityservice productservice cartservice orderservice paymentservice mediaservice gatewayserver )
source ../.env 2>/dev/null || warn ".env not found, using defaults"

case "${1:-up}" in
  up)    ACTION="up -d" ;;
  down)  ACTION="down" ;;
  build) ACTION="build-only" ;;
  restart) ACTION="restart-only" ;;
  *)     err "Usage: run.sh [up|down|build|restart]" ;;
esac

# ── BUILD ──────────────────────────────────────────
if [ "$ACTION" = "build-only" ]; then
  for svc in "${SERVICES[@]}"; do
    step "Building $svc"
    (cd "../../$svc" && mvn compile jib:dockerBuild -DskipTests -q) || err "$svc build failed"
    log "$svc built"
  done
  log "All images built"
  docker images --filter "reference=caonguyen1883/*" --format "  {{.Repository}}:{{.Tag}}  ({{.Size}})"
  exit 0
fi

# ── RESTART ONLY ───────────────────────────────────
if [ "$ACTION" = "restart-only" ]; then
  step "Restarting all services"
  docker compose -f docker-compose.yml down
  docker compose -f docker-compose.yml up -d
  log "All services restarted"
  docker compose -f docker-compose.yml ps
  exit 0
fi

# ── BUILD + UP ──────────────────────────────────────
if [ "$ACTION" = "up -d" ]; then
  step "Building Docker images"
  for svc in "${SERVICES[@]}"; do
    echo -n "  $svc... "
    (cd "../../$svc" && mvn compile jib:dockerBuild -DskipTests -q) && echo "✅" || err "$svc build failed"
  done
  log "All images built"

  step "Starting containers"
  docker compose -f docker-compose.yml up -d
  log "All services started"

  step "Status"
  docker compose -f docker-compose.yml ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}" 2>/dev/null || docker compose -f docker-compose.yml ps
fi

# ── DOWN ────────────────────────────────────────────
if [ "$ACTION" = "down" ]; then
  step "Stopping all services"
  docker compose -f docker-compose.yml down
  log "All services stopped"
fi
