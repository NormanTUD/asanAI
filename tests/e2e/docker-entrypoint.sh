#!/bin/bash
set -euo pipefail
info() { if [ "${E2E_VERBOSE_LOGS:-0}" = "1" ]; then printf '%s\n' "$*"; fi; }

cleanup() {
	trap - INT TERM
	echo ""
	echo "[Interrupt] Testlauf unterbrochen. Fortsetzen mit:"
	echo "  tests/e2e/run-docker.sh --continue_from_failed   (oder --resume)"
	if [ -f /var/www/html/e2e-artifacts/last-failed-test.json ]; then
		echo "[Interrupt] Resume-Punkt: $(cat /var/www/html/e2e-artifacts/last-failed-test.json | tr '\n' ' ' | cut -c1-240)"
	fi
	echo "E2E abgebrochen, beende Container-Prozesse..."
	if [ -f /tmp/asanai-e2e-runner.pid ]; then
		_RPID="$(cat /tmp/asanai-e2e-runner.pid 2>/dev/null || true)"
		if [ -n "$_RPID" ]; then
			kill -CONT "-$_RPID" 2>/dev/null || true
			kill -TERM "-$_RPID" 2>/dev/null || true
		fi
	fi
	kill 0 2>/dev/null || true
	exit 130
}
trap cleanup INT TERM

mkdir -p /var/www/html/e2e-artifacts/php-coverage /var/www/html/e2e-artifacts/js-coverage /var/www/html/debuglogs
if [ ! -s /etc/blogpassword ]; then
	printf 'e2e-baseline-%s\n' "$$-$(date +%s)" > /etc/blogpassword
	chmod 644 /etc/blogpassword || true
fi
touch /var/log/asanai_visitors.log /var/log/asanai_referrers.log
chmod 666 /var/log/asanai_visitors.log /var/log/asanai_referrers.log || true
printf 'post_max_size=32M\nupload_max_filesize=16M\n' > /usr/local/etc/php/conf.d/zz-e2e-uploads.ini
chmod -R a+rwX /var/www/html/e2e-artifacts /var/www/html/debuglogs

if [ -t 1 ]; then export E2E_CONSOLE_TTY=1; fi
export ASANAI_E2E_MODE=1
export ASANAI_E2E_COVERAGE_DIR=/var/www/html/e2e-artifacts/php-coverage
export E2E_JS_COVERAGE_DIR=/var/www/html/e2e-artifacts/js-coverage
export E2E_HTML_REPORT=/var/www/html/e2e-artifacts/playwright-report
export E2E_OUTPUT_DIR=/var/www/html/e2e-artifacts/playwright-artifacts
export E2E_JSON_REPORT=/var/www/html/e2e-artifacts/playwright-report.json
export E2E_BASE_URL=http://localhost/
export XDEBUG_MODE=coverage
export E2E_DEBUGLOG_DIR=/var/www/html/debuglogs
export E2E_DURATIONS_FILE=/var/www/html/e2e-artifacts/test-durations.json
export E2E_WORKERS="${E2E_WORKERS:-1}"
rm -rf /tmp/asanai-e2e-locks
export E2E_TEST_GRAPH=/var/www/html/e2e-artifacts/test-graph.json
if ! node /var/www/html/tests/e2e/build-test-graph.mjs --out="$E2E_TEST_GRAPH" >/tmp/asanai-test-graph.log 2>&1; then
	echo "WARN: Testgraph konnte nicht neu gebaut werden; verwende eingecheckten Graphen." >&2
	export E2E_TEST_GRAPH=/var/www/html/tests/e2e/test-graph.json
fi

wait_for_finish_button() {
	echo "[KeepOpen] Container und VNC bleiben offen. Zum Beenden im VNC-Fenster 'Testlauf beenden' klicken oder Ctrl+C drücken."
	while true; do
		if [ -f /tmp/asanai-e2e-finish ]; then
			echo "[KeepOpen] Beenden-Button gedrückt; Container wird beendet."
			break
		fi
		sleep 0.5
	done
}

generate_test_stats() {
	if [ -f /var/www/html/tests/e2e/test-stats.mjs ] && [ -f /var/www/html/e2e-artifacts/playwright-report.json ]; then
		node /var/www/html/tests/e2e/test-stats.mjs \
			--report=/var/www/html/e2e-artifacts/playwright-report.json \
			--groups=/var/www/html/tests/e2e/spec-groups.json \
			--out-dir=/var/www/html/e2e-artifacts >/tmp/asanai-test-stats.log 2>&1 || true
	fi
}

