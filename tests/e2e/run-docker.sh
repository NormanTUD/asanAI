#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
info() { if [ "${E2E_VERBOSE_LOGS:-0}" = "1" ]; then printf '%s\n' "$*"; fi; }
OUT="${E2E_OUT_DIR:-$ROOT/e2e-artifacts}"
HEADED=0
LIVE="${E2E_LIVE:-}"
SCOPE=all
SEEN_SCOPE=""
CONTINUE_FROM_FAILED=0
ONLY_FAILED=0
KEEP_OPEN=0
CHANGED=0
CHANGED_BASE="${E2E_CHANGED_BASE:-}"
COMPLETE="${E2E_COMPLETE:-0}"
KEEP_GOING="${E2E_KEEP_GOING:-1}"
CI_MODE=0
FORCE_BUILD=0
PARALLEL=
WORKERS="${E2E_WORKERS:-1}"
HELP=0
PLAY_ARGS=()
BUILD_ARGS=()

show_help() {
	cat <<'EOF'
asanAI E2E Testlauf (Playwright + Docker)

Aufruf:
  tests/e2e/run-docker.sh [Optionen] [Playwright-Argumente]

Optionen:
  --headed                      Browser sichtbar im VNC-Control-Fenster starten
  --live                        Live-URL erzwingen (lokal Standard; Screenshot-Stream + HUD)
  --no-live                     Live-URL deaktivieren
  --backend                     Nur Backend-Specs (Server/API/Sicherheit) ausführen
  --frontend                    Nur Frontend-Specs (Toolkit/UI/Features) ausführen
  --ci                          Playwright-CI-Modus (kein interaktives Verhalten)
  --complete                    Auch langsame/aufwändige Complete-Specs ausführen (Standard: nur schnelle Specs)
  --parallel[=N]                Lokal sicher parallelisieren (Standard N: min(4, CPU-Kerne))
  --jobs=N                      Alias für --parallel=N
  --keep-going                  Nach Fehlern weiterlaufen (Standard; alle Tests werden ausgeführt)
  --fail-fast                   Beim ersten Fehler stoppen
  --stop-on-failure             Alias für --fail-fast
  --continue_from_failed        Ab dem zuletzt gespeicherten Test fortsetzen
  --continue                     Alias für --continue_from_failed
  --resume                      Alias für --continue_from_failed
  --only-failed                 Nur den zuletzt fehlgeschlagenen Test ausführen
  --changed                     Nur Specs zu geänderten Git-Dateien ausführen
  --relevant                    Alias für --changed
  --only-changed                Alias für --changed
  --changed-base=REF            Git-Basis für --changed (Standard in CI HEAD~1)
  --rebuild                     Docker-Image neu bauen erzwingen
  --no-cache                    Docker-Image ohne Build-Cache neu bauen
  -h, --help                    Diese Hilfe sofort anzeigen und beenden
  --keep-open                   Container/Live-Ansicht nach dem Lauf offen halten

Beispiele:
  tests/e2e/run-docker.sh --headed
  tests/e2e/run-docker.sh --headed --complete
  tests/e2e/run-docker.sh --ci --complete --live
  tests/e2e/run-docker.sh --headed --parallel --complete
  tests/e2e/run-docker.sh --parallel=3 --backend
  tests/e2e/run-docker.sh --headed --keep-going
  tests/e2e/run-docker.sh --headed --continue_from_failed
  tests/e2e/run-docker.sh --headed --only-failed
  tests/e2e/run-docker.sh --backend --changed
  tests/e2e/run-docker.sh --headed --keep-open
  tests/e2e/run-docker.sh -- specs/frontend/00-boot-and-public-pages.spec.js

Wichtige Umgebungsvariablen:
  E2E_OUT_DIR                   Ausgabeverzeichnis (Standard: ./e2e-artifacts)
  E2E_VNC_PORT                  Host-Port für noVNC/VNC-Control (Standard: 6080)
  E2E_CONTROL_PORT              Host-Port für Control-Server/Live-URL (Standard: 6081)
  E2E_LIVE=1|0                  Entspricht --live/--no-live (lokal Standard 1, in CI 0)
  E2E_LIVE_SCREEN_INTERVAL_MS   Screenshot-Abstand der Live-Ansicht (Standard: 600)
  E2E_START_DELAY               Startverzögerung des headed Browsers (Sekunden, Standard: 5)
  E2E_HOLD_SECONDS              Nachlaufzeit für Live-Ansicht (Sekunden, Standard: 30)
  E2E_KEEP_OPEN=1               Container nach Lauf offen halten
  E2E_SKIP_BUILD=1              Vorhandenes Docker-Image verwenden
  E2E_SLOW_MO                   Slow-Motion-Ms pro Aktion (Standard headed: 15)
  E2E_STEP_DELAY                Verzögerung pro Schritt in Ms (Standard headed: 15)
  E2E_VIDEO=1                   Videoaufzeichnung bei Fehlschlag aktivieren
  E2E_TRACE=1                   Trace-Aufzeichnung bei Fehlschlag aktivieren
  E2E_JS_COVERAGE_ALL=1         JS-Coverage auch für Backend-Specs sammeln
  E2E_WORKERS=N                 Anzahl paralleler Playwright-Worker (Standard: 1)
  E2E_PARALLEL_JOBS=N           Obergrenze für --parallel ohne Zahl
  E2E_LOCK_TIMEOUT_MS=600000    Timeout für gemeinsame Ressourcen-Locks
  E2E_RESOURCE_LOCKS=0          Ressourcen-Locks deaktivieren (nur zum Debuggen)
  E2E_COMPLETE=1                Entspricht --complete
  E2E_KEEP_GOING=0              Standard deaktivieren und beim ersten Fehler stoppen
  E2E_FAIL_FAST=1               Entspricht --fail-fast / --stop-on-failure
  E2E_DEBUG_LOGS=1              Apache-/VNC-Logs bei Fehlern ausgeben
  E2E_VERBOSE_LOGS=1            Ausführlichere Testdiagnosen
  E2E_VERBOSE_CONSOLE=1         Zusätzliche Browser-Konsolenlogs
  E2E_TRANSIENT_PROGRESS=0      Einzeilige Live-Fortschrittsanzeige deaktivieren
  E2E_MAX_LOADING_TIME_SECONDS  Erlaubte Boot-Zeit im Browser (Standard: 120)
  E2E_NO_SOUND=1                Kein Sound bei Erfolg/Fehlschlag

Hinweis:
  Der Fortschritt wird nach jedem Test in e2e-artifacts/last-failed-test.json
  (gitignored) gespeichert; --continue_from_failed setzt dort wieder fort.
  Die Live-Ansicht hat die Tabs Live, Graph und Tests; der Graph wird aus
  tests/e2e/test-graph.config.json gebaut (node tests/e2e/build-test-graph.mjs).
  --parallel aktiviert mehrere Playwright-Worker; gemeinsame Testressourcen
  werden über exklusive/geteilte Locks automatisch serialisiert. Die Reihenfolge
  nutzt bisherige Dauern (e2e-artifacts/test-durations.json): schnelle
  unabhängige Specs zuerst, langsame und abhängige Specs später.
  Unbekannte Argumente werden direkt an `playwright test` weitergegeben,
  z. B. Spec-Pfade, --grep, --max-failures oder --list.
EOF
}

