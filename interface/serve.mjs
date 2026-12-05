import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "site");
const port = Number(process.env.PORT || 4186);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".md": "text/plain; charset=utf-8",
  ".zip": "application/zip",
  ".svg": "image/svg+xml",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
};
export function staticHandler(req, res) {
    if (!["GET", "HEAD"].includes(req.method)) {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    let pathname;
    try {
      pathname = decodeURIComponent(
        new URL(req.url, "http://127.0.0.1").pathname
      );
    } catch {
      res.writeHead(400).end();
      return;
    }
    const file = path.resolve(root, "." + pathname);
    const permitted =
      file.startsWith(root + path.sep) &&
      !pathname.split("/").some((x) => x.startsWith("."));
    const isFile =
      permitted && fs.existsSync(file) && fs.realpathSync(file).startsWith(root + path.sep) && fs.lstatSync(file).isFile();
    const route =
      ["/", "/packets", "/board", "/stats", "/docs", "/messages"].includes(pathname) ||
      ["/campaign", "/campaign/packets", "/campaign/docs"].includes(pathname) ||
      /^\/campaign\/p\/[1-9]\d*$/.test(pathname) ||
      /^\/p\/[1-9]\d*$/.test(pathname);
    const target = isFile
      ? file
      : path.join(root, route ? "index.html" : "404.html");
    res.writeHead(isFile || route ? 200 : 404, {
      "Content-Type": types[path.extname(target)] || "application/octet-stream",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy":
        "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self' https:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
    });
    if (req.method === "HEAD") res.end();
    else fs.createReadStream(target).pipe(res);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) http
  .createServer(staticHandler)
  .listen(port, "127.0.0.1", () =>
    console.log(`Parley design preview: http://127.0.0.1:${port}`)
  );
