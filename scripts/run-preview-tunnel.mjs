import { spawn } from "node:child_process";
import { join } from "node:path";
import { existsSync, writeFileSync, mkdirSync } from "node:fs";

const port = Number(process.env.PORT || 4321);
const tunnelExe = join(process.env.LOCALAPPDATA || "", "PRISM/tools/cloudflared.exe");

if (!existsSync(tunnelExe)) {
  console.error("cloudflared executable not found at:", tunnelExe);
  process.exit(1);
}

mkdirSync(".local-preview", { recursive: true });

console.log(`Starting cloudflared tunnel to http://127.0.0.1:${port}...`);

const tunnel = spawn(tunnelExe, ["tunnel", "--no-autoupdate", "--url", `http://127.0.0.1:${port}`], {
  stdio: ["ignore", "pipe", "pipe"],
});

let publicUrl = null;
let server = null;

function cleanup() {
  if (server) {
    try { server.kill(); } catch {}
  }
  if (tunnel) {
    try { tunnel.kill(); } catch {}
  }
}
process.on("SIGINT", () => { cleanup(); process.exit(); });
process.on("SIGTERM", () => { cleanup(); process.exit(); });
process.on("exit", () => { cleanup(); });

function handleLog(data) {
  const text = data.toString();
  process.stderr.write(text);
  if (!publicUrl) {
    const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
    if (match) {
      publicUrl = match[0];
      console.log("\n==================================================");
      console.log("PUBLIC PREVIEW URL READY:");
      console.log(publicUrl);
      console.log("==================================================\n");

      writeFileSync(".local-preview/public.json", JSON.stringify({
        port,
        url: publicUrl,
        startedAt: new Date().toISOString()
      }, null, 2));

      // Launch production server with APP_ORIGIN set to the public tunnel URL
      server = spawn(process.execPath, ["server/index.mjs"], {
        env: {
          ...process.env,
          NODE_ENV: "production",
          HOST: "127.0.0.1",
          PORT: String(port),
          APP_ORIGIN: publicUrl,
          TRUST_PROXY: "1"
        },
        stdio: "inherit"
      });

      server.on("error", (err) => {
        console.error("Failed to start server:", err);
      });

      server.on("exit", (code) => {
        console.error("Server exited with code", code);
        cleanup();
        process.exit(code || 0);
      });
    }
  }
}

tunnel.stderr.on("data", handleLog);
tunnel.stdout.on("data", handleLog);

tunnel.on("error", (err) => {
  console.error("Failed to start tunnel:", err);
});

tunnel.on("exit", (code) => {
  console.error("Tunnel exited with code", code);
  cleanup();
  process.exit(code || 0);
});