play_failure_sound() {
	if [ -n "${CI:-}" ] || [ -n "${GITHUB_ACTIONS:-}" ] || [ -n "${GITLAB_CI:-}" ] || [ -n "${JENKINS_URL:-}" ] || [ "${E2E_NO_SOUND:-0}" = "1" ]; then
		return 0
	fi
	for sound in \
		/usr/share/sounds/freedesktop/stereo/dialog-error.oga \
		/usr/share/sounds/freedesktop/stereo/bell.oga \
		/usr/share/sounds/gnome/default/alerts/drip.ogg \
		/usr/share/sounds/ubuntu/stereo/dialog-error.ogg \
		/usr/share/sounds/ubuntu/stereo/bell.ogg \
		/usr/share/sounds/alsa/Front_Center.wav; do
		[ -f "$sound" ] || continue
		if command -v paplay >/dev/null 2>&1 && paplay "$sound" >/dev/null 2>&1; then return 0; fi
		if command -v pw-play >/dev/null 2>&1 && pw-play "$sound" >/dev/null 2>&1; then return 0; fi
		if command -v aplay >/dev/null 2>&1 && aplay -q "$sound" >/dev/null 2>&1; then return 0; fi
	done
	if command -v canberra-gtk-play >/dev/null 2>&1 && canberra-gtk-play -i dialog-error >/dev/null 2>&1; then return 0; fi
	if command -v play >/dev/null 2>&1 && play -q -n synth 0.18 sin 440 >/dev/null 2>&1; then return 0; fi
	printf '\a' >/dev/tty 2>/dev/null || printf '\a'
	return 0
}

