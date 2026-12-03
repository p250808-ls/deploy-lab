// AWS Lambda 版 API（搭配 Function URL 使用）
// Runtime 選 Node.js 22.x，Handler 維持預設的 index.handler
//
// CORS 由這支程式自己回傳，所以建立 Function URL 時「不要」勾選 Configure CORS，
// 兩邊都設定會互相衝突。

// ★ 練習時修改這兩行 ★
const API_VERSION = "v1";
const API_MESSAGE = "Hello from Lambda";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export const handler = async (event) => {
  const method = event?.requestContext?.http?.method || "GET";

  if (method === "OPTIONS") {
    return { statusCode: 204, headers: CORS_HEADERS, body: "" };
  }
  if (method !== "GET") {
    return {
      statusCode: 405,
      headers: { ...CORS_HEADERS, "Content-Type": "text/plain; charset=utf-8" },
      body: "只支援 GET"
    };
  }

  return {
    statusCode: 200,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    },
    body: JSON.stringify({
      message: API_MESSAGE,
      platform: "AWS Lambda",
      version: API_VERSION,
      serverTime: new Date().toISOString()
    })
  };
};
