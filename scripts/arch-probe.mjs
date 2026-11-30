import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const repo = resolve(dirname(new URL(import.meta.url).pathname), "..");
const copiedIntoWorkspace = ["src", "package.json", "tsconfig.json", ".dependency-cruiser.cjs"];

const serverModule = "src/server/api/trpc.ts";
const componentModule = "src/components/duo-snap-app.tsx";
const stubPage = "export default function Probe() { return null; }\n";

const probes = [
  { name: "undeclared package from src", append: [serverModule, 'import "@tanstack/query-core";\n'], expect: "no-undeclared-packages" },
  { name: "devDependency from src", append: [serverModule, 'import "typescript";\n'], expect: "src-not-to-dev-deps" },
  { name: "next from src/server", append: [serverModule, 'import "next/headers";\n'], expect: "server-runtime-agnostic" },
  { name: "react from src/server", append: [serverModule, 'import "react";\n'], expect: "server-runtime-agnostic" },
  { name: "node core module from src/server", append: [serverModule, 'import "node:fs";\n'], expect: "server-no-node-core" },
  { name: "component imports server runtime", append: [componentModule, 'import { appRouter } from "@/server/api/root";\nexport const probe = appRouter;\n'], expect: "client-not-to-server-runtime" },
  { name: "server imports component", append: [serverModule, 'import "@/components/duo-snap-app";\n'], expect: "server-not-to-ui" },
  { name: "unused module", create: ["src/lib/probe-orphan.ts", "export const probe = 1;\n"], expect: "no-orphans" },
  { name: "page in a private folder", create: ["src/app/_lib/page.tsx", stubPage], expect: "no-orphans" },
  { name: "route in a nested private folder", create: ["src/app/probe/_components/route.ts", "export function GET() {}\n"], expect: "no-orphans" },
  { name: "robots below the app root", create: ["src/app/probe/robots.ts", "export default function robots() { return { rules: [] }; }\n"], expect: "no-orphans" },
  { name: "manifest below the app root", create: ["src/app/probe/manifest.ts", "export default function manifest() { return {}; }\n"], expect: "no-orphans" },
  { name: "global-error below the app root", create: ["src/app/probe/global-error.tsx", stubPage], expect: "no-orphans" },
  { name: "proxy below the src root", create: ["src/app/proxy.ts", "export function proxy() {}\n"], expect: "no-orphans" },
  { name: "Next robots convention", create: ["src/app/robots.ts", "export default function robots() { return { rules: [] }; }\n"], expect: null },
  { name: "Next sitemap convention", create: ["src/app/sitemap.ts", "export default function sitemap() { return []; }\n"], expect: null },
  { name: "Next manifest convention", create: ["src/app/manifest.ts", "export default function manifest() { return {}; }\n"], expect: null },
  { name: "Next icon convention", create: ["src/app/icon.tsx", stubPage], expect: null },
  { name: "Next apple-icon convention", create: ["src/app/apple-icon.tsx", stubPage], expect: null },
  { name: "Next opengraph-image convention", create: ["src/app/opengraph-image.tsx", stubPage], expect: null },
  { name: "Next twitter-image convention", create: ["src/app/twitter-image.tsx", stubPage], expect: null },
  { name: "Next global-error convention", create: ["src/app/global-error.tsx", stubPage], expect: null },
  { name: "Next forbidden convention", create: ["src/app/forbidden.tsx", stubPage], expect: null },
  { name: "Next unauthorized convention", create: ["src/app/unauthorized.tsx", stubPage], expect: null },
  { name: "Next proxy convention", create: ["src/proxy.ts", "export function proxy() {}\n"], expect: null },
  { name: "Next middleware convention", create: ["src/middleware.ts", "export function middleware() {}\n"], expect: null },
  { name: "Next instrumentation convention", create: ["src/instrumentation.ts", "export function register() {}\n"], expect: null },
  { name: "Next instrumentation-client convention", create: ["src/instrumentation-client.ts", "export {};\n"], expect: null },
  { name: "nested route group page", create: ["src/app/(probe)/probe/page.tsx", stubPage], expect: null },
  { name: "nested opengraph-image", create: ["src/app/(probe)/probe/opengraph-image.tsx", stubPage], expect: null },
];

const scratchRoot = mkdtempSync(join(tmpdir(), "arch-probe-"));
let running = null;
process.on("exit", () => {
  running?.kill("SIGKILL");
  rmSync(scratchRoot, { recursive: true, force: true });
});
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => process.exit(130));
}

function gitStatus() {
  return spawnSync("git", ["status", "--porcelain", "--untracked-files=all"], { cwd: repo, encoding: "utf8" }).stdout;
}

function workspace() {
  const dir = mkdtempSync(join(scratchRoot, "ws-"));
  for (const entry of copiedIntoWorkspace) cpSync(join(repo, entry), join(dir, entry), { recursive: true });
  symlinkSync(join(repo, "node_modules"), join(dir, "node_modules"), "dir");
  return dir;
}

function inject(dir, probe) {
  if (probe.append) {
    const [file, text] = probe.append;
    appendFileSync(join(dir, file), text);
    return;
  }
  const [file, text] = probe.create;
  mkdirSync(dirname(join(dir, file)), { recursive: true });
  writeFileSync(join(dir, file), text, { flag: "w" });
}

function cruise(dir) {
  return new Promise((resolveOutcome, reject) => {
    const child = spawn("npm", ["run", "--silent", "arch:check"], { cwd: dir, stdio: ["ignore", "pipe", "pipe"] });
    running = child;
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("error", reject);
    child.on("close", (status) => {
      running = null;
      if (status === null) return reject(new Error(`arch:check did not finish: ${stderr}`));
      const rules = [...stdout.matchAll(/^\s*error ([\w-]+):/gm)].map((match) => match[1]);
      resolveOutcome({ status, rules: [...new Set(rules)] });
    });
  });
}

const statusBefore = gitStatus();

const baseline = await cruise(workspace());
if (baseline.status !== 0) {
  console.error(`baseline is not clean: ${baseline.rules.join(", ")}`);
  process.exit(1);
}

let failures = 0;
for (const probe of probes) {
  const dir = workspace();
  inject(dir, probe);
  const outcome = await cruise(dir);
  rmSync(dir, { recursive: true, force: true });
  const passed = probe.expect ? outcome.status !== 0 && outcome.rules.includes(probe.expect) : outcome.status === 0;
  if (!passed) failures += 1;
  const expected = probe.expect ? `fail with ${probe.expect}` : "pass";
  const actual = outcome.status === 0 ? "passed" : `failed with ${outcome.rules.join(", ")}`;
  console.log(`${passed ? "ok  " : "FAIL"} ${probe.name}: expected ${expected}, ${actual} (exit ${outcome.status})`);
}

const statusAfter = gitStatus();
if (statusAfter !== statusBefore) {
  console.error(`FAIL the probe changed the repository:\n${statusAfter}`);
  failures += 1;
}

console.log(`${probes.length - failures}/${probes.length} probes behaved as expected`);
process.exit(failures === 0 ? 0 : 1);
