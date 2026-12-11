import { protocol } from "electron";
import fs from "fs/promises";
import path from "path";

/** app:// — свой протокол вместо file://, чтобы включить нормальную web-безопасность. */
const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".otf": "font/otf",
  ".ttf": "font/ttf",
};

const CSP = [
  "default-src 'self' app:",
  "script-src 'self' app:",
  "style-src 'self' app: 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' app: data: https://fonts.gstatic.com",
  "img-src 'self' app: data: blob: https:",
  "connect-src 'self' app: https://ctwserver.webhm.pro https://api.mcsrvstat.us https://mc-heads.net http://localhost:8080",
  "object-src 'none'",
  "base-uri 'self'",
].join("; ");

/** Вызывается ДО app.whenReady(). */
export function registerAppScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: "app",
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        corsEnabled: true,
        stream: true,
      },
    },
  ]);
}

/** Вызывается после app.whenReady(): раздаёт собранный renderer из dist/renderer. */
export function serveAppProtocol(): void {
  const root = path.normalize(path.join(__dirname, "../../renderer"));

  protocol.handle("app", async (request) => {
    try {
      const url = new URL(request.url);
      let pathname = decodeURIComponent(url.pathname);
      if (!pathname || pathname === "/") pathname = "/index.html";

      const target = path.normalize(path.join(root, pathname));
      if (!target.startsWith(root)) {
        return new Response("Forbidden", { status: 403 });
      }

      const data = await fs.readFile(target);
      return new Response(data, {
        headers: {
          "Content-Type": MIME[path.extname(target).toLowerCase()] ?? "application/octet-stream",
          "Content-Security-Policy": CSP,
        },
      });
    } catch {
      return new Response("Not found", { status: 404 });
    }
  });
}