generate_coverage_reports() {
	node js-coverage-report.mjs \
		--dir="$E2E_JS_COVERAGE_DIR" \
		--summary=/var/www/html/e2e-artifacts/js-coverage-summary.md \
		--json=/var/www/html/e2e-artifacts/js-coverage.json || true
	node php-coverage-report.mjs \
		--dir="$ASANAI_E2E_COVERAGE_DIR" \
		--root=/var/www/html \
		--summary=/var/www/html/e2e-artifacts/e2e-php-coverage-summary.md \
		--json=/var/www/html/e2e-artifacts/e2e-php-coverage.json || true
}

start_control_server() {
	rm -f /tmp/asanai-e2e-paused /tmp/asanai-e2e-finish /tmp/asanai-e2e-runner.pid /var/www/html/e2e-artifacts/progress.json /var/www/html/e2e-artifacts/live-progress.json /var/www/html/e2e-artifacts/live-screen.jpg /var/www/html/e2e-artifacts/live-screen.jpg.tmp
	node /var/www/html/tests/e2e/asanai-control-server.mjs >/tmp/asanai-control-server.log 2>&1 &
	CONTROL_SERVER_PID=$!
	for i in $(seq 1 20); do
		if curl -fsS http://127.0.0.1:${E2E_CONTROL_PORT:-6081}/state >/dev/null 2>&1; then break; fi
		sleep 0.2
	done
	if [ "${E2E_HEADED:-0}" != "1" ]; then
		info "Live browser view: http://127.0.0.1:${E2E_HOST_CONTROL_PORT:-6081}/live?run=$(date +%s)"
	fi
}

if [ "${E2E_HEADED:-0}" != "1" ] && [ "${E2E_XVFB:-0}" = "1" ]; then
	export DISPLAY=:99
	Xvfb :99 -screen 0 1600x1100x24 -nolisten tcp -ac >/tmp/xvfb.log 2>&1 &
	XVFB_PID=$!
	for i in $(seq 1 50); do
		if [ -S /tmp/.X11-unix/X99 ]; then break; fi
		sleep 0.2
	done
	sleep 0.2
fi

