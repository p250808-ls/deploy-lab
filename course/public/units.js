// 課程單元、參數、資源的設定。新增單元時：在 UNITS 加一筆、把 ready 設為 true，並新增 lessons/<id>.html
window.COURSE = {
  // AWS Region 在主控台右上角顯示的中文名稱，教材用 {{awsRegionName}} 帶入
  regionNames: {
    "ap-northeast-1": "東京",
    "ap-southeast-2": "雪梨",
    "us-east-1": "北維吉尼亞",
    "us-west-2": "俄勒岡州"
  },
  params: [
    { key: "workEnv", label: "練習環境", type: "select", options: [
      ["", "兩種都顯示"],
      ["local", "本機安裝（自己的電腦）"],
      ["codespaces", "Codespaces（免安裝，任何電腦都能用）"]
    ], hint: "選好後，各單元只顯示這個環境的步驟。" },
    { key: "githubUser", label: "GitHub 帳號", placeholder: "例如 octocat" },
    { key: "repoName", label: "Repo 名稱", placeholder: "deploy-lab", default: "deploy-lab" },
    { key: "firebaseProjectId", label: "Firebase 專案 ID", placeholder: "C1 建立專案後填，例如 deploy-lab-1a2b3", later: true },
    { key: "awsAccountId", label: "AWS 帳戶 ID（12 位數字）", placeholder: "D2 會用到，CloudShell 執行 aws sts get-caller-identity 查", later: true },
    { key: "s3Bucket", label: "S3 bucket 名稱", placeholder: "D1 建立後填，例如 deploy-lab-yourname-1234", later: true },
    { key: "cloudfrontDistId", label: "CloudFront 發布 ID", placeholder: "D2 建立後填，例如 E1ABCDEF2GHIJ", later: true },
    { key: "cloudfrontDomain", label: "CloudFront 網域", placeholder: "D2 建立後填，例如 d1234abcd.cloudfront.net", later: true },
    { key: "lambdaUrl", label: "Lambda Function URL", placeholder: "D3 建立後填，https:// 開頭", later: true },
    { key: "ec2Host", label: "EC2 公有 IP", placeholder: "D4 建立後填，例如 13.231.45.67（重新啟動後會變）", later: true },
    { key: "ec2SgId", label: "EC2 安全群組 ID", placeholder: "D4 建立後填，sg- 開頭", later: true },
    { key: "awsRegion", label: "AWS Region", type: "select", default: "ap-northeast-1", options: [
      ["ap-northeast-1", "東京 ap-northeast-1（建議，離台灣最近）"],
      ["ap-southeast-2", "雪梨 ap-southeast-2"],
      ["us-east-1", "北維吉尼亞 us-east-1"],
      ["us-west-2", "俄勒岡 us-west-2"]
    ], hint: "帳號不能用東京時才改（A1 有說明）。開始 D 單元後不要再換，否則會找不到建立過的資源。" }
  ],

  units: [
    { group: "A. 準備", items: [
      { id: "a0", title: "帳號與工具檢查", ready: true },
      { id: "a1", title: "費用防護先設定", ready: true }
    ]},
    { group: "B. GitHub", items: [
      { id: "b1", title: "建 repo、push", ready: true },
      { id: "b2", title: "GitHub Actions 入門", ready: true },
      { id: "b3", title: "用 Actions 部署到 GitHub Pages", ready: true }
    ]},
    { group: "C. Firebase", items: [
      { id: "c1", title: "Hosting 手動部署", ready: true },
      { id: "c2", title: "Hosting + Actions 自動部署", ready: true },
      { id: "c3", title: "Functions 後端 API", ready: true }
    ]},
    { group: "D. AWS", items: [
      { id: "d1", title: "S3 靜態網站", ready: true },
      { id: "d2", title: "CloudFront", ready: true },
      { id: "d3", title: "Lambda + Function URL", ready: true },
      { id: "d4", title: "EC2", ready: true },
      { id: "d5", title: "Actions 用 OIDC 部署", ready: true },
      { id: "d6", title: "Actions 透過 SSH 部署到 EC2", ready: true }
    ]},
    { group: "E. 收尾", items: [
      { id: "e1", title: "逐項關閉服務", ready: true },
      { id: "e2", title: "全面費用檢查", ready: true }
    ]}
  ],

  // 會產生的資源：課程中勾選「已建立」，E1 依這份清單提醒要刪什麼
  resources: [
    { id: "codespace", unit: "a0", name: "GitHub Codespace", risk: "free",
      cleanup: "免費額度內。用完讓它停止；課程結束後到 github.com/codespaces 刪除。" },
    { id: "aws-budgets", unit: "a1", name: "AWS 預算 2 個", risk: "free",
      cleanup: "免費，保留到不再使用這個 AWS 帳號為止。" },
    { id: "github-repo", unit: "b1", name: "GitHub repo", risk: "free",
      cleanup: "免費，保留。課程全部結束後若不需要，可到 repo 的 Settings 最下方刪除。" },
    { id: "firebase-project", unit: "c1", name: "Firebase 專案（Hosting 網站）", risk: "free",
      cleanup: "Spark 方案免費，可以保留。要刪除：Firebase 控制台 → 專案設定 → 一般 → 最下方刪除專案。" },
    { id: "firebase-sa-key", unit: "c2", name: "Firebase 部署用服務帳戶金鑰", risk: "free",
      cleanup: "不會計費但有資安風險。不再自動部署時，到 Google Cloud 服務帳戶的「金鑰」分頁刪除金鑰，並刪除 GitHub 的 FIREBASE_SERVICE_ACCOUNT。" },
    { id: "firebase-functions", unit: "c3", name: "Firebase Functions（api）與容器映像檔", risk: "maybe",
      cleanup: "firebase functions:delete api --region asia-east1，再到 Artifact Registry 刪除 gcf-artifacts。" },
    { id: "firebase-blaze", unit: "c3", name: "Firebase Blaze 方案（綁定帳單）", risk: "maybe",
      cleanup: "刪除 Functions 後，到 Firebase 控制台「使用量與帳單」改回 Spark 方案。預算警示可以保留。" },
    { id: "s3-bucket", unit: "d1", name: "S3 bucket（網站檔案）", risk: "maybe",
      cleanup: "CloudFront 刪除後，在 CloudShell 執行 aws s3 rb s3://bucket名稱 --force（清空並刪除）。" },
    { id: "cloudfront-dist", unit: "d2", name: "CloudFront 發布（含 OAC）", risk: "maybe",
      cleanup: "先「停用」，等狀態變成已部署後再「刪除」；再刪除 OAC。" },
    { id: "lambda-fn", unit: "d3", name: "Lambda 函式、執行角色、CloudWatch 日誌", risk: "maybe",
      cleanup: "刪除函式 deploy-lab-api，再刪除 IAM 角色 deploy-lab-api-role-xxxx 和日誌群組 /aws/lambda/deploy-lab-api。" },
    { id: "ec2-instance", unit: "d4", name: "EC2 執行個體 deploy-lab（含 8 GiB 磁碟、公有 IP）", risk: "paid",
      cleanup: "不練習就「停止」（磁碟仍會少量計費）；不再需要就「終止」，並到磁碟區確認沒有留下磁碟。" },
    { id: "ec2-extras", unit: "d4", name: "安全群組 deploy-lab-sg、金鑰對 deploy-lab-key", risk: "free",
      cleanup: "執行個體終止後，刪除安全群組 deploy-lab-sg 和金鑰對 deploy-lab-key，也刪除電腦和 CloudShell 裡的 .pem 檔。" },
    { id: "github-oidc", unit: "d5", name: "IAM OIDC 身分提供者、角色 github-actions-deploy-lab、GitHub 的 AWS 變數", risk: "free",
      cleanup: "先刪除 GitHub 變數 ENABLE_AWS_S3、ENABLE_AWS_LAMBDA，再刪除 IAM 角色 github-actions-deploy-lab 和身分提供者 token.actions.githubusercontent.com。" },
    { id: "ec2-ssh-secret", unit: "d6", name: "GitHub Secret EC2_SSH_KEY、EC2 部署變數", risk: "free",
      cleanup: "刪除 GitHub 變數 ENABLE_EC2、EC2_HOST、EC2_SECURITY_GROUP_ID 和 Secret EC2_SSH_KEY。" },
    { id: "gh-pages", unit: "b3", name: "GitHub Pages 網站", risk: "free",
      cleanup: "免費，可以保留。要下架：Settings → Pages，刪除 ENABLE_PAGES 變數後按 Unpublish site。" }
  ]
};
