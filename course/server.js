// 教材網站的伺服器：只負責提供 public/ 裡的靜態檔案（Railway 會設定 PORT）
"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT) || 8080;
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

function send(res, status, text) {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(text);
}

http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Method Not Allowed");

  let filePath;
  try {
    const { pathname } = new URL(req.url, "http://localhost");
    if (pathname === "/healthz") return send(res, 200, "ok");
    const decoded = decodeURIComponent(pathname);
    if (decoded.includes("\0")) return send(res, 400, "Bad Request");
    filePath = path.join(PUBLIC_DIR, decoded);
  } catch {
    // 網址格式錯誤（例如 "//" 或無效的 % 編碼）不能讓整個伺服器當掉
    return send(res, 400, "Bad Request");
  }
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) return send(res, 403, "Forbidden");

  fs.stat(filePath, (err, stat) => {
    if (!err && stat.isDirectory()) filePath = path.join(filePath, "index.html");
    fs.readFile(filePath, (readErr, data) => {
      if (readErr) return send(res, 404, "Not Found");
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff"
      });
      res.end(req.method === "HEAD" ? undefined : data);
    });
  });
}).listen(PORT, () => {
  console.log("教材網站已啟動：http://localhost:" + PORT);
});
