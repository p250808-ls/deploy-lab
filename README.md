# deploy-lab：部署看板

部署練習教材的範例程式。同一個小網站會部署到 GitHub Pages、Firebase、AWS（S3、CloudFront、Lambda、EC2），
畫面直接顯示「現在看到的是哪一版、部署在哪、什麼時候建置的」，改了程式碼重新部署後，馬上看得出有沒有生效。

## 本機執行

需要 Node.js 22 以上，不需要 `npm install`。

```bash
npm run dev
```

打開 http://localhost:3000 ，部署平台會顯示「本機」，commit 顯示「local」。

### 用 GitHub Codespaces（免安裝）

在 repo 頁面按 **Code** → **Codespaces** → **Create codespace on main**。
`.devcontainer/devcontainer.json` 會自動安裝 Node.js 22、GitHub CLI、AWS CLI、Firebase CLI，
AWS 指令在 AWS CloudShell 執行。在 Codespace 裡執行 `npm run dev` 後，從「連接埠」分頁打開 3000。

## 檔案說明

| 路徑 | 內容 | 練習時要改嗎 |
|---|---|---|
| `frontend/config.js` | 版本號、主題顏色、API 網址 | ★ 要改 |
| `frontend/` 其他檔案 | 網頁本體 | 不用 |
| `scripts/build.mjs` | 把 `frontend/` 複製到 `dist/`，並寫入 `build-info.json` | 不用 |
| `server-ec2/server.js` | EC2 版伺服器（網頁加上 API） | 改最上面的 `API_VERSION`、`API_MESSAGE` |
| `server-ec2/deploy-lab.service` | systemd 設定檔 | 不用 |
| `api-lambda/index.mjs` | Lambda 版 API | 改最上面兩行 |
| `api-firebase/index.js` | Firebase Functions 版 API | 改最上面兩行 |
| `firebase.json` | Firebase 設定 | C3 要加 rewrites（見 `firebase.functions-rewrite.example.json`） |
| `.github/workflows/` | 各平台的自動部署 | 不用 |

## API 規格

所有後端版本的 `GET /api/info` 都回傳相同格式：

```json
{ "message": "Hello from Lambda", "platform": "AWS Lambda", "version": "v1", "serverTime": "2026-12-03T06:25:00Z" }
```

前端版本號（`config.js`）和 API 版本號不同時，畫面會顯示黃色警告。

## 自動部署的開關

每個 workflow 預設都**不會執行**，要到 Settings → Secrets and variables → Actions 新增對應的變數才會開啟。
課程結束時把變數刪掉（或改成 `false`），自動部署就會停止。

| Workflow | 單元 | 開關變數 | 其他 Variables | Secrets |
|---|---|---|---|---|
| `pages.yml` | B3 | `ENABLE_PAGES` | — | — |
| `firebase.yml` | C2、C3 | `ENABLE_FIREBASE` | `FIREBASE_PROJECT_ID`、`FIREBASE_DEPLOY_FUNCTIONS`（C3） | `FIREBASE_SERVICE_ACCOUNT` |
| `aws-s3.yml` | D5 | `ENABLE_AWS_S3` | `AWS_ROLE_ARN`、`S3_BUCKET`、`CLOUDFRONT_DISTRIBUTION_ID` | — |
| `aws-lambda.yml` | D5 | `ENABLE_AWS_LAMBDA` | `AWS_ROLE_ARN`、`LAMBDA_FUNCTION_NAME` | — |
| `ec2.yml` | D6 | `ENABLE_EC2` | `AWS_ROLE_ARN`、`EC2_HOST`、`EC2_SECURITY_GROUP_ID` | `EC2_SSH_KEY` |

- AWS 預設使用 Region `ap-northeast-1`（東京）；帳號不能用東京時，在 GitHub 變數設定 `AWS_REGION`。用 OIDC 取得暫時權限，repo 裡沒有 AWS 金鑰。
- `ec2.yml` 會暫時把 GitHub 機器的 IP 加進 Security Group，部署完不論成功失敗都會收回，所以 SSH 平常只需要開放給你自己的 IP。

## 費用提醒

練完每一課請照教材的「本課清理」刪除資源。`api-firebase` 已設定 `maxInstances: 1`，避免意外大量計費。

## 教材網站（`course/`）

教材網站本身放在 `course/`，部署在 Railway（`npm start`，Railway 會自動設定 `PORT`）。
修改 `course/` 不會觸發任何練習用的 workflow。

本機預覽：

```bash
cd course && npm start
```

打開 http://localhost:8080 。單元清單在 `course/public/units.js`，單元內容在 `course/public/lessons/<單元代號>.html`，
內容裡的 `{{githubUser}}`、`{{repoName}}` 會換成學習者在「我的參數」填的值。
