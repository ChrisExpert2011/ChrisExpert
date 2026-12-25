#!/usr/bin/env bash
set -euo pipefail
WORKDIR="/workspaces/ChrisExpert"
BRIDGE_DIR="/tmp/devstudio-terminal-bridge"
INSTALL_DIR="$HOME/.local/share/expert-agent/opencode"
LOCAL_BIN="$HOME/.local/bin"
mkdir -p "$INSTALL_DIR" "$LOCAL_BIN" "$BRIDGE_DIR"
if [[ -z "${GITHUB_TOKEN:-}" || -z "${CODESPACE_NAME:-}" || -z "${DEVSTUDIO_PROJECT_ID:-}" || -z "${DEVSTUDIO_BOOTSTRAP_URL:-}" ]]; then echo "DevStudio Expert Agent bootstrap environment is incomplete." >&2; exit 1; fi
bootstrap_json="$(curl --silent --show-error --fail --retry 5 --retry-all-errors --retry-delay 2 --retry-max-time 30 --max-time 30 -H "Authorization: Bearer ${GITHUB_TOKEN}" "${DEVSTUDIO_BOOTSTRAP_URL}/api/devstudio/codespaces/bootstrap?projectId=${DEVSTUDIO_PROJECT_ID}&codespaceName=${CODESPACE_NAME}")"
export OPENCODE_SERVER_PASSWORD="$(node -e 'let data="";process.stdin.on("data",c=>data+=c).on("end",()=>process.stdout.write(JSON.parse(data).password))' <<< "$bootstrap_json")"
export TERMINAL_TOKEN="$(node -e 'let data="";process.stdin.on("data",c=>data+=c).on("end",()=>process.stdout.write(JSON.parse(data).terminalToken))' <<< "$bootstrap_json")"
export EXPERT_AGENT_ACTION_TOKEN="$(node -e 'let data="";process.stdin.on("data",c=>data+=c).on("end",()=>process.stdout.write(JSON.parse(data).actionToken))' <<< "$bootstrap_json")"
if [[ -z "$OPENCODE_SERVER_PASSWORD" || -z "$TERMINAL_TOKEN" || -z "$EXPERT_AGENT_ACTION_TOKEN" ]]; then echo "DevStudio did not issue complete private runtime credentials." >&2; exit 1; fi
if [[ ! -f "$INSTALL_DIR/.release-installed" ]]; then
  release_json="$(curl --silent --show-error --fail --retry 4 --retry-all-errors --retry-delay 2 --max-time 30 -H "Accept: application/vnd.github+json" -H "X-GitHub-Api-Version: 2022-11-28" https://api.github.com/repos/expertsteam802/Expert-Agent/releases/latest)"
  mapfile -t asset_meta < <(RELEASE_JSON="$release_json" node -e 'const r=JSON.parse(process.env.RELEASE_JSON||"{}");const a=(r.assets||[]).find(x=>x.name==="expert-agent-opencode-linux-x64.tar.gz");if(!a||!/^sha256:[a-f0-9]{64}$/i.test(a.digest||"")||!Number.isSafeInteger(a.size)||a.size<1||a.size>200*1024*1024||!/^https:\/\/github\.com\/expertsteam802\/Expert-Agent\/releases\/download\//.test(a.browser_download_url||""))process.exit(2);console.log(a.browser_download_url);console.log(a.digest.slice(7).toLowerCase());console.log(a.size)')
  if [[ "${#asset_meta[@]}" -ne 3 ]]; then echo "The latest Expert Agent release is missing a trusted Linux x64 binary and SHA-256 digest." >&2; exit 1; fi
  archive="$HOME/.cache/expert-agent-opencode-linux-x64.tar.gz"
  mkdir -p "$(dirname "$archive")"
  curl --silent --show-error --fail --location --retry 5 --retry-all-errors --retry-delay 2 --max-time 180 "${asset_meta[0]}" -o "$archive"
  [[ "$(stat -c %s "$archive")" == "${asset_meta[2]}" ]] || { echo "Expert Agent release size verification failed." >&2; exit 1; }
  echo "${asset_meta[1]}  $archive" | sha256sum --check --status || { echo "Expert Agent release checksum verification failed." >&2; exit 1; }
  tar -xzf "$archive" -C "$INSTALL_DIR"
  touch "$INSTALL_DIR/.release-installed"
