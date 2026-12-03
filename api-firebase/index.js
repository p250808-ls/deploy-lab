// Firebase Functions 版 API（第 2 代 Functions）
// 需要 Blaze 付費方案才能部署。
// 搭配 firebase.json 的 rewrites，讓 https://你的網站/api/info 轉到這支程式。
"use strict";

const { onRequest } = require("firebase-functions/v2/https");

// ★ 練習時修改這兩行 ★
const API_VERSION = "v1";
const API_MESSAGE = "Hello from Firebase";

exports.api = onRequest(
  {
    region: "asia-east1",
    cors: true,
    maxInstances: 1 // 練習用，限制最多 1 個執行個體，避免意外大量計費
  },
  (req, res) => {
    if (req.method !== "GET") {
      res.status(405).send("只支援 GET");
      return;
    }
    res.set("Cache-Control", "no-store");
    res.json({
      message: API_MESSAGE,
      platform: "Firebase Functions",
      version: API_VERSION,
      serverTime: new Date().toISOString()
    });
  }
);
