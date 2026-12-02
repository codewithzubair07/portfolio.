import { spawn } from "node:child_process";

const isWin = process.platform === "win32";

const apiProc = spawn("node", ["server/index.mjs"], {
  stdio: "inherit",
});

const viteProc = spawn(
  isWin ? "cmd" : "npx",
  isWin ? ["/c", "npx.cmd", "vite"] : ["vite"],
  {
    stdio: "inherit",
  }
);

function shutdown() {
  apiProc.kill();
  viteProc.kill();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

viteProc.on("exit", (code) => {
  apiProc.kill();
  process.exit(code ?? 0);
});