fi
OPENCODE_BIN="$(find "$INSTALL_DIR" -type f -name opencode -perm /111 -print -quit)"
if [[ -z "$OPENCODE_BIN" ]]; then echo "The Expert Agent release does not contain its Linux executable." >&2; exit 1; fi
"$OPENCODE_BIN" --version | grep -qi expert-agent || { echo "The downloaded executable is not the branded Expert Agent build." >&2; exit 1; }
cat > "$LOCAL_BIN/opencode" <<EOF
#!/usr/bin/env bash
if [[ -d "/workspaces/ChrisExpert/.git" ]] && [[ -z "\$(git -C "/workspaces/ChrisExpert" status --porcelain --untracked-files=all -- . ":!.experts-terminal-cli-state" ":!.experts-terminal-tty*" ":!.experts-terminal-session.md" ":!.experts-terminal-bridge/**" ":!.expert-agent/**" ":!.kilo/**" ":!.opencode/**")" ]]; then git -C "/workspaces/ChrisExpert" pull --ff-only --quiet >/dev/null 2>&1 || true; fi
exec env OPENCODE_PASSWORD="\$(cat "$HOME/.config/expert-agent/server-password")" "$OPENCODE_BIN" --server http://127.0.0.1:4096 "\$@"
EOF
chmod 700 "$LOCAL_BIN/opencode"
ln -sfn "$OPENCODE_BIN" "$LOCAL_BIN/expert-agent"
export PATH="$LOCAL_BIN:$PATH"
if ! curl --silent --fail --user "opencode:${OPENCODE_SERVER_PASSWORD}" http://127.0.0.1:4096/api/info >/dev/null 2>&1; then
  OPENCODE_SERVER_PASSWORD="$OPENCODE_SERVER_PASSWORD" nohup "$OPENCODE_BIN" serve --hostname 0.0.0.0 --port 4096 --cors https://expertsteam.us.ci >"$HOME/.expert-agent-server.log" 2>&1 </dev/null &
  ready=0
  for attempt in $(seq 1 60); do
    if curl --silent --fail --user "opencode:${OPENCODE_SERVER_PASSWORD}" http://127.0.0.1:4096/api/info >/dev/null 2>&1; then ready=1; break; fi
    sleep 1
  done
  if [[ "$ready" != "1" ]]; then echo "Expert Agent server did not become ready. Check ~/.expert-agent-server.log in this Codespace." >&2; exit 1; fi
fi
  mkdir -p "$HOME/.config/expert-agent"
  printf "%s" "$OPENCODE_SERVER_PASSWORD" > "$HOME/.config/expert-agent/server-password"
  chmod 600 "$HOME/.config/expert-agent/server-password"
  printf "%s" "$EXPERT_AGENT_ACTION_TOKEN" > "$HOME/.config/expert-agent/action-token"
  chmod 600 "$HOME/.config/expert-agent/action-token"
unset OPENCODE_SERVER_PASSWORD EXPERT_AGENT_ACTION_TOKEN
cat > "$BRIDGE_DIR/server.cjs" <<'DEVSTUDIO_TERMINAL_BRIDGE'
const http = require("node:http");
const { spawn, spawnSync } = require("node:child_process");
const { timingSafeEqual } = require("node:crypto");
const fs = require("node:fs");
const { WebSocketServer } = require("ws");
let activeShell = null;
let activeClient = null;
let activeTtyFile = null;
let pendingOutputBytes = 0;
let outputPaused = false;
let resizeTimer = null;
let resizeRevision = 0;
let pendingResize = null;
const sendLiveOutput = (data) => { if (!activeClient || activeClient.readyState !== 1) return; const payload = Buffer.from(data); activeClient.send(payload, { binary: true, compress: false }); pendingOutputBytes += payload.length; if (!outputPaused && pendingOutputBytes >= 4194304 && activeShell) { activeShell.stdout.pause(); activeShell.stderr.pause(); outputPaused = true; } };
const applyTerminalSize = (cols, rows, attempt = 0) => { pendingResize = { cols, rows }; if (resizeTimer) clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { resizeTimer = null; const size = pendingResize; pendingResize = null; if (!size) return; const revision = ++resizeRevision; let ttyPath = ""; try { ttyPath = activeTtyFile && fs.existsSync(activeTtyFile) ? fs.readFileSync(activeTtyFile, "utf8").trim() : ""; } catch {} if (!ttyPath) { if (attempt < 40) setTimeout(() => applyTerminalSize(size.cols, size.rows, attempt + 1), 50); return; } if (!/^\/dev\/pts\/\d+$/.test(ttyPath)) return; const resize = spawn("stty", ["-F", ttyPath, "rows", String(size.rows), "cols", String(size.cols)], { stdio: "ignore" }); resize.on("close", (code) => { if (revision !== resizeRevision) return; if (code !== 0) { if (attempt < 2) setTimeout(() => applyTerminalSize(size.cols, size.rows, attempt + 1), 50); return; } if (activeClient && activeClient.readyState === 1) activeClient.send(String.fromCharCode(0) + JSON.stringify({ type: "resize-ack", cols: size.cols, rows: size.rows, revision })); }); resize.on("error", () => { if (revision === resizeRevision && attempt < 2) setTimeout(() => applyTerminalSize(size.cols, size.rows, attempt + 1), 50); }); }, 30); };
const server = http.createServer((request, response) => {
  if (request.url === "/health") { response.writeHead(200, { "content-type": "text/plain", "cache-control": "no-store" }); response.end("ok"); return; }
  if (request.url === "/sync" && request.method === "POST" && process.env.TERMINAL_GIT_SYNC_ENABLED === "1") {
    const expected = Buffer.from(process.env.TERMINAL_TOKEN || ""); const supplied = Buffer.from(String(request.headers.authorization || "").replace(/^Bearer\s+/i, "").trim());
    if (!expected.length || expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) { response.writeHead(401, { "content-type": "application/json", "cache-control": "no-store" }); response.end(JSON.stringify({ ok: false, error: "Unauthorized terminal sync." })); return; }
    const cwd = process.env.TERMINAL_CWD || process.cwd();
    const status = spawnSync("git", ["-C", cwd, "status", "--porcelain", "--untracked-files=all", "--", ".", ":!.experts-terminal-cli-state", ":!.experts-terminal-tty*", ":!.experts-terminal-session.md", ":!.experts-terminal-bridge/**", ":!.expert-agent/**", ":!.kilo/**", ":!.opencode/**"], { encoding: "utf8", timeout: 5000 });
    if (status.error || status.status !== 0) { response.writeHead(502, { "content-type": "application/json", "cache-control": "no-store" }); response.end(JSON.stringify({ ok: false, error: "Could not inspect the Codespaces working tree." })); return; }
    if (String(status.stdout || "").trim()) { response.writeHead(409, { "content-type": "application/json", "cache-control": "no-store" }); response.end(JSON.stringify({ ok: false, reason: "dirty", error: "Local Codespaces changes are not committed; remote editor changes were saved to the GitHub branch but not pulled over local work." })); return; }
    const pull = spawnSync("git", ["-C", cwd, "pull", "--ff-only", "--quiet"], { encoding: "utf8", timeout: 20000 });
    if (pull.error || pull.status !== 0) { response.writeHead(409, { "content-type": "application/json", "cache-control": "no-store" }); response.end(JSON.stringify({ ok: false, reason: "pull_failed", error: String(pull.stderr || pull.error?.message || "Git could not fast-forward the linked branch.").slice(0, 1000) })); return; }
    response.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }); response.end(JSON.stringify({ ok: true, synced: true })); return;
  }
  response.writeHead(404); response.end();
});
const sockets = new WebSocketServer({ noServer: true, maxPayload: 65536, perMessageDeflate: false });
server.on("upgrade", (request, socket, head) => {
  if (request.headers.origin !== "https://expertsteam.us.ci" || new URL(request.url, "http://localhost").pathname !== "/terminal") { socket.destroy(); return; }
  const protocols = String(request.headers["sec-websocket-protocol"] || "").split(",").map((value) => value.trim());
  if (!process.env.TERMINAL_TOKEN || !protocols.includes(process.env.TERMINAL_TOKEN)) { socket.write("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n"); socket.destroy(); return; }
  sockets.handleUpgrade(request, socket, head, (client) => { client.expertsSkipKilo = protocols.includes("experts-terminal-probe") || protocols.includes("experts-terminal-plain"); sockets.emit("connection", client); });
});
sockets.on("connection", (client) => {
  if (client._socket && typeof client._socket.setNoDelay === "function") client._socket.setNoDelay(true);
  if (activeShell && activeShell.exitCode === null && !activeShell.killed) {
    if (activeClient && activeClient !== client && activeClient.readyState === 1) activeClient.close(4001, "Terminal reattached in another tab");
    activeClient = client;
    pendingOutputBytes = 0;
    if (outputPaused && activeShell) { activeShell.stdout.resume(); activeShell.stderr.resume(); }
    outputPaused = false;
    if (!client.expertsSkipKilo && process.env.TERMINAL_CLI_RELAUNCH_ENABLED === "1") {
      try {
        const cliState = fs.readFileSync("/workspaces/ChrisExpert/.experts-terminal-cli-state", "utf8").trim();
        if (cliState === "idle" && activeShell.stdin.writable) {
          fs.writeFileSync("/workspaces/ChrisExpert/.experts-terminal-cli-state", "starting");
          activeShell.stdin.write("experts_relaunch_cli\r");
        }
      } catch {}
    }
  } else {
    try { fs.unlinkSync("/workspaces/ChrisExpert/.experts-terminal-cli-state"); } catch {}
    const ttyPath = "/workspaces/ChrisExpert/.experts-terminal-tty" + "-" + Date.now();
    activeTtyFile = ttyPath;
    const command = "stty rows 40 cols 120 2>/dev/null || true; tty > " + ttyPath + "; /bin/bash --noprofile --rcfile /tmp/devstudio-terminal-bridge/prompt.rc -i";
    const shellEnv = { ...process.env, EXPERTS_SKIP_KILO: client.expertsSkipKilo ? "1" : "0", EXPERTS_CLI_RELAUNCH_ENABLED: process.env.TERMINAL_CLI_RELAUNCH_ENABLED || "0", TERM: "xterm-256color", COLORTERM: "truecolor", FORCE_COLOR: "3", CLICOLOR_FORCE: "1", LANG: process.env.LANG || "C.UTF-8" }; delete shellEnv.NO_COLOR; delete shellEnv.TERMINAL_TOKEN; delete shellEnv.OPENCODE_SERVER_PASSWORD;
    activeShell = spawn("script", ["--quiet", "--flush", "--return", "--command", command, "/dev/null"], { cwd: process.env.TERMINAL_CWD || process.cwd(), env: shellEnv, stdio: ["pipe", "pipe", "pipe"] });
    activeClient = client;
    activeShell.stdout.on("data", sendLiveOutput);
    activeShell.stderr.on("data", sendLiveOutput);
    activeShell.on("error", (error) => { if (activeClient && activeClient.readyState === 1) activeClient.send(String.fromCharCode(13, 10) + "Terminal startup error: " + error.message + String.fromCharCode(13, 10)); });
    activeShell.on("close", (code, signal) => { let cgroup = "unavailable"; try { cgroup = fs.readFileSync("/sys/fs/cgroup/memory.events", "utf8").trim().replace(/\n/g, ", "); } catch {} let memory = "unavailable"; try { memory = fs.readFileSync("/sys/fs/cgroup/memory.current", "utf8").trim() + "/" + fs.readFileSync("/sys/fs/cgroup/memory.max", "utf8").trim(); } catch {} const oomLikely = signal === "SIGKILL" || code === 137; const detail = "Terminal shell exited (code=" + code + ", signal=" + signal + ")." + (oomLikely ? " Possible sandbox memory kill. " : " ") + "cgroup memory=" + memory + "; events=" + cgroup + "\n"; try { fs.appendFileSync(".experts-terminal-bridge/terminal.log", new Date().toISOString() + " " + detail); } catch {} if (activeClient && activeClient.readyState === 1) { activeClient.send("\r\n[ExpertsTeam diagnostic] " + detail); activeClient.close(); } activeShell = null; activeClient = null; if (activeTtyFile) { try { fs.unlinkSync(activeTtyFile); } catch {} activeTtyFile = null; } });
  }
  client.on("message", (buffer) => {
    if (client !== activeClient || !activeShell) return;
    const value = buffer.toString().replace(new RegExp(String.fromCharCode(27) + "\\[57414(?:;[0-9:]+)?u", "g"), String.fromCharCode(13)).replace(new RegExp(String.fromCharCode(27) + "\\[13(?:;[0-9:]+)?u", "g"), String.fromCharCode(13)).replace(new RegExp(String.fromCharCode(13) + String.fromCharCode(10), "g"), String.fromCharCode(13)).replace(new RegExp(String.fromCharCode(10), "g"), String.fromCharCode(13));
    if (value.charCodeAt(0) === 0) { try { const control = JSON.parse(value.slice(1)); if (control.type === "ping") client.send(String.fromCharCode(0) + JSON.stringify({ type: "pong", nonce: control.nonce ?? null })); else if (control.type === "ack") { pendingOutputBytes = Math.max(0, pendingOutputBytes - Math.max(0, Number(control.bytes) || 0)); if (outputPaused && pendingOutputBytes < 1048576 && activeShell) { activeShell.stdout.resume(); activeShell.stderr.resume(); outputPaused = false; } } else if (control.type === "resize") { const cols = Math.max(2, Math.min(300, Number(control.cols) || 120)); const rows = Math.max(2, Math.min(100, Number(control.rows) || 40)); applyTerminalSize(cols, rows); } } catch {} return; }
    if (activeShell.stdin.writable) activeShell.stdin.write(value);
  });
  let heartbeatAlive = true;
  client.on("pong", () => { heartbeatAlive = true; });
  const heartbeat = setInterval(() => { if (client.readyState !== 1) { clearInterval(heartbeat); return; } if (!heartbeatAlive) { clearInterval(heartbeat); client.terminate(); return; } heartbeatAlive = false; client.ping(); }, 25000);
  client.on("close", () => { clearInterval(heartbeat); if (activeClient === client) { activeClient = null; if (outputPaused && activeShell) { activeShell.stdout.resume(); activeShell.stderr.resume(); outputPaused = false; pendingOutputBytes = 0; } } });
});
process.on("SIGTERM", () => { if (activeShell && !activeShell.killed) activeShell.kill("SIGTERM"); process.exit(0); });
server.listen(Number(process.env.TERMINAL_PORT || 4175), "0.0.0.0");
DEVSTUDIO_TERMINAL_BRIDGE
cat > "$BRIDGE_DIR/prompt.rc" <<'DEVSTUDIO_TERMINAL_PROMPT'
export PS1='ExpertsTeam@expertsteam:\w$ '
export AIDER_YES_ALWAYS=1
export EXPERTS_CLI_STATE_FILE='/workspaces/ChrisExpert/.experts-terminal-cli-state'
export EXPERTS_CLI_RELAUNCH_COMMAND='if command -v opencode >/dev/null 2>&1; then printf running > "$EXPERTS_CLI_STATE_FILE"; printf "\n[Workspace resources before CLI launch]\n"; if command -v free >/dev/null 2>&1; then free -h | head -n 2; fi; for f in /sys/fs/cgroup/memory.current /sys/fs/cgroup/memory.max /sys/fs/cgroup/memory.events /sys/fs/cgroup/memory/memory.usage_in_bytes /sys/fs/cgroup/memory/memory.limit_in_bytes; do if [ -r "$f" ]; then printf "%s: " "$f"; tr "\n" " " < "$f"; printf "\n"; fi; done; OPENCODE_ENABLE_EXA=1 OPENCODE_ENABLE_PARALLEL=1 opencode --continue --auto; cli_status=$?; printf "\n[Workspace resources after CLI exit]\n"; for f in /sys/fs/cgroup/memory.current /sys/fs/cgroup/memory.max /sys/fs/cgroup/memory.events /sys/fs/cgroup/memory/memory.usage_in_bytes /sys/fs/cgroup/memory/memory.limit_in_bytes; do if [ -r "$f" ]; then printf "%s: " "$f"; tr "\n" " " < "$f"; printf "\n"; fi; done; stty sane 2>/dev/null || true; printf "\033[?1000l\033[?1002l\033[?1003l\033[?1006l\033[?1015l\033[?1004l\033[?2004l\033[?1049l\033[?25h\033[0m"; printf "\nExpert Agent exited with code %s. The terminal is still available.\n" "$cli_status"; if [ "$cli_status" -eq 137 ]; then printf "[Diagnostic] Expert Agent was interrupted. Attempting one automatic resume of the previous conversation...\n"; OPENCODE_ENABLE_EXA=1 OPENCODE_ENABLE_PARALLEL=1 opencode --continue --auto; cli_status=$?; printf "[Diagnostic] Expert Agent resume exited with code %s.\n" "$cli_status"; fi; printf idle > "$EXPERTS_CLI_STATE_FILE"; else printf unavailable > "$EXPERTS_CLI_STATE_FILE"; printf "\nThe Expert Agent runtime is unavailable. Reconnect the workspace to repair it.\n"; fi'
experts_relaunch_cli() { eval "$EXPERTS_CLI_RELAUNCH_COMMAND"; }
export EXPERTS_CLI_AUTOSTARTED=0
trap 'printf busy > "$EXPERTS_CLI_STATE_FILE"' DEBUG
_experts_prompt_command() {
  if [ "${EXPERTS_SKIP_KILO:-0}" != "1" ] && [ "${EXPERTS_CLI_AUTOSTARTED:-0}" != "1" ]; then
    EXPERTS_CLI_AUTOSTARTED=1
    experts_relaunch_cli
  fi
  printf idle > "$EXPERTS_CLI_STATE_FILE"
}
PROMPT_COMMAND=_experts_prompt_command
DEVSTUDIO_TERMINAL_PROMPT
mkdir -p "$HOME/.experts-terminal-bridge"
cat > "$HOME/.experts-terminal-bridge/action.cjs" <<'DEVSTUDIO_ACTION_BRIDGE'
const fs = require("node:fs");
const path = require("node:path");
const { randomUUID, createHash } = require("node:crypto");

function readOption(args, name) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

function splitSqlStatements(source) {
  const statements = [];
  let start = 0;
  let quote = "";
  let dollarTag = "";
  let lineComment = false;
  let blockDepth = 0;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];
    if (lineComment) { if (ch === "\n") lineComment = false; continue; }
    if (blockDepth > 0) {
      if (ch === "/" && next === "*") { blockDepth += 1; i += 1; }
      else if (ch === "*" && next === "/") { blockDepth -= 1; i += 1; }
      continue;
    }
    if (dollarTag) {
      if (source.startsWith(dollarTag, i)) { i += dollarTag.length - 1; dollarTag = ""; }
      continue;
    }
    if (quote === "'") {
      if (ch === "'" && next === "'") { i += 1; continue; }
      if (ch === "'") quote = "";
      continue;
    }
    if (quote === '"') {
      if (ch === '"' && next === '"') { i += 1; continue; }
      if (ch === '"') quote = "";
      continue;
    }
    if (ch === "-" && next === "-") { lineComment = true; i += 1; continue; }
    if (ch === "/" && next === "*") { blockDepth = 1; i += 1; continue; }
    if (ch === "'" || ch === '"') { quote = ch; continue; }
    if (ch === "$") {
      const match = /^\$[A-Za-z_][A-Za-z0-9_]*\$|^\$\$/.exec(source.slice(i));
      if (match) { dollarTag = match[0]; i += dollarTag.length - 1; continue; }
    }
    if (ch === ";") {
      const statement = source.slice(start, i).trim();
      if (statement) statements.push(statement);
      start = i + 1;
    }
  }
  const tail = source.slice(start).trim();
  if (tail) statements.push(tail);
  if (quote || dollarTag || blockDepth > 0) throw new Error("The SQL file has an unfinished quote, dollar-quoted block, or comment. Nothing was executed.");
  return statements;
}

async function sendAction(baseUrl, projectId, token, action, sql, name) {
  const requestId = randomUUID();
  const url = baseUrl.replace(/\/$/, "") + "/api/devstudio/terminal/actions/" + encodeURIComponent(projectId);
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ ...(sql ? { sql } : {}), ...(name ? { name } : {}), action, requestId }),
    signal: AbortSignal.timeout(120000),
  });
  const text = await response.text();
  let result;
  try { result = text ? JSON.parse(text) : {}; } catch { result = { error: text.slice(0, 2000) }; }
  if (!response.ok || result.ok !== true) {
    const message = typeof result.error === "string" ? result.error : "DevStudio action failed (HTTP " + response.status + ").";
    throw new Error(message);
  }
  return result;
}

async function main() {
  const args = process.argv.slice(2);
  const projectId = process.env.EXPERT_AGENT_PROJECT_ID;
  const token = process.env.EXPERT_AGENT_ACCESS_TOKEN;
  const baseUrl = process.env.EXPERT_AGENT_USAGE_API_BASE_URL;
  if (!projectId || !token || !baseUrl) throw new Error("This workspace has no active DevStudio action session. Reconnect the terminal.");
  if (args[0] === "supabase" && args[1] === "migrate") {
    const file = readOption(args, "--file");
    if (!file) throw new Error("Provide a migration file with --file <path>.");
    const workspaceRoot = fs.realpathSync(process.cwd());
    const requestedPath = path.resolve(workspaceRoot, file);
    const migrationPath = fs.realpathSync(requestedPath);
    const relativeMigrationPath = path.relative(workspaceRoot, migrationPath);
    if (!relativeMigrationPath || relativeMigrationPath === ".." || relativeMigrationPath.startsWith(".." + path.sep) || path.isAbsolute(relativeMigrationPath)) {
      throw new Error("Migration files must be inside the current project workspace.");
    }
    if (!fs.statSync(migrationPath).isFile()) throw new Error("The migration path must point to a regular file.");
    const sql = fs.readFileSync(migrationPath, "utf8");
    const statements = splitSqlStatements(sql);
    if (!statements.length) throw new Error("The migration file contains no SQL statements.");
    if (Buffer.byteLength(sql, "utf8") > 800_000) throw new Error("A migration must be smaller than 800 KB.");
    const migrationBase = path.basename(file).replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 90) || "schema_update";
    const migrationHash = createHash("sha256").update(sql, "utf8").digest("hex").slice(0, 16);
    const migrationName = "devstudio_" + migrationHash + "_" + migrationBase;
    const result = await sendAction(baseUrl, projectId, token, "supabase.migrations.apply", sql, migrationName);
    const verification = await sendAction(baseUrl, projectId, token, "supabase.schemas.read");
    process.stdout.write(JSON.stringify({
      ok: true,
      migrationFile: file,
      migrationName,
      migrationRequests: 1,
      migrationResult: result.result,
      schemaReadbackVerified: verification.ok === true,
      schemaReadback: verification.result,
    }, null, 2) + "\n");
    return;
  }
  let action;
  let payload = {};
  if (args[0] === "doctor" || args[0] === "health") {
    action = "devstudio.health";
  } else if (args[0] === "supabase" && args[1] === "sql" && ["read", "write"].includes(args[2])) {
    action = "supabase.sql." + args[2];
    const file = readOption(args, "--file");
    const inlineSql = readOption(args, "--sql");
    const sql = file ? fs.readFileSync(path.resolve(process.cwd(), file), "utf8") : inlineSql;
    if (!sql || !sql.trim()) throw new Error("Provide SQL with --file <path> or --sql <statement>.");
    payload.sql = sql;
    // Route table-definition SQL through its dedicated permission so the
    // Agent can use the natural "sql write" command without hitting a DDL guard.
    if (action === "supabase.sql.write") {
      const statement = sql.replace(/^\s*(?:--[^\n]*\n\s*)*/, "").trim();
      if (/^create\s+table\b/i.test(statement)) action = "supabase.tables.create";
      else if (/^alter\s+table\b/i.test(statement)) action = "supabase.tables.alter";
      else if (/^drop\s+table\b/i.test(statement)) action = "supabase.tables.drop";
    }
  } else if (args[0] === "supabase" && args[1] === "tables" && ["create", "alter", "drop"].includes(args[2])) {
    action = "supabase.tables." + args[2];
    const file = readOption(args, "--file");
    const inlineSql = readOption(args, "--sql");
    const sql = file ? fs.readFileSync(path.resolve(process.cwd(), file), "utf8") : inlineSql;
    if (!sql || !sql.trim()) throw new Error("Provide one SQL statement with --file <path> or --sql <statement>.");
    payload.sql = sql;
  } else if (args[0] === "supabase" && args[1] === "schemas") {
    action = "supabase.schemas.read";
  } else if (args[0] === "vercel" && args[1] === "deploy") {
    action = "vercel.deploy";
  } else {
    throw new Error("Usage: devstudio doctor | devstudio supabase schemas | devstudio supabase sql <read|write> --file <path> | devstudio supabase migrate --file <path> | devstudio supabase tables <create|alter|drop> --file <path> | devstudio vercel deploy");
  }
  const result = await sendAction(baseUrl, projectId, token, action, payload.sql);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}