if [ "${E2E_HEADED:-0}" = "1" ]; then
	export DISPLAY=:99
	Xvfb :99 -screen 0 1600x1100x24 -nolisten tcp -ac >/tmp/xvfb.log 2>&1 &
	XVFB_PID=$!
	for i in $(seq 1 50); do
		if [ -S /tmp/.X11-unix/X99 ]; then break; fi
		sleep 0.2
	done
	sleep 0.5
	if command -v xsetroot >/dev/null 2>&1; then
		DISPLAY=:99 xsetroot -solid '#1b2838' >/dev/null 2>&1 || true
	fi
	DISPLAY=:99 openbox --sm-disable >/tmp/openbox.log 2>&1 &
	OPENBOX_PID=$!
	sleep 1
	x11vnc -display :99 -rfbport 5900 -listen 127.0.0.1 -forever -shared -nopw -noxdamage -quiet >/tmp/x11vnc.log 2>&1 &
	X11VNC_PID=$!
	VNC_WEB=""
	for cand in /usr/share/novnc /usr/share/novnc-pve /usr/share/javascript/novnc; do
		if [ -f "$cand/vnc.html" ]; then VNC_WEB="$cand"; break; fi
	done
	if [ -z "$VNC_WEB" ]; then
		VNC_WEB="$(find /usr/share -maxdepth 4 -type f -name vnc.html 2>/dev/null | head -1 | xargs -r dirname)"
	fi
	if [ -z "$VNC_WEB" ]; then
		echo "WARN: noVNC Web-Root nicht gefunden"
		VNC_WEB=/usr/share/novnc
	fi
	if [ -f /var/www/html/tests/e2e/asanai-control.html ]; then
		cp /var/www/html/tests/e2e/asanai-control.html "$VNC_WEB/asanai-control.html"
	fi
	websockify --web "$VNC_WEB" 0.0.0.0:6080 127.0.0.1:5900 >/tmp/websockify.log 2>&1 &
	WEBSOCKIFY_PID=$!
	start_control_server
	VNC_URL="http://127.0.0.1:${E2E_HOST_VNC_PORT:-6080}/asanai-control.html?control_port=${E2E_HOST_CONTROL_PORT:-6081}"
	echo "Headed browser view: $VNC_URL (webroot $VNC_WEB)"
	for i in $(seq 1 30); do
		if curl -fsS http://127.0.0.1:6080/vnc.html >/dev/null 2>&1; then break; fi
		sleep 0.3
	done
	for i in $(seq 1 30); do
		if (exec 3<>/dev/tcp/127.0.0.1/5900) 2>/dev/null; then exec 3>&- 3<&-; break; fi
		sleep 0.3
	done
	if ! curl -fsS http://127.0.0.1:6080/vnc.html >/dev/null 2>&1; then
		echo "WARN: noVNC antwortet nicht"; tail -20 /tmp/websockify.log /tmp/x11vnc.log 2>/dev/null || true
	fi
	kill -0 "$XVFB_PID" 2>/dev/null || { echo "WARN: Xvfb beendet"; tail -20 /tmp/xvfb.log 2>/dev/null || true; }
	kill -0 "$X11VNC_PID" 2>/dev/null || { echo "WARN: x11vnc beendet"; tail -20 /tmp/x11vnc.log 2>/dev/null || true; }
	kill -0 "$WEBSOCKIFY_PID" 2>/dev/null || { echo "WARN: websockify beendet"; tail -20 /tmp/websockify.log 2>/dev/null || true; }
	RFB_BANNER="$(timeout 3 bash -c 'exec 3<>/dev/tcp/127.0.0.1/5900; dd bs=1 count=12 <&3 2>/dev/null' 2>/dev/null || true)"
	echo "VNC RFB-Banner: ${RFB_BANNER}"
	if [[ "$RFB_BANNER" != RFB* ]]; then
		echo "WARN: x11vnc liefert kein RFB-Banner"; tail -40 /tmp/x11vnc.log /tmp/openbox.log 2>/dev/null || true
	fi
	WS_STATUS="$(curl -s -i --max-time 3 -H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Version: 13' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' http://127.0.0.1:6080/websockify | head -1 | tr -d '\r' || true)"
	echo "VNC WebSocket: ${WS_STATUS}"
	if [[ "$WS_STATUS" != *"101"* ]]; then
		echo "WARN: websockify Handshake fehlgeschlagen"; tail -40 /tmp/websockify.log /tmp/x11vnc.log 2>/dev/null || true
	fi
	echo "VNC bereit. Verbinde dich jetzt mit $VNC_URL - Browser startet in ${E2E_START_DELAY:-5}s..."
	sleep "${E2E_START_DELAY:-5}"
fi
if [ "${E2E_HEADED:-0}" != "1" ] && [ "${E2E_LIVE:-0}" = "1" ]; then
	start_control_server
fi

apache2-foreground >/tmp/apache.log 2>&1 &
for i in $(seq 1 60); do
	if curl -fsS http://127.0.0.1/index.php >/dev/null 2>&1; then break; fi
	sleep 1
done

cd /var/www/html/tests/e2e
PLAY_ARGS=("$@")
COMPLETE_LIST_FILE=/tmp/asanai-complete-specs.txt
: > "$COMPLETE_LIST_FILE"
if [ -f /var/www/html/tests/e2e/spec-groups.json ]; then
	node -e 'const fs=require("fs"); const j=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); for (const s of (j.complete||[])) console.log(String(s).replace(/^specs\//,""));' /var/www/html/tests/e2e/spec-groups.json > "$COMPLETE_LIST_FILE" 2>/dev/null || true
