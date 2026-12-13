/**
 * undici 7 убрал поддержку legacy-опции `throwOnError` в Request и теперь
 * бросает «invalid throwOnError». @xmcl/installer 6.1.x всё ещё передаёт её
 * при запросе манифестов, из-за чего установка Minecraft падала.
 *
 * Патч делает опцию безвредной: она игнорируется, запрос выполняется как обычно.
 * Скрипт идемпотентный, запускается из postinstall.
 */
import fs from "node:fs";
import path from "node:path";

const file = path.join(process.cwd(), "node_modules", "undici", "lib", "core", "request.js");
if (!fs.existsSync(file)) {
  console.log("[patch-undici] undici не найден, пропускаю");
  process.exit(0);
}

const source = fs.readFileSync(file, "utf8");
if (source.includes("CTW patch: ignore legacy throwOnError")) {
  console.log("[patch-undici] уже пропатчен");
  process.exit(0);
}

const target = `    if (throwOnError != null) {
      throw new InvalidArgumentError('invalid throwOnError')
    }`;
const replacement = `    // CTW patch: ignore legacy throwOnError (needed by @xmcl/installer)
    void throwOnError`;

if (!source.includes(target)) {
  console.log("[patch-undici] шаблон не найден — возможно, другая версия undici");
  process.exit(0);
}

fs.writeFileSync(file, source.replace(target, replacement));
console.log("[patch-undici] undici пропатчен");