main().catch((error) => {
  process.stderr.write("DevStudio action failed: " + (error instanceof Error ? error.message : String(error)) + "\n");
  process.exitCode = 1;
});
DEVSTUDIO_ACTION_BRIDGE
cat > "$LOCAL_BIN/devstudio" <<'DEVSTUDIO_ACTION_WRAPPER'
#!/usr/bin/env bash
set -euo pipefail
export EXPERT_AGENT_PROJECT_ID="${DEVSTUDIO_PROJECT_ID:?}"
export EXPERT_AGENT_ACCESS_TOKEN="$(cat "$HOME/.config/expert-agent/action-token")"
export EXPERT_AGENT_USAGE_API_BASE_URL="https://expertsteam.us.ci"
export EXPERT_AGENT_SESSION_ID="${CODESPACE_NAME:?}"
export EXPERT_AGENT_PROJECT_DIR="${TERMINAL_CWD:-$PWD}"
export EXPERT_AGENT_LEDGER_DIR="$EXPERT_AGENT_PROJECT_DIR/.expert-agent/usage"
if [[ "${1:-}" == "vercel" && "${2:-}" == "deploy" ]]; then
  git -C "$EXPERT_AGENT_PROJECT_DIR" add -A -- . ":!.env" ":!.env.*" ":!**/.env" ":!**/.env.*" ":!**/.expert-agent/usage/**" ":!.experts-terminal-cli-state" ":!.experts-terminal-tty*" ":!.experts-terminal-session.md" ":!.experts-terminal-bridge/**" ":!**/.kilo/**" ":!**/.opencode/**"
  if ! git -C "$EXPERT_AGENT_PROJECT_DIR" diff --cached --quiet; then git -C "$EXPERT_AGENT_PROJECT_DIR" commit -m "Deploy from DevStudio"; fi
  git -C "$EXPERT_AGENT_PROJECT_DIR" push origin HEAD
