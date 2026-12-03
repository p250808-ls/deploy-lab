// 建置腳本：把 frontend/ 複製到 dist/，再寫入 build-info.json
// 用法：npm run build
//   平台名稱來自環境變數 DEPLOY_PLATFORM（各個 workflow 會設定），沒設定就顯示「本機」
//   commit 來自環境變數 GITHUB_SHA（GitHub Actions 自動提供），沒有就顯示「local」
import { cp, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "frontend");
const outDir = path.join(root, "dist");

await rm(outDir, { recursive: true, force: true });
await cp(srcDir, outDir, { recursive: true });

const buildInfo = {
  platform: process.env.DEPLOY_PLATFORM || "本機",
  commit: (process.env.GITHUB_SHA || "local").slice(0, 7),
  builtAt: new Date().toISOString()
};
await writeFile(path.join(outDir, "build-info.json"), JSON.stringify(buildInfo, null, 2) + "\n");

console.log("建置完成 → dist/");
console.log(buildInfo);