play_success_sound() {
	if [ -n "${CI:-}" ] || [ -n "${GITHUB_ACTIONS:-}" ] || [ -n "${GITLAB_CI:-}" ] || [ -n "${JENKINS_URL:-}" ] || [ "${E2E_NO_SOUND:-0}" = "1" ]; then
		return 0
	fi
	for sound in \
		/usr/share/sounds/freedesktop/stereo/complete.oga \
		/usr/share/sounds/freedesktop/stereo/dialog-ok.oga \
		/usr/share/sounds/freedesktop/stereo/message.oga \
		/usr/share/sounds/ubuntu/stereo/dialog-ok.ogg \
		/usr/share/sounds/ubuntu/stereo/message.ogg; do
		[ -f "$sound" ] || continue
		if command -v paplay >/dev/null 2>&1 && paplay "$sound" >/dev/null 2>&1; then return 0; fi
		if command -v pw-play >/dev/null 2>&1 && pw-play "$sound" >/dev/null 2>&1; then return 0; fi
		if command -v aplay >/dev/null 2>&1 && aplay -q "$sound" >/dev/null 2>&1; then return 0; fi
	done
	if command -v canberra-gtk-play >/dev/null 2>&1 && canberra-gtk-play -i complete >/dev/null 2>&1; then return 0; fi
	if command -v play >/dev/null 2>&1 && play -q -n synth 0.12 sin 523 : synth 0.16 sin 659 >/dev/null 2>&1; then return 0; fi
	printf '\a' >/dev/tty 2>/dev/null || printf '\a'
	return 0
}

for arg in "$@"; do
	case "$arg" in
		-h|--help) HELP=1 ;;
		--headed) HEADED=1; PLAY_ARGS+=("$arg") ;;
		--live|--live-url) LIVE=1 ;;
		--no-live|--no_live) LIVE=0 ;;
		--ci) CI_MODE=1 ;;
		--complete|--complete-all) COMPLETE=1 ;;
		--keep-going|--keep_going|--continue-on-failure|--continue_on_failure) KEEP_GOING=1 ;;
		--fail-fast|--fail_fast|--stop-on-failure|--stop_on_failure) KEEP_GOING=0 ;;
		--parallel) PARALLEL=auto ;;
		--parallel=*) PARALLEL="${arg#*=}" ;;
		--jobs=*) PARALLEL="${arg#*=}" ;;
		--frontend) [ -n "$SEEN_SCOPE" ] && [ "$SEEN_SCOPE" != "frontend" ] && { echo "Bitte nur eines von --frontend/--backend angeben." >&2; exit 2; }; SCOPE=frontend; SEEN_SCOPE=frontend ;;
		--backend) [ -n "$SEEN_SCOPE" ] && [ "$SEEN_SCOPE" != "backend" ] && { echo "Bitte nur eines von --frontend/--backend angeben." >&2; exit 2; }; SCOPE=backend; SEEN_SCOPE=backend ;;
		--continue|--continue_from_failed|--continue-from-failed|--resume|--resume-from-last|--resume_from_last) CONTINUE_FROM_FAILED=1 ;;
		--only-failed|--only_failed) ONLY_FAILED=1; CONTINUE_FROM_FAILED=1 ;;
		--keep-open) KEEP_OPEN=1 ;;
		--changed|--relevant|--only-changed) CHANGED=1 ;;
		--changed-base=*) CHANGED_BASE="${arg#*=}"; CHANGED=1 ;;
		--rebuild) FORCE_BUILD=1 ;;
		--no-cache) BUILD_ARGS+=("--no-cache"); FORCE_BUILD=1 ;;
		*) PLAY_ARGS+=("$arg") ;;
	esac
done

if [ "$HELP" = "1" ]; then
	show_help
	exit 0
fi