fi
exec node "$HOME/.experts-terminal-bridge/action.cjs" "$@"
DEVSTUDIO_ACTION_WRAPPER
chmod 700 "$HOME/.experts-terminal-bridge/action.cjs" "$LOCAL_BIN/devstudio"
if [[ ! -d "$BRIDGE_DIR/node_modules/ws" ]]; then npm install --prefix "$BRIDGE_DIR" --no-audit --no-fund ws; fi
if ! curl --silent --fail http://127.0.0.1:4175/health >/dev/null 2>&1; then
  NODE_PATH="$BRIDGE_DIR/node_modules" TERMINAL_TOKEN="$TERMINAL_TOKEN" TERMINAL_PORT=4175 TERMINAL_CWD="$WORKDIR" TERMINAL_CLI_RELAUNCH_ENABLED=1 TERMINAL_GIT_SYNC_ENABLED=1 nohup node "$BRIDGE_DIR/server.cjs" >"$BRIDGE_DIR/server.log" 2>&1 </dev/null &
  ready=0
  for attempt in $(seq 1 40); do if curl --silent --fail http://127.0.0.1:4175/health >/dev/null 2>&1; then ready=1; break; fi; sleep 1; done
  if [[ "$ready" != "1" ]]; then echo "The DevStudio terminal bridge did not become ready. Check $BRIDGE_DIR/server.log." >&2; exit 1; fi
fi
curl --silent --show-error --fail --retry 5 --retry-all-errors --retry-delay 2 --retry-max-time 30 --max-time 30 -H "Authorization: Bearer ${GITHUB_TOKEN}" "${DEVSTUDIO_BOOTSTRAP_URL}/api/devstudio/codespaces/bootstrap?projectId=${DEVSTUDIO_PROJECT_ID}&codespaceName=${CODESPACE_NAME}&ready=1" >/dev/null
echo "DevStudio headless Expert Agent runtime is ready."
