import { globSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const { outputFileTracingIncludes } = read(
  ".next/required-server-files.json",
).config;
const root = ".next/server/app";
const pending = new Set(Object.keys(outputFileTracingIncludes));
const traces = globSync("**/*.js.nft.json", { cwd: root });
// Project budget for artwork per route. The 16 motion videos currently use 64 MB.
const assetBudget = 80_000_000;
const errors = [];

for (const trace of traces) {
  const route =
    "/" +
    trace
      .split(sep)
      .join("/")
      .replace(/(\/|^)(page|route)\.js\.nft\.json$/, "");
  const file = resolve(root, trace);
  const files = new Set(
    read(file).files.map((name) => relative(".", resolve(dirname(file), name))),
  );
  const expected = new Set();
  for (const pattern of outputFileTracingIncludes[route] ?? []) {
    const matches = globSync(pattern);
    if (!matches.length) errors.push(`${route}: no files for ${pattern}`);
    for (const name of matches) expected.add(relative(".", name));
  }
  pending.delete(route);
  const unexpected = [];
  let bytes = 0;
  for (const name of files) {
    const folder = name.split(sep)[0];
    if (folder === "node_modules" || folder === ".next") continue;
    if (!expected.has(name)) {
      // Windows junctions can give one tracked file two names in local traces.
      const target = relative(".", realpathSync.native(name));
      if (expected.has(target) && files.has(target)) continue;
      unexpected.push(name);
    }
    bytes += statSync(name).size;
  }
  const missing = [...expected].filter((name) => !files.has(name));
  for (const [label, list] of [
    ["unexpected", unexpected],
    ["missing", missing],
  ]) {
    if (list.length)
      errors.push(
        `${route}: ${list.length} ${label} files: ${list.slice(0, 4).join(", ")}`,
      );
  }
  if (bytes || expected.size) {
    console.log(`${route}  ${(bytes / 1e6).toFixed(2)} MB of project assets`);
  }
  if (bytes > assetBudget)
    errors.push(`${route}: project assets exceed ${assetBudget / 1e6} MB`);
}
for (const route of pending) errors.push(`${route}: missing build trace`);
if (errors.length)
  throw new Error("Check Next.js file tracing:\n" + errors.join("\n"));
console.log(`Verified ${traces.length} Next.js traces.`);