if [ -n "$PARALLEL" ]; then
	if [ "$PARALLEL" = "auto" ]; then
		DETECTED_CPUS="$(nproc 2>/dev/null || echo 2)"
		if [ "$DETECTED_CPUS" -lt 2 ]; then DETECTED_CPUS=2; fi
		if [ "$DETECTED_CPUS" -gt 4 ]; then DETECTED_CPUS=4; fi
		WORKERS="${E2E_PARALLEL_JOBS:-$DETECTED_CPUS}"
	else
		WORKERS="$PARALLEL"
	fi
fi
case "$WORKERS" in
	''|*[!0-9]*) echo "Ungültige Worker-Anzahl: $WORKERS" >&2; exit 2 ;;
esac
if [ "$WORKERS" -lt 1 ]; then echo "Worker-Anzahl muss mindestens 1 sein." >&2; exit 2; fi

if [ -z "$LIVE" ]; then
	if [ -n "${CI:-}" ] || [ -n "${GITHUB_ACTIONS:-}" ] || [ -n "${GITLAB_CI:-}" ] || [ -n "${JENKINS_URL:-}" ]; then
		LIVE=0
	else
		LIVE=1
	fi
fi

mkdir -p "$OUT/debuglogs"
if [ "${E2E_CHANGED:-0}" = "1" ]; then CHANGED=1; fi
if [ "$CHANGED" = "1" ]; then
	CHANGED_FILE="$OUT/changed-files.txt"
	: > "$CHANGED_FILE"
	if git -C "$ROOT" rev-parse --git-dir >/dev/null 2>&1; then
		BASE="$CHANGED_BASE"
		if [ -z "$BASE" ]; then
			for cand in "${CI_MERGE_REQUEST_DIFF_BASE_SHA:-}" "${CI_COMMIT_BEFORE_SHA:-}"; do
				if [ -n "$cand" ] && [ "$cand" != "0000000000000000000000000000000000000000" ]; then BASE="$cand"; break; fi
			done
		fi
		if [ -z "$BASE" ] && { [ -n "${CI:-}" ] || [ -n "${GITHUB_ACTIONS:-}" ]; }; then
			BASE="$(git -C "$ROOT" rev-parse HEAD~1 2>/dev/null || true)"
		fi
		if [ -n "$BASE" ]; then
			git -C "$ROOT" diff --name-only "$BASE" -- >> "$CHANGED_FILE" 2>/dev/null || true
		fi
		git -C "$ROOT" diff --name-only -- >> "$CHANGED_FILE" 2>/dev/null || true
		git -C "$ROOT" diff --cached --name-only -- >> "$CHANGED_FILE" 2>/dev/null || true
		git -C "$ROOT" ls-files --others --exclude-standard >> "$CHANGED_FILE" 2>/dev/null || true
		sort -u -o "$CHANGED_FILE" "$CHANGED_FILE"
	else
		echo "WARN: --changed benötigt ein Git-Repository." >&2
	fi
fi
if [ "$CONTINUE_FROM_FAILED" = "1" ]; then
	if [ ! -f "$OUT/last-failed-test.json" ] && [ -f "$OUT/failure-screenshots/last-failed-test.json" ]; then
		cp "$OUT/failure-screenshots/last-failed-test.json" "$OUT/last-failed-test.json"
	fi
	if [ ! -f "$OUT/last-failed-test.json" ]; then
		echo "WARNUNG: Keine last-failed-test.json gefunden; --continue_from_failed ignoriert, Testlauf startet von Anfang." >&2
		CONTINUE_FROM_FAILED=0
	fi
fi
NEED_BUILD=0
if ! docker image inspect asanai-e2e >/dev/null 2>&1; then
	NEED_BUILD=1
else
	EXPECTED_LAYOUT="$(grep -m1 '^LABEL asanai\.e2e\.layout=' "$ROOT/tests/e2e/Dockerfile" | cut -d= -f2 | tr -d '[:space:]')"
	IMG_LAYOUT="$(docker image inspect --format '{{index .Config.Labels "asanai.e2e.layout"}}' asanai-e2e 2>/dev/null || true)"
	if [ -z "$EXPECTED_LAYOUT" ] || [ "$IMG_LAYOUT" != "$EXPECTED_LAYOUT" ]; then NEED_BUILD=1; fi
fi
if [ "$FORCE_BUILD" = "1" ]; then NEED_BUILD=1; fi
if [ "${E2E_SKIP_BUILD:-0}" != "1" ] && [ "$NEED_BUILD" = "1" ]; then
	docker build "${BUILD_ARGS[@]}" -t asanai-e2e -f "$ROOT/tests/e2e/Dockerfile" "$ROOT/tests/e2e"
