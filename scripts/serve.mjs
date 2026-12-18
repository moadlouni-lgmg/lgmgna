import { createServer } from "node:http";
import { resolve, extname, sep } from "node:path";
import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../out", import.meta.url));
const mime = {
  ".js": "text/javascript",
  ".html": "text/html; charset=utf-8",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
  ".webp": "image/webp",
  ".png": "image/png",
  ".pdf": "application/pdf",
  ".css": "text/css",
  ".json": "application/json",
};
const prefix = process.env.NEXT_PUBLIC_BASE_PATH || "";
export function serve(port = 0) {
  const notFound = readFileSync(resolve(root, "404.html"));
  const server = createServer((req, res) => {
    try {
      const path = decodeURIComponent(
        new URL(req.url, "http://localhost").pathname,
      );
      if (!path.startsWith(prefix + "/")) {
        if (path === prefix) {
          res.writeHead(302, { location: prefix + "/" });
          res.end();
          return;
        }
        throw Error();
      }
      let file = resolve(root, "." + path.slice(prefix.length));
      if (file !== root && !file.startsWith(root + sep)) throw Error();
      if (statSync(file).isDirectory()) file = resolve(file, "index.html");
      const data = readFileSync(file);
      res.writeHead(200, {
        "Content-Type": mime[extname(file)] || "application/octet-stream",
      });
      res.end(data);
    } catch {
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      res.end(notFound);
    }
  });
  return new Promise((ok, fail) =>
    server.once("error", fail).listen(port, "127.0.0.1", () => ok(server)),
  );
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = await serve(Number(process.env.PORT || 3000));
  console.log("http://127.0.0.1:" + server.address().port + prefix + "/");
}
