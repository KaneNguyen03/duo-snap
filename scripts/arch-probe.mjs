import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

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
];

function cruise() {
  const result = spawnSync("npm", ["run", "--silent", "arch:check"], { encoding: "utf8" });
  if (result.status === null) throw new Error(`arch:check did not run: ${result.error ?? result.stderr}`);
  const rules = [...result.stdout.matchAll(/^\s*error ([\w-]+):/gm)].map((match) => match[1]);
  return { status: result.status, rules: [...new Set(rules)] };
}

function apply(probe) {
  if (probe.append) {
    const [file, text] = probe.append;
    const original = readFileSync(file, "utf8");
    writeFileSync(file, original + text);
    return () => writeFileSync(file, original);
  }
  const [file, text] = probe.create;
  const dir = dirname(file);
  const createdDir = !existsSync(dir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, text);
  return () => (createdDir ? rmSync(dir, { recursive: true }) : rmSync(file));
}

const baseline = cruise();
if (baseline.status !== 0) {
  console.error(`baseline is not clean: ${baseline.rules.join(", ")}`);
  process.exit(1);
}

let failures = 0;
for (const probe of probes) {
  const restore = apply(probe);
  let outcome;
  try {
    outcome = cruise();
  } finally {
    restore();
  }
  const passed = probe.expect ? outcome.status !== 0 && outcome.rules.includes(probe.expect) : outcome.status === 0;
  if (!passed) failures += 1;
  const expected = probe.expect ? `fail with ${probe.expect}` : "pass";
  const actual = outcome.status === 0 ? "passed" : `failed with ${outcome.rules.join(", ")}`;
  console.log(`${passed ? "ok  " : "FAIL"} ${probe.name}: expected ${expected}, ${actual} (exit ${outcome.status})`);
}

console.log(`${probes.length - failures}/${probes.length} probes behaved as expected`);
process.exit(failures === 0 ? 0 : 1);