fi

RUN_ARGS=(
	--rm --init
	-v "$ROOT:/var/www/html"
	-v "$OUT:/var/www/html/e2e-artifacts"
	-v "$OUT/debuglogs:/var/www/html/debuglogs"
	-v "$ROOT/tests/e2e/docker-entrypoint.sh:/usr/local/bin/asanai-e2e-entrypoint:ro"
	-e "E2E_SCOPE=${SCOPE}"
	-e "E2E_WORKERS=${WORKERS}"
	-e "E2E_KEEP_GOING=${KEEP_GOING}"
	-e E2E_XVFB=1
)
if [ "$CI_MODE" = "1" ]; then
	RUN_ARGS+=(-e CI=1 -e E2E_LIVE_PROGRESS=0 -e E2E_NO_SOUND=1)
fi
if [ "$CHANGED" = "1" ]; then
	RUN_ARGS+=(-e "E2E_CHANGED_FILES_FILE=/var/www/html/e2e-artifacts/changed-files.txt")
fi
if [ "$CONTINUE_FROM_FAILED" = "1" ]; then
	RUN_ARGS+=(-e E2E_CONTINUE_FROM_FAILED=1 -e E2E_RESUME_FILE=/var/www/html/e2e-artifacts/last-failed-test.json)
fi
if [ "$ONLY_FAILED" = "1" ]; then
	RUN_ARGS+=(-e E2E_ONLY_FAILED=1)
fi
if [ "$KEEP_OPEN" = "1" ]; then
	RUN_ARGS+=(-e E2E_KEEP_OPEN=1)
fi
if [ -t 0 ] && [ -t 1 ]; then
	RUN_ARGS+=(-it)
fi
if [ "$COMPLETE" = "1" ]; then RUN_ARGS+=(-e E2E_COMPLETE=1); fi
for variable in E2E_DEBUG_LOGS E2E_VERBOSE_LOGS E2E_VERBOSE_CONSOLE E2E_TRANSIENT_PROGRESS E2E_LOCK_TIMEOUT_MS E2E_LOCK_STALE_MS E2E_RESOURCE_LOCKS E2E_MAX_LOADING_TIME_SECONDS E2E_JS_COVERAGE_ALL E2E_TRACE E2E_VIDEO E2E_LIVE_SCREEN_INTERVAL_MS; do
	if [ -n "${!variable:-}" ]; then RUN_ARGS+=(-e "$variable=${!variable}"); fi
done
if [ "$HEADED" = "1" ] || [ "$LIVE" = "1" ]; then
	CONTROL_PORT="${E2E_CONTROL_PORT:-6081}"
	RUN_ARGS+=(-e E2E_LIVE=1 -e "E2E_HOST_CONTROL_PORT=${CONTROL_PORT}" -e "E2E_HOLD_SECONDS=${E2E_HOLD_SECONDS:-30}" -p "127.0.0.1:${CONTROL_PORT}:6081")
fi
if [ "$HEADED" = "1" ]; then
	VNC_PORT="${E2E_VNC_PORT:-6080}"
	RUN_ARGS+=(-e E2E_HEADED=1 -e "E2E_HOST_VNC_PORT=${VNC_PORT}" -p "127.0.0.1:${VNC_PORT}:6080")
	info "Starte Container... die VNC-URL erscheint, sobald Xvfb/noVNC bereit sind."
elif [ "$LIVE" = "1" ]; then
	info "Starte Container... die Live-URL erscheint, sobald der Control-Server bereit ist."
fi

info "E2E-Bereich: ${SCOPE} (backend = Server/API/Sicherheit, frontend = Toolkit/UI/Features)"
if [ "$WORKERS" -gt 1 ]; then
	info "Parallel: ${WORKERS} Worker mit ressourcenbewussten Test-Locks (gemeinsame Testzustände werden serialisiert)."
fi
set +e
docker run "${RUN_ARGS[@]}" asanai-e2e "${PLAY_ARGS[@]}"
RUN_EXIT=$?
set -e
if [ "$RUN_EXIT" -eq 0 ]; then
	play_success_sound
elif [ "$RUN_EXIT" -ne 130 ] && [ "$RUN_EXIT" -ne 143 ]; then
	play_failure_sound
fi
exit "$RUN_EXIT"
