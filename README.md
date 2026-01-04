# 身心健康節律監控

一個用於追蹤身心健康狀態的 React 應用程式，使用 Firebase 作為後端資料庫。

## 功能特色

- 📊 神經狀態指標追蹤（0-2 分級）
- 💊 藥物與補充品微調記錄
- 😴 睡眠時間精確記錄（0.1 小時單位）
- 📈 近 7 日狀態趨勢圖表
- 💾 資料自動同步到 Firebase

## 技術棧

- React 18 + TypeScript
- Vite（建置工具）
- Firebase（認證與資料庫）
- Tailwind CSS（樣式）
- Recharts（圖表）
- Lucide React（圖示）

## 本地開發

### 前置需求

- Node.js 18 或更高版本
- npm 或 yarn

### 安裝步驟

1. 安裝依賴：
```bash
npm install
```

2. 設定環境變數：
```bash
cp .env.example .env
```

然後編輯 `.env` 檔案，填入您的 Firebase 配置：
```env
VITE_FIREBASE_CONFIG='{"apiKey":"...","authDomain":"...","projectId":"...","storageBucket":"...","messagingSenderId":"...","appId":"..."}'
VITE_APP_ID=bipolar-health-monitor
VITE_INITIAL_AUTH_TOKEN=  # 選填
```

3. 啟動開發伺服器：
```bash
npm run dev
```

## 部署到 GitHub Pages

### 方法一：使用 GitHub Actions（推薦）

1. 在 GitHub 儲存庫設定 Secrets：
   - 前往 Settings → Secrets and variables → Actions
   - 新增以下 Secrets：
     - `VITE_FIREBASE_CONFIG`: 您的 Firebase 配置 JSON 字串
     - `VITE_APP_ID`: 應用程式 ID（選填）
     - `VITE_INITIAL_AUTH_TOKEN`: 初始認證 Token（選填）

2. 推送程式碼到 main 分支，GitHub Actions 會自動建置並部署

3. 在 GitHub 儲存庫設定中啟用 GitHub Pages：
   - Settings → Pages
   - Source: GitHub Actions

### 方法二：手動部署

1. 建立 `.env` 檔案並填入 Firebase 配置

2. 建置專案：
```bash
npm run build
```

3. 部署到 GitHub Pages：
```bash
npm run deploy
```

### 重要：調整 base 路徑

如果您的 GitHub Pages URL 不是 `/circadian-pulse/`，請修改 `vite.config.ts` 中的 `base` 設定：

- 如果是根路徑（例如使用自訂網域）：`base: '/'`
- 如果是子路徑：`base: '/您的儲存庫名稱/'`

## Firebase 設定

詳細的 Firebase 設定步驟請參考 [FIREBASE_SETUP.md](./FIREBASE_SETUP.md)

快速步驟：
1. 前往 [Firebase Console](https://console.firebase.google.com/) 建立新專案
2. 新增 Web 應用程式並複製配置
3. 啟用 Authentication（匿名登入）
4. 啟用 Firestore Database
5. 將配置填入 `.env` 檔案

## 授權

MIT License
