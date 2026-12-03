// 課程單元、參數、資源的設定。新增單元時：在 UNITS 加一筆、把 ready 設為 true，並新增 lessons/<id>.html
window.COURSE = {
  params: [
    { key: "githubUser", label: "GitHub 帳號", placeholder: "例如 octocat" },
    { key: "repoName", label: "Repo 名稱", placeholder: "deploy-lab", default: "deploy-lab" },
    { key: "awsRegion", label: "AWS Region", default: "ap-northeast-1", readonly: true }
  ],

  units: [
    { group: "A. 準備", items: [
      { id: "a0", title: "帳號與工具檢查" },
      { id: "a1", title: "費用防護先設定" }
    ]},
    { group: "B. GitHub", items: [
      { id: "b1", title: "建 repo、push" },
      { id: "b2", title: "GitHub Actions 入門" },
      { id: "b3", title: "用 Actions 部署到 GitHub Pages", ready: true }
    ]},
    { group: "C. Firebase", items: [
      { id: "c1", title: "Hosting 手動部署" },
      { id: "c2", title: "Hosting + Actions 自動部署" },
      { id: "c3", title: "Functions 後端 API" }
    ]},
    { group: "D. AWS", items: [
      { id: "d1", title: "S3 靜態網站" },
      { id: "d2", title: "CloudFront" },
      { id: "d3", title: "Lambda + Function URL" },
      { id: "d4", title: "EC2" },
      { id: "d5", title: "Actions 用 OIDC 部署" },
      { id: "d6", title: "Actions 透過 SSH 部署到 EC2" }
    ]},
    { group: "E. 收尾", items: [
      { id: "e1", title: "逐項關閉服務" },
      { id: "e2", title: "全面費用檢查" }
    ]}
  ],

  // 會產生的資源：課程中勾選「已建立」，E1 依這份清單提醒要刪什麼
  resources: [
    { id: "gh-pages", unit: "b3", name: "GitHub Pages 網站", risk: "free",
      cleanup: "免費，可以保留。要下架：Settings → Pages，刪除 ENABLE_PAGES 變數後按 Unpublish site。" }
  ]
};
