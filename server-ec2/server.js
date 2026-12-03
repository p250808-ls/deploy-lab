// EC2 版伺服器：同一個程式同時提供網頁（dist/）和 API（/api/info）
// 只用 Node.js 內建模組，不需要 npm install。
//
// 本機測試：npm run dev，然後打開 http://localhost:3000
// 環境變數：
//   PORT          監聽的 port，預設 3000
//   STATIC_DIR    網頁檔案的資料夾，預設是專案的 dist/
//   API_PLATFORM  API 回傳的平台名稱，預設「本機」（systemd 設定檔裡設成 EC2）
"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

// ★ 練習時修改這兩行 ★
const API_VERSION = "v1";
const API_MESSAGE = "Hello from EC2";

const PORT = Number(process.env.PORT) || 3000;
const STATIC_DIR = path.resolve(process.env.STATIC_DIR || path.join(__dirname, "..", "dist"));
const API_PLATFORM = process.env.API_PLATFORM || "本機";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

function sendText(res, status, text) {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(text);
}

function handleApi(req, res) {
  const body = JSON.stringify({
    message: API_MESSAGE,
    platform: API_PLATFORM,
    version: API_VERSION,
    serverTime: new Date().toISOString()
  });
  res.writeHead(200, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(req.method === "HEAD" ? undefined : body);
}

function handleStatic(req, res, pathname) {
  let filePath;
  try {
    const decoded = decodeURIComponent(pathname);
    if (decoded.includes("\0")) return sendText(res, 400, "網址格式錯誤");
    filePath = path.join(STATIC_DIR, decoded);
  } catch {
    return sendText(res, 400, "網址格式錯誤");
  }
  // 安全檢查：不允許用 ../ 讀到網頁資料夾以外的檔案
  if (filePath !== STATIC_DIR && !filePath.startsWith(STATIC_DIR + path.sep)) {
    return sendText(res, 403, "禁止存取");
  }

  fs.stat(filePath, (err, stat) => {
    if (!err && stat.isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }
    fs.readFile(filePath, (readErr, data) => {
      if (readErr) return sendText(res, 404, "找不到檔案：" + pathname);
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
        // 每次都向伺服器確認有沒有新版本，避免 EC2 單元出現快取問題
        "Cache-Control": "no-cache"
      });
      res.end(req.method === "HEAD" ? undefined : data);
    });
  });
}

const server = http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return sendText(res, 405, "只支援 GET");
  }
  let pathname;
  try {
    pathname = new URL(req.url, "http://localhost").pathname;
  } catch {
    // 網址格式錯誤（例如 "//"）不能讓整個伺服器當掉
    return sendText(res, 400, "網址格式錯誤");
  }
  console.log(new Date().toISOString(), req.method, pathname);

  if (pathname === "/api/info") return handleApi(req, res);
  return handleStatic(req, res, pathname);
});

if (!fs.existsSync(path.join(STATIC_DIR, "index.html"))) {
  console.warn("⚠ 找不到 " + path.join(STATIC_DIR, "index.html") + "，請先執行 npm run build");
}

server.listen(PORT, () => {
  console.log("部署看板伺服器已啟動：http://localhost:" + PORT);
  console.log("網頁資料夾：" + STATIC_DIR);
});
