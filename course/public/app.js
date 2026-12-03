// 教材網站主程式：目錄、參數面板、讀取單元內容、勾選紀錄（全部存在 localStorage）
(function () {
  "use strict";

  var COURSE = window.COURSE;
  var KEYS = { params: "dl.params", checks: "dl.checks", resources: "dl.resources", done: "dl.done", removed: "dl.removed" };
  var lessonCache = {};

  // ---------- 儲存 ----------
  function load(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; }
  }
  function save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function getParams() {
    var stored = load(KEYS.params);
    var result = {};
    COURSE.params.forEach(function (p) {
      // 去掉大括號：值裡如果有 {{…}}，會被當成另一個參數再替換一次，弄壞頁面
      var v = p.readonly ? p.default : (stored[p.key] || "").trim().replace(/[{}]/g, "");
      result[p.key] = v || p.default || "";
    });
    result.awsRegionName = COURSE.regionNames[result.awsRegion] || result.awsRegion;
    return result;
  }

  // 練習環境：local / codespaces / ""（兩種都顯示）
  function getWorkEnv() {
    return (load(KEYS.params).workEnv || "").trim();
  }

  function paramLabel(key) {
    var p = COURSE.params.find(function (x) { return x.key === key; });
    return p ? p.label : key;
  }

  function allUnits() {
    return COURSE.units.reduce(function (list, g) { return list.concat(g.items); }, []);
  }

  // ---------- 參數帶入 ----------
  // 內文的 {{key}} → 已填就顯示值，沒填就顯示「‹GitHub 帳號›」提示
  // 連結 href 裡的 {{key}} → 參數不齊就停用連結
  function fillParams(html) {
    var params = getParams();
    var tpl = document.createElement("template");
    tpl.innerHTML = html;

    tpl.content.querySelectorAll("a[href*='{{']").forEach(function (a) {
      var missing = [];
      var raw = a.getAttribute("href");
      var whole = raw.match(/^\{\{(\w+)\}\}$/);
      var href;
      if (whole) {
        // 整個網址就是一個參數（例如 Lambda Function URL）：不編碼，但只接受 https 網址
        var value = params[whole[1]] || "";
        if (!/^https:\/\/[^\s"'<>]+$/.test(value)) missing.push(paramLabel(whole[1]) + "（要是 https:// 開頭的網址）");
        href = value;
      } else {
        href = raw.replace(/\{\{(\w+)\}\}/g, function (m, key) {
          if (!params[key]) missing.push(paramLabel(key));
          return encodeURIComponent(params[key] || "");
        });
      }
      if (missing.length) {
        a.removeAttribute("href");
        a.classList.add("link-disabled");
        a.title = "請先在「我的參數」填寫：" + missing.join("、");
      } else {
        a.setAttribute("href", href);
      }
    });

    // 外部連結（http、https 開頭）一律另開新分頁，教材頁面不會被換掉
    tpl.content.querySelectorAll("a[href^='http']").forEach(function (a) {
      a.target = "_blank";
      a.rel = "noopener";
    });

    return tpl.innerHTML.replace(/\{\{(\w+)\}\}/g, function (m, key) {
      return params[key]
        ? '<span class="param">' + escapeHtml(params[key]) + "</span>"
        : '<span class="param missing">‹' + escapeHtml(paramLabel(key)) + "›</span>";
    });
  }

  // ---------- 目錄 ----------
  function renderSidebar(currentId) {
    var done = load(KEYS.done);
    var html = '<a href="#/" class="nav-home' + (currentId ? "" : " active") + '">課程首頁</a>';
    COURSE.units.forEach(function (g) {
      html += '<div class="nav-group">' + escapeHtml(g.group) + "</div><ul>";
      g.items.forEach(function (u) {
        var cls = [u.ready ? "" : "not-ready", u.id === currentId ? "active" : ""].join(" ");
        var mark = done[u.id] ? '<span class="done-mark" title="已完成">✓</span>' : "";
        html += '<li><a href="#/' + u.id + '" class="' + cls + '">' +
          '<span class="unit-id">' + u.id.toUpperCase() + "</span> " + escapeHtml(u.title) +
          (u.ready ? "" : ' <span class="soon">撰寫中</span>') + mark + "</a></li>";
      });
      html += "</ul>";
    });
    document.getElementById("sidebar").innerHTML = html;
  }

  // ---------- 首頁 ----------
  function renderHome() {
    var done = load(KEYS.done);
    var created = load(KEYS.resources);
    var removed = load(KEYS.removed);
    var units = allUnits();
    var doneCount = units.filter(function (u) { return done[u.id]; }).length;
    var params = getParams();
    var missingParams = COURSE.params.filter(function (p) { return p.type !== "select" && !p.later && !params[p.key]; });

    var resRows = COURSE.resources.map(function (r) {
      return "<tr><td>" + (removed[r.id] ? "✅ 已清理" : created[r.id] ? "🟠 已建立" : "—") + "</td><td>" + escapeHtml(r.name) +
        "</td><td>" + r.unit.toUpperCase() + "</td><td>" + riskBadge(r.risk) + "</td><td>" + escapeHtml(r.cleanup) + "</td></tr>";
    }).join("");

    document.getElementById("content").innerHTML =
      "<h1>部署練習教材</h1>" +
      "<p>用同一個小專案「部署看板」，依序部署到 GitHub Pages、Firebase、AWS。每一課都會改一行程式碼、重新部署，再看畫面有沒有跟著變。</p>" +
      '<div class="card"><h2>開始之前</h2><ol>' +
      "<li>按右上角 <strong>⚙ 我的參數</strong> 填入你的資料，教材裡的指令和連結會自動帶入。" +
      (missingParams.length ? ' <span class="tag warn">尚未填寫：' + missingParams.map(function (p) { return escapeHtml(p.label); }).join("、") + "</span>" : ' <span class="tag ok">已填好</span>') +
      "</li>" +
      "<li>在「我的參數」選擇<strong>練習環境</strong>：本機安裝，或用 GitHub Codespaces 免安裝（教室電腦、常換地方練習時建議用這個）。A0 有兩者的比較。</li>" +
      "<li>AWS 全課程只用一個 Region，目前是 <code>" + escapeHtml(params.awsRegion) + "</code>（" + escapeHtml(params.awsRegionName) + "）。帳號不能用東京的話，在「我的參數」改選，A1 有說明。</li>" +
      "<li>每課最後都有「本課清理」，不用的資源要刪掉，才不會產生費用。</li>" +
      "</ol></div>" +
      '<div class="card"><h2>進度</h2><p>已完成 <strong>' + doneCount + "</strong> / " + units.length + " 課</p>" +
      '<div class="progress"><div style="width:' + Math.round(doneCount / units.length * 100) + '%"></div></div></div>' +
      '<div class="card"><h2>已建立資源清單</h2><p class="muted">在各課勾選「我已建立」的資源會標示 🟠；在 E1 勾選「已清理」後變成 ✅。</p>' +
      '<div class="table-wrap"><table><thead><tr><th>狀態</th><th>資源</th><th>單元</th><th>費用</th><th>清理方式</th></tr></thead><tbody>' +
      resRows + "</tbody></table></div></div>" +
      '<p class="legend">費用標示：' + riskBadge("free") + " " + riskBadge("maybe") + " " + riskBadge("paid") + "</p>";
  }

  function riskBadge(risk) {
    var map = { free: ["free", "🟢 免費"], maybe: ["maybe", "🟡 可能計費"], paid: ["paid", "🔴 一定計費"] };
    var r = map[risk] || map.maybe;
    return '<span class="risk ' + r[0] + '">' + r[1] + "</span>";
  }

  // ---------- 單元頁 ----------
  function renderLesson(unit) {
    var content = document.getElementById("content");
    if (!unit.ready) {
      content.innerHTML = "<h1>" + unit.id.toUpperCase() + " " + escapeHtml(unit.title) + "</h1>" +
        '<div class="card"><p>這個單元還在撰寫中。</p><p><a href="#/">回課程首頁</a></p></div>';
      return;
    }

    var raw = lessonCache[unit.id];
    var ready = raw ? Promise.resolve(raw) : fetch("lessons/" + unit.id + ".html").then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.text();
    });

    // 重新繪製同一課時（例如改了參數），保留已展開的「常見錯誤」
    var openDetails = currentUnitId() === unit.id && content.dataset.unit === unit.id
      ? Array.prototype.map.call(content.querySelectorAll("details"), function (d) { return d.open; })
      : [];
    if (!raw) content.innerHTML = '<p class="muted">載入中…</p>';
    ready.then(function (html) {
      lessonCache[unit.id] = html;
      if (currentUnitId() !== unit.id) return; // 已切到別頁
      content.innerHTML = fillParams(html) + completeBlock(unit);
      content.dataset.unit = unit.id;
      content.querySelectorAll("details").forEach(function (d, i) { if (openDetails[i]) d.open = true; });
      enhanceLesson(unit);
    }).catch(function (err) {
      if (currentUnitId() !== unit.id) return;
      content.innerHTML = '<div class="card"><p>單元內容載入失敗（' + escapeHtml(err.message) + "），請重新整理。</p></div>";
    });
  }

  function completeBlock(unit) {
    var done = load(KEYS.done)[unit.id];
    return '<div class="complete-block"><button id="complete-btn" class="btn ' + (done ? "btn-done" : "") + '">' +
      (done ? "✓ 已完成本課（再按一次取消）" : "標記本課完成") + "</button></div>";
  }

  function enhanceLesson(unit) {
    var content = document.getElementById("content");

    // 依「練習環境」只顯示對應的步驟；沒選就兩種都顯示並加上標籤
    var env = getWorkEnv();
    content.querySelectorAll("[data-env]").forEach(function (el) {
      if (env && el.dataset.env !== env) {
        el.hidden = true;
      } else if (!env) {
        el.classList.add("env-labeled");
      }
    });
    var envBar = document.createElement("div");
    envBar.className = "env-bar";
    var names = { local: "本機安裝", codespaces: "Codespaces（免安裝）" };
    envBar.innerHTML = "目前顯示：<strong>" + (env ? names[env] : "兩種環境的步驟都顯示") + "</strong>　" +
      '<button type="button" class="link-btn">切換練習環境</button>';
    envBar.querySelector("button").addEventListener("click", function () { toggleParams(true); });
    if (content.querySelector("[data-env]")) content.insertBefore(envBar, content.querySelector(".lesson-meta").nextSibling);

    // 程式碼區塊加上「複製」按鈕
    content.querySelectorAll("pre").forEach(function (pre) {
      var btn = document.createElement("button");
      btn.className = "copy-btn";
      btn.type = "button";
      btn.textContent = "複製";
      btn.addEventListener("click", function () {
        var text = pre.querySelector("code") ? pre.querySelector("code").innerText : pre.innerText;
        if (pre.querySelector(".param.missing")) {
          btn.textContent = "請先填參數";
          setTimeout(function () { btn.textContent = "複製"; }, 1500);
          return;
        }
        var fail = function () {
          btn.textContent = "請手動選取複製";
          setTimeout(function () { btn.textContent = "複製"; }, 2000);
        };
        if (!navigator.clipboard) return fail(); // 非 https 的網址不能用剪貼簿
        navigator.clipboard.writeText(text.replace(/\n$/, "")).then(function () {
          btn.textContent = "已複製 ✓";
          setTimeout(function () { btn.textContent = "複製"; }, 1500);
        }, fail);
      });
      pre.appendChild(btn);
    });

    // 「打開我的參數」連結
    content.querySelectorAll(".open-params").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        toggleParams(true);
      });
    });

    // 勾選項目的文字包成一個區塊，文字、程式碼和連結才會正常換行
    content.querySelectorAll(".checklist label").forEach(function (label) {
      var text = document.createElement("span");
      Array.prototype.slice.call(label.childNodes).forEach(function (node) {
        if (node.tagName !== "INPUT") text.appendChild(node);
      });
      label.appendChild(text);
    });

    // 檢查點勾選
    var checks = load(KEYS.checks);
    content.querySelectorAll("input[data-check]").forEach(function (box) {
      box.checked = !!checks[box.dataset.check];
      box.addEventListener("change", function () {
        var c = load(KEYS.checks);
        c[box.dataset.check] = box.checked;
        save(KEYS.checks, c);
      });
    });

    // 已建立資源
    var created = load(KEYS.resources);
    content.querySelectorAll("input[data-resource]").forEach(function (box) {
      box.checked = !!created[box.dataset.resource];
      box.addEventListener("change", function () {
        var r = load(KEYS.resources);
        r[box.dataset.resource] = box.checked;
        save(KEYS.resources, r);
      });
    });

    // E1：已清理的資源
    var removedMap = load(KEYS.removed);
    content.querySelectorAll("input[data-removed]").forEach(function (box) {
      box.checked = !!removedMap[box.dataset.removed];
      box.addEventListener("change", function () {
        var r = load(KEYS.removed);
        r[box.dataset.removed] = box.checked;
        save(KEYS.removed, r);
        renderCleanupSummary(content);
      });
    });
    renderCleanupSummary(content);

    document.getElementById("complete-btn").addEventListener("click", function () {
      var d = load(KEYS.done);
      d[unit.id] = !d[unit.id];
      save(KEYS.done, d);
      route();
    });
  }

  // E1 頁面上方的「還沒清理」清單：已建立但還沒勾「已清理」的資源
  function renderCleanupSummary(content) {
    var box = content.querySelector("[data-cleanup-summary]");
    if (!box) return;
    var created = load(KEYS.resources);
    var removed = load(KEYS.removed);
    var order = { paid: 0, maybe: 1, free: 2 };
    var left = COURSE.resources.filter(function (r) { return created[r.id] && !removed[r.id]; })
      .sort(function (a, b) { return order[a.risk] - order[b.risk]; }); // 會計費的排前面
    var anyCreated = COURSE.resources.some(function (r) { return created[r.id]; });
    if (!anyCreated) {
      box.innerHTML = '<p class="muted">各課都沒有勾選「我已建立」，所以這裡沒有清單。請照下方每一項自己確認。</p>';
    } else if (!left.length) {
      box.innerHTML = '<p><span class="tag ok">全部清理完成</span> 勾選過「我已建立」的資源都已標示為已清理。接著做 E2 確認帳單。</p>';
    } else {
      var onlyFree = left.every(function (r) { return r.risk === "free"; });
      box.innerHTML = (onlyFree
        ? '<p><span class="tag ok">會計費的都清理完了</span> 剩下的都是免費項目，決定保留的不用勾。</p>'
        : '<p><span class="tag warn">還有會計費的資源</span> 從最上面的開始清。</p>') +
        "<p>還沒清理（" + left.length + " 項）：</p><ul>" + left.map(function (r) {
        return "<li>" + riskBadge(r.risk) + " " + escapeHtml(r.name) + '（<a href="#cleanup-' + r.id + '" class="jump">跳到這一項</a>）</li>';
      }).join("") + "</ul>";
      box.querySelectorAll("a.jump").forEach(function (a) {
        a.addEventListener("click", function (e) {
          e.preventDefault();
          var target = document.getElementById(a.getAttribute("href").slice(1));
          if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });
    }
  }

  // ---------- 參數面板 ----------
  function renderParamsForm() {
    var stored = load(KEYS.params);
    var form = document.getElementById("params-form");
    form.innerHTML = COURSE.params.map(function (p) {
      var value = p.readonly ? p.default : (stored[p.key] || p.default || "");
      if (p.type === "select") {
        return '<label class="field"><span>' + escapeHtml(p.label) + "</span>" +
          '<select name="' + p.key + '">' + p.options.map(function (o) {
            return '<option value="' + escapeHtml(o[0]) + '"' + (o[0] === value ? " selected" : "") + ">" + escapeHtml(o[1]) + "</option>";
          }).join("") + "</select>" +
          (p.hint ? '<small class="muted">' + escapeHtml(p.hint) + "</small>" : "") + "</label>";
      }
      return '<label class="field"><span>' + escapeHtml(p.label) + (p.readonly ? "（全課程固定）" : "") + "</span>" +
        '<input name="' + p.key + '" value="' + escapeHtml(value) + '" placeholder="' + escapeHtml(p.placeholder || "") + '"' +
        (p.readonly ? " readonly" : "") + ' autocomplete="off" spellcheck="false"></label>';
    }).join("") + '<p class="muted saved-hint">輸入後自動儲存。</p>';

    form.addEventListener("input", function (e) {
      if (!e.target.name) return;
      var s = load(KEYS.params);
      s[e.target.name] = e.target.value.trim();
      save(KEYS.params, s);
      clearTimeout(form._timer);
      form._timer = setTimeout(route, 300); // 重新帶入目前頁面的參數
    });
  }

  function toggleParams(show) {
    var panel = document.getElementById("params-panel");
    var wasOpen = !panel.hidden;
    panel.hidden = show === undefined ? !panel.hidden : !show;
    document.getElementById("params-toggle").setAttribute("aria-expanded", String(!panel.hidden));
    if (!panel.hidden) panel.querySelector("select, input:not([readonly])").focus();
    else if (wasOpen) document.getElementById("params-toggle").focus(); // 關閉後焦點回到按鈕
  }

  function currentUnitId() {
    return (location.hash.match(/^#\/(\w+)/) || [])[1];
  }

  // 手機版目錄：關閉時不能被 Tab 走到
  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    document.getElementById("menu-toggle").setAttribute("aria-expanded", String(open));
    var narrow = window.matchMedia("(max-width: 800px)").matches;
    document.getElementById("sidebar").inert = narrow && !open;
  }

  // ---------- 路由 ----------
  function route() {
    var id = currentUnitId();
    var unit = id && allUnits().find(function (u) { return u.id === id; });
    renderSidebar(unit ? unit.id : null);
    var scroll = window.scrollY;
    if (unit) {
      document.title = unit.id.toUpperCase() + " " + unit.title + "｜部署練習教材";
      renderLesson(unit);
    } else {
      document.title = "部署練習教材";
      renderHome();
    }
    setMenu(false);
    return scroll;
  }

  window.addEventListener("hashchange", function () {
    route();
    window.scrollTo(0, 0);
  });
  document.getElementById("params-toggle").addEventListener("click", function () { toggleParams(); });
  document.getElementById("params-close").addEventListener("click", function () { toggleParams(false); });
  document.getElementById("menu-toggle").addEventListener("click", function () {
    setMenu(!document.body.classList.contains("menu-open"));
  });
  window.matchMedia("(max-width: 800px)").addEventListener("change", function () {
    setMenu(document.body.classList.contains("menu-open"));
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (!document.getElementById("params-panel").hidden) toggleParams(false);
    else if (document.body.classList.contains("menu-open")) {
      setMenu(false);
      document.getElementById("menu-toggle").focus();
    }
  });

  renderParamsForm();
  setMenu(false);
  document.getElementById("params-toggle").setAttribute("aria-expanded", "false");
  route();
})();
