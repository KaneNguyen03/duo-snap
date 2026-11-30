const nextEntryPoints = [
  "^src/app/(page|layout|loading|error|not-found|template|default|route)\\.tsx?$",
  "^src/app/.+/(page|layout|loading|error|not-found|template|default|route)\\.tsx?$",
  "^src/app/globals\\.css$",
];

const knownOrphanDebt = ["^src/server/db/schema\\.ts$"];

const toolingFiles = [
  "\\.d\\.ts$",
  "(^|/)[^/]+\\.config\\.(js|cjs|mjs|ts)$",
  "^\\.dependency-cruiser\\.cjs$",
];

module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment: "Cycles make layers impossible to reason about or move independently.",
      from: {},
      to: { circular: true },
    },
    {
      name: "no-orphans",
      severity: "error",
      comment: "A module nothing imports is dead code unless Next.js loads it by file convention.",
      from: { orphan: true, pathNot: [...nextEntryPoints, ...knownOrphanDebt, ...toolingFiles] },
      to: {},
    },
    {
      name: "not-to-unresolvable",
      severity: "error",
      comment: "Every import must resolve to a file or an installed package.",
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: "no-undeclared-packages",
      severity: "error",
      comment: "Runtime code may only import packages listed in package.json dependencies.",
      from: { path: "^src/" },
      to: { dependencyTypes: ["npm-no-pkg", "npm-unknown"] },
    },
    {
      name: "src-not-to-dev-deps",
      severity: "error",
      comment: "Runtime code must not import devDependencies; they are absent in production installs.",
      from: { path: "^src/" },
      to: { dependencyTypes: ["npm-dev"], dependencyTypesNot: ["type-only"] },
    },
    {
      name: "client-not-to-server-runtime",
      severity: "error",
      comment: "src/components and src/trpc ship to the browser; they may only take types from src/server (e.g. AppRouter).",
      from: { path: "^src/(components|trpc)/" },
      to: { path: "^src/server/", dependencyTypesNot: ["type-only"] },
    },
    {
      name: "pages-not-to-server",
      severity: "error",
      comment: "Pages and layouts reach the server through tRPC; only src/app/api route handlers mount src/server/api.",
      from: { path: "^src/app/", pathNot: "^src/app/api/" },
      to: { path: "^src/server/" },
    },
    {
      name: "api-routes-only-to-server-api",
      severity: "error",
      comment: "Route handlers under src/app/api are thin adapters: they mount src/server/api and nothing from the UI.",
      from: { path: "^src/app/api/" },
      to: { path: "^src/(components|trpc|server/db)/" },
    },
    {
      name: "server-not-to-ui",
      severity: "error",
      comment: "src/server must stay framework-UI free so it can move to a Worker; it never imports app, components or trpc client.",
      from: { path: "^src/server/" },
      to: { path: "^src/(app|components|trpc)/" },
    },
    {
      name: "db-is-a-leaf",
      severity: "error",
      comment: "src/server/db holds schema and data access only; it must not depend on the API layer.",
      from: { path: "^src/server/db/" },
      to: { path: "^src/server/api/" },
    },
    {
      name: "components-not-to-app",
      severity: "error",
      comment: "Components are reused by routes, never the other way round.",
      from: { path: "^src/components/" },
      to: { path: "^src/app/" },
    },
    {
      name: "trpc-client-not-to-components",
      severity: "error",
      comment: "src/trpc is client plumbing; it must not depend on feature UI.",
      from: { path: "^src/trpc/" },
      to: { path: "^src/(components|app)/" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "^(\\.next|node_modules)/" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      extensions: [".ts", ".tsx", ".js", ".mjs", ".cjs", ".json"],
    },
    reporterOptions: {
      text: { highlightFocused: true },
    },
  },
};
