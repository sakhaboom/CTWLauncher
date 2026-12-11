/** Копирует дефолтный config.json в dist/main — лаунчер берёт его как шаблон. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(root, "config.json");
const target = path.join(root, "dist/main/config.json");

fs.mkdirSync(path.dirname(target), { recursive: true });
fs.copyFileSync(source, target);
console.log("[build] config.json -> dist/main/config.json");
