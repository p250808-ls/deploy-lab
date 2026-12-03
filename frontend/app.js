// 部署看板主程式：讀設定 → 讀建置資訊 → 呼叫 API → 更新畫面
// 這個檔案在練習時不需要修改，要改的設定都在 config.js。
(function () {
  "use strict";

  var config = window.APP_CONFIG || {};
  var API_TIMEOUT_MS = 8000;

  function $(id) {
    return document.getElementById(id);
  }

  // 把 ISO 時間轉成台北時間，例如 2026/12/03 14:20:05（台北時間）
  function formatTime(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return String(iso);
    return new Intl.DateTimeFormat("zh-TW", {
      timeZone: "Asia/Taipei",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
      hour12: false
    }).format(date) + "（台北時間）";
  }

  // ---- 1. config.js：版本號、主題顏色 ----
  $("version").textContent = config.version || "未設定";
  if (config.themeColor) {
    document.documentElement.style.setProperty("--theme", config.themeColor);
  }
  $("loaded-at").textContent = formatTime(new Date().toISOString());

  // ---- 2. build-info.json：建置時自動產生 ----
  function loadBuildInfo() {
    // cache: "no-store" 只會略過瀏覽器快取；CloudFront 等 CDN 的快取仍然有效
    return fetch("build-info.json", { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (info) {
        $("platform").textContent = info.platform || "未知";
        $("built-at").textContent = info.builtAt ? formatTime(info.builtAt) : "未知";
        $("commit").textContent = info.commit || "未知";
      })
      .catch(function () {
        var msg = "找不到 build-info.json：請先執行 npm run build，並部署 dist 資料夾";
        $("platform").textContent = msg;
        $("built-at").textContent = "—";
        $("commit").textContent = "—";
      });
  }

  // ---- 3. 後端 API ----
  function setApiStatus(kind, text) {
    var icons = { ok: "🟢 ", error: "🔴 ", none: "⚪ " };
    var el = $("api-status");
    el.className = "status-" + kind;
    el.textContent = icons[kind] + text;
  }

  function loadApi() {
    var url = (config.apiUrl || "").trim();
    if (!url) {
      setApiStatus("none", "未設定（本課不需要）");
      return Promise.resolve();
    }

    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, API_TIMEOUT_MS);

    return fetch(url, { cache: "no-store", signal: controller.signal })
      .then(function (res) {
        if (!res.ok) throw new Error("伺服器回應 HTTP " + res.status);
        return res.json().catch(function () {
          throw new Error("回應不是 JSON，請確認 apiUrl 指向的是 /api/info");
        });
      })
      .then(function (data) {
        setApiStatus("ok", "已連線");
        $("api-message").textContent = data.message || "—";
        $("api-platform").textContent = data.platform || "—";
        $("api-version").textContent = data.version || "—";

        var warning = $("version-warning");
        if (data.version && config.version && data.version !== config.version) {
          warning.textContent = "⚠ 前端是 " + config.version + "，API 是 " + data.version +
            "。是不是只部署了其中一邊？";
          warning.hidden = false;
        } else {
          warning.hidden = true;
        }
      })
      .catch(function (err) {
        var reason;
        if (err.name === "AbortError") {
          reason = "等待超過 " + API_TIMEOUT_MS / 1000 + " 秒沒有回應";
        } else if (err instanceof TypeError) {
          // 瀏覽器不會告訴程式確切原因，詳細訊息只會出現在開發人員工具
          reason = "連不上。可能是網址錯誤、伺服器沒開，或被 CORS 擋下（按 F12 看 Console 的詳細原因）";
        } else {
          reason = err.message;
        }
        setApiStatus("error", "連線失敗：" + reason);
      })
      .finally(function () {
        clearTimeout(timer);
      });
  }

  loadBuildInfo();
  loadApi();
})();
