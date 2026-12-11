/**
 * Preload собирается esbuild'ом в один файл: sandbox-преload не умеет
 * require'ить пакеты из node_modules, поэтому @jenison/shared инлайнится.
 *
 *   node scripts/build-preload.mjs           # разовая сборка
 *   node scripts/build-preload.mjs --watch   # вотч для npm run dev
 */
import esbuild from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const options = {
  entryPoints: [path.join(root, "packages/preload/src/index.ts")],
  outfile: path.join(root, "dist/preload/index.js"),
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node20",
  external: ["electron"],
  logLevel: "info",
  sourcemap: false,
};

if (process.argv.includes("--watch")) {
  const context = await esbuild.context(options);
  await context.watch();
  console.log("[preload] watching for changes...");
} else {
  await esbuild.build(options);
}