fi
is_complete_spec() {
	local rel="${1#specs/}"
	grep -Fxq "$rel" "$COMPLETE_LIST_FILE" 2>/dev/null
}
order_specs_file() {
	local input="$1"
	local first="${2:-}"
	if [ ! -s "$input" ] || [ ! -f /var/www/html/tests/e2e/order-tests.mjs ]; then
		cat "$input" 2>/dev/null || true
		return 0
	fi
	local output=/tmp/asanai-order-output.txt
	local plan=/var/www/html/e2e-artifacts/test-order.json
	local cmd=(node /var/www/html/tests/e2e/order-tests.mjs --input="$input" --graph="$E2E_TEST_GRAPH" --durations="$E2E_DURATIONS_FILE" --plan-out="$plan")
	if [ -n "$first" ]; then cmd+=(--first="$first"); fi
	if "${cmd[@]}" > "$output" 2>/tmp/asanai-order-error.log && [ -s "$output" ]; then
		cat "$output"
	else
		cat "$input"
	fi
}
SELECTED_SPECS=()
HAS_SELECTION=0
if [ -n "${E2E_CHANGED_FILES_FILE:-}" ] && [ -f "$E2E_CHANGED_FILES_FILE" ]; then
	HAS_SELECTION=1
	SELECTED_LIST_FILE=/tmp/asanai-selected-specs.txt
	node select-tests.mjs --files="$E2E_CHANGED_FILES_FILE" > "$SELECTED_LIST_FILE"
	mapfile -t SELECTED_SPECS < "$SELECTED_LIST_FILE"
	if [ "${E2E_SCOPE:-all}" != "all" ] && [ "${#SELECTED_SPECS[@]}" -gt 0 ]; then
		FILTERED_SELECTED=()
		for spec in "${SELECTED_SPECS[@]}"; do
			if [[ "$spec" == specs/$E2E_SCOPE/* ]]; then FILTERED_SELECTED+=("$spec"); fi
		done
		SELECTED_SPECS=("${FILTERED_SELECTED[@]}")
	fi
	if [ "${#SELECTED_SPECS[@]}" -eq 0 ] && [ "${E2E_ONLY_FAILED:-0}" != "1" ]; then
		info "[Changed] Keine relevanten Tests für die geänderten Dateien – nichts zu tun."
		exit 0
	fi
fi
if [ "${E2E_CONTINUE_FROM_FAILED:-0}" = "1" ]; then
	RESUME_FILE="${E2E_RESUME_FILE:-/var/www/html/e2e-artifacts/last-failed-test.json}"
	if [ ! -f "$RESUME_FILE" ]; then
		echo "FEHLER: Fortsetzungsdatei fehlt: $RESUME_FILE" >&2
		exit 2
	fi
	RESUME_SPEC="$(node -e 'const fs=require("fs"); const j=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); process.stdout.write(String(j.specFile||""));' "$RESUME_FILE")"
	RESUME_TITLE="$(node -e 'const fs=require("fs"); const j=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); process.stdout.write(String(j.title||""));' "$RESUME_FILE")"
	if [ -z "$RESUME_SPEC" ]; then
		echo "FEHLER: Fortsetzungsdatei enthält keine specFile: $RESUME_FILE" >&2
		exit 2
	fi
	RUN_ONLY_FAILED_DONE=0
	if [ "${E2E_ONLY_FAILED:-0}" = "1" ]; then
		GREP_PATTERN="$(node -e 'const fs=require("fs"); const j=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); const t=String(j.title||""); process.stdout.write(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));' "$RESUME_FILE")"
		info "[OnlyFailed] Führe nur fehlgeschlagenen Test aus: ${RESUME_SPEC} › ${RESUME_TITLE}"
		PLAY_ARGS+=("specs/$RESUME_SPEC" "--grep" "$GREP_PATTERN")
		RUN_ONLY_FAILED_DONE=1
	fi
	if [ "${RUN_ONLY_FAILED_DONE:-0}" != "1" ]; then
		case "${E2E_SCOPE:-all}" in
			backend) SPEC_ROOT="specs/backend" ;;
			frontend) SPEC_ROOT="specs/frontend" ;;
			*) SPEC_ROOT="specs" ;;
		esac
		if [ "$HAS_SELECTION" = "1" ] && [ "${#SELECTED_SPECS[@]}" -gt 0 ]; then
			ALL_SPECS=("${SELECTED_SPECS[@]}")
		else
			mapfile -t ALL_SPECS < <(find "$SPEC_ROOT" -type f -name '*.spec.js' | LC_ALL=C sort)
		fi
		RESUME_FILES=()
		FOUND=0
		for spec in "${ALL_SPECS[@]}"; do
			if [ "$FOUND" = "1" ] || [ "$spec" = "$SPEC_ROOT/$RESUME_SPEC" ] || [[ "$spec" == *"/$RESUME_SPEC" ]]; then
				FOUND=1
				RESUME_FILES+=("$spec")
			fi
		done
		if [ "${#RESUME_FILES[@]}" -eq 0 ]; then
			if [ "$HAS_SELECTION" = "1" ] && [ "${#SELECTED_SPECS[@]}" -gt 0 ]; then
				info "[Changed] Letzter Fehler liegt außerhalb der relevanten Auswahl; starte relevante Tests von Anfang."
				RESUME_FILES=("${SELECTED_SPECS[@]}")
			else
				echo "FEHLER: Spec $RESUME_SPEC nicht im Bereich ${E2E_SCOPE:-all} gefunden." >&2
				exit 2
			fi
		fi
		if [ "${E2E_COMPLETE:-0}" != "1" ]; then
			FILTERED_RESUME=()
			SKIPPED_RESUME_COMPLETE=0
			for spec in "${RESUME_FILES[@]}"; do
				if is_complete_spec "$spec"; then
					SKIPPED_RESUME_COMPLETE=$((SKIPPED_RESUME_COMPLETE + 1))
					info "[Complete] Übersprungen (mit --complete ausführen): $spec"
				else
					FILTERED_RESUME+=("$spec")
				fi
			done
			RESUME_FILES=("${FILTERED_RESUME[@]}")
			if [ "${#RESUME_FILES[@]}" -eq 0 ]; then
				info "[Complete] Keine schnellen Folge-Specs mehr – zum Fortsetzen inkl. Complete-Specs --complete verwenden."
				exit 0
			fi
		fi
		printf '%s\n' "${RESUME_FILES[@]}" > /tmp/asanai-order-input.txt
		mapfile -t RESUME_FILES < <(order_specs_file /tmp/asanai-order-input.txt "specs/$RESUME_SPEC")
		info "[Resume] Setze fort ab ${RESUME_SPEC} (${#RESUME_FILES[@]} Spec-Dateien, inkl. fehlgeschlagenem Test: ${RESUME_TITLE})"
		PLAY_ARGS+=("${RESUME_FILES[@]}")
	fi
fi
if [ "${E2E_CONTINUE_FROM_FAILED:-0}" != "1" ] && [ "$HAS_SELECTION" = "1" ] && [ "${#SELECTED_SPECS[@]}" -gt 0 ]; then
	if [ "${E2E_COMPLETE:-0}" != "1" ]; then
		FILTERED_SELECTED=()
		for spec in "${SELECTED_SPECS[@]}"; do
			if is_complete_spec "$spec"; then
				info "[Complete] Übersprungen (mit --complete ausführen): $spec"
			else
				FILTERED_SELECTED+=("$spec")
			fi
		done
		SELECTED_SPECS=("${FILTERED_SELECTED[@]}")
	fi
	if [ "${#SELECTED_SPECS[@]}" -eq 0 ]; then
		info "[Complete] Alle relevanten Specs sind als Complete markiert – mit --complete ausführen. Nichts zu tun."
		exit 0
	fi
	printf '%s\n' "${SELECTED_SPECS[@]}" > /tmp/asanai-order-input.txt
	mapfile -t SELECTED_SPECS < <(order_specs_file /tmp/asanai-order-input.txt)
	info "[Changed] Führe ${#SELECTED_SPECS[@]} relevante Spec-Datei(en) aus."
	PLAY_ARGS+=("${SELECTED_SPECS[@]}")
fi
if [ "${E2E_CONTINUE_FROM_FAILED:-0}" != "1" ] && [ "$HAS_SELECTION" != "1" ]; then
	HAS_EXPLICIT_SPEC=0
	for arg in "${PLAY_ARGS[@]}"; do
		case "$arg" in
			specs/*|*/specs/*|*.spec.js|*.spec.ts|specs) HAS_EXPLICIT_SPEC=1 ;;
		esac
	done
	if [ "$HAS_EXPLICIT_SPEC" != "1" ]; then
		case "${E2E_SCOPE:-all}" in
			backend) SPEC_ROOT="specs/backend" ;;
			frontend) SPEC_ROOT="specs/frontend" ;;
			*) SPEC_ROOT="specs" ;;
		esac
		mapfile -t DEFAULT_SPECS < <(find "$SPEC_ROOT" -type f -name '*.spec.js' | LC_ALL=C sort)
		if [ "${E2E_COMPLETE:-0}" != "1" ]; then
			FILTERED_DEFAULT=()
			SKIPPED_COMPLETE=0
			for spec in "${DEFAULT_SPECS[@]}"; do
				if is_complete_spec "$spec"; then
					SKIPPED_COMPLETE=$((SKIPPED_COMPLETE + 1))
				else
					FILTERED_DEFAULT+=("$spec")
				fi
			done
			DEFAULT_SPECS=("${FILTERED_DEFAULT[@]}")
			info "[Complete] ${SKIPPED_COMPLETE} langsame/Complete-Specs übersprungen (mit --complete ausführen)."
		fi
		if [ "${#DEFAULT_SPECS[@]}" -gt 0 ]; then
			printf '%s\n' "${DEFAULT_SPECS[@]}" > /tmp/asanai-order-input.txt
			mapfile -t DEFAULT_SPECS < <(order_specs_file /tmp/asanai-order-input.txt)
			info "[Run] Standard-Suite: ${#DEFAULT_SPECS[@]} relativ schnelle Specs (Scope: ${E2E_SCOPE:-all})."
			PLAY_ARGS+=("${DEFAULT_SPECS[@]}")
		fi
	fi
fi
set +e
if [ "${E2E_CONTINUE_FROM_FAILED:-0}" != "1" ]; then
	rm -f /var/www/html/e2e-artifacts/last-failed-test.json /var/www/html/e2e-artifacts/failure-screenshots/last-failed-test.json
fi
rm -f /tmp/asanai-e2e-runner.pid /tmp/asanai-e2e-paused /tmp/asanai-e2e-finish
setsid bash -c 'echo $$ > /tmp/asanai-e2e-runner.pid; export DISPLAY=":99"; exec /opt/e2e/node_modules/.bin/playwright test "$@"' _ "${PLAY_ARGS[@]}" &
RUNNER_PID=$!
wait "$RUNNER_PID"
STATUS=$?
set -e

if [ "$STATUS" -ne 0 ]; then
	echo "============================================================"
	echo "E2E FEHLGESCHLAGEN (Exit-Code $STATUS) - Testlauf sofort beendet."
	echo "Details stehen direkt oben in der Playwright-Ausgabe."
	echo "============================================================"
	if [ "${E2E_DEBUG_LOGS:-0}" = "1" ]; then
		echo "--- Apache log (tail, E2E_DEBUG_LOGS=1) ---"
		tail -100 /tmp/apache.log || true
		if [ "${E2E_HEADED:-0}" = "1" ]; then
			echo "--- VNC logs ---"
			tail -40 /tmp/x11vnc.log /tmp/websockify.log 2>/dev/null || true
		fi
	elif [ -f /tmp/apache.log ] && grep -Eq '" 5[0-9][0-9] |PHP (Fatal|Parse) error|Uncaught ' /tmp/apache.log; then
		echo "--- Apache log (nur harte Serverfehler) ---"
		grep -E '" 5[0-9][0-9] |PHP (Fatal|Parse) error|Uncaught ' /tmp/apache.log | tail -30
	fi
	if [ -f /var/www/html/e2e-artifacts/last-failed-test.json ]; then
		FAILED_SPEC="$(node -e 'const fs=require("fs"); const j=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); process.stdout.write(String(j.specFile||""));' /var/www/html/e2e-artifacts/last-failed-test.json)"
		FAILED_TITLE="$(node -e 'const fs=require("fs"); const j=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); process.stdout.write(String(j.title||""));' /var/www/html/e2e-artifacts/last-failed-test.json)"
		echo "Nur den fehlgeschlagenen Test lokal erneut ausführen:"
		echo "  tests/e2e/run-docker.sh --headed --only-failed"
		echo "Ab dem fehlgeschlagenen Test fortsetzen:"
		echo "  tests/e2e/run-docker.sh --headed --continue_from_failed   (oder --resume)"
		echo "Fehlgeschlagener Test: ${FAILED_SPEC} › ${FAILED_TITLE}"
	fi
	if [ -f /var/www/html/e2e-artifacts/failure-logs/summary.log ]; then
		echo "Fehlerlogs: /var/www/html/e2e-artifacts/failure-logs/summary.log"
	fi
	generate_coverage_reports
	generate_test_stats
	if [ "${E2E_KEEP_OPEN:-0}" = "1" ]; then
		wait_for_finish_button
	fi
	exit "$STATUS"
fi

generate_coverage_reports
generate_test_stats

rm -f /var/www/html/e2e-artifacts/last-failed-test.json /var/www/html/e2e-artifacts/failure-screenshots/last-failed-test.json

if [ "${E2E_HEADED:-0}" = "1" ] || [ "${E2E_LIVE:-0}" = "1" ]; then
	if [ "${E2E_KEEP_OPEN:-0}" = "1" ]; then
		wait_for_finish_button
	fi
	HOLD="${E2E_HOLD_SECONDS:-30}"
	if [ "$HOLD" != "0" ]; then
		if [ "${E2E_HEADED:-0}" = "1" ]; then
			info "Headed browser bleibt noch ${HOLD}s unter http://localhost:${E2E_HOST_VNC_PORT:-6080}/asanai-control.html sichtbar..."
		else
			info "Live-Ansicht bleibt noch ${HOLD}s unter http://localhost:${E2E_HOST_CONTROL_PORT:-6081}/live sichtbar..."
		fi
		sleep "$HOLD"
	fi
fi
exit "$STATUS"
