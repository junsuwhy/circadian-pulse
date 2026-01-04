# Firebase 設定指南

## 為什麼需要 Firebase？

這個應用程式使用 Firebase 來：
- **儲存資料**：將您的每日健康日誌（睡眠、情緒、藥物等）安全地儲存在雲端
- **資料同步**：在不同裝置間即時同步您的資料
- **用戶識別**：使用匿名登入來識別不同的用戶（不需要帳號密碼）

## 如何取得 Firebase API Key？

### 步驟 1：建立 Firebase 專案

1. 前往 [Firebase Console](https://console.firebase.google.com/)
2. 使用您的 Google 帳號登入
3. 點擊「**新增專案**」或「**Add project**」
4. 輸入專案名稱（例如：`circadian-pulse`）
5. 可選擇是否啟用 Google Analytics（建議先關閉，之後可以再加）
6. 點擊「**建立專案**」

### 步驟 2：新增 Web 應用程式

1. 在專案概覽頁面，找到「**新增應用程式**」區塊
2. 點擊 **`</>`** 圖示（Web 應用程式）
3. 註冊應用程式：
   - 輸入應用程式暱稱（例如：`Circadian Pulse Web`）
   - 可勾選「也設定 Firebase Hosting」（選填，不需要）
4. 點擊「**註冊應用程式**」

### 步驟 3：複製 Firebase 配置

您會看到類似這樣的配置：

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyC...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abc123def456"
};
```

**重要**：請將這個物件轉換為 **JSON 字串**，格式如下：

```json
{"apiKey":"AIzaSyC...","authDomain":"your-project.firebaseapp.com","projectId":"your-project-id","storageBucket":"your-project.appspot.com","messagingSenderId":"123456789012","appId":"1:123456789012:web:abc123def456"}
```

### 步驟 4：啟用 Firebase 服務

#### 4.1 啟用 Authentication（匿名登入）

1. 在左側選單點擊「**Authentication**」
2. 點擊「**開始使用**」或「**Get started**」
3. 切換到「**Sign-in method**」分頁
4. 找到「**Anonymous**」（匿名），點擊它
5. 將開關切換為「**啟用**」
6. 點擊「**儲存**」

#### 4.2 啟用 Firestore Database

1. 在左側選單點擊「**Firestore Database**」
2. 點擊「**建立資料庫**」或「**Create database**」
3. 選擇「**以測試模式啟動**」（開發階段，之後可以調整安全規則）
4. 選擇資料庫位置（建議選擇離您最近的區域，例如：`asia-east1`）
5. 點擊「**啟用**」

### 步驟 5：設定環境變數

1. 在專案根目錄建立 `.env` 檔案（如果還沒有）
2. 將 Firebase 配置填入：

```env
VITE_FIREBASE_CONFIG='{"apiKey":"AIzaSyC...","authDomain":"your-project.firebaseapp.com","projectId":"your-project-id","storageBucket":"your-project.appspot.com","messagingSenderId":"123456789012","appId":"1:123456789012:web:abc123def456"}'
VITE_APP_ID=bipolar-health-monitor
VITE_INITIAL_AUTH_TOKEN=
```

**注意**：
- 整個 JSON 要用單引號包起來
- 如果您的 JSON 中有單引號，請用雙引號包起來，並將內部的雙引號轉義為 `\"`

### 步驟 6：設定 Firestore 安全規則（選填，但建議）

為了保護您的資料，建議設定 Firestore 安全規則：

1. 在 Firestore Database 頁面，點擊「**規則**」分頁
2. 將規則改為（允許匿名用戶讀寫自己的資料）：

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // 允許匿名用戶讀寫自己的資料
    match /artifacts/{appId}/users/{userId}/daily_logs/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

3. 點擊「**發布**」

## 測試設定

1. 執行 `npm install` 安裝依賴
2. 執行 `npm run dev` 啟動開發伺服器
3. 開啟瀏覽器，應該可以看到應用程式正常運作
4. 嘗試儲存一筆資料，然後在 Firebase Console 的 Firestore Database 中檢查是否有資料寫入

## 部署到 GitHub Pages 時的設定

如果您要使用 GitHub Actions 自動部署，需要在 GitHub 儲存庫設定 Secrets：

1. 前往您的 GitHub 儲存庫
2. Settings → Secrets and variables → Actions
3. 點擊「**New repository secret**」
4. 新增以下 Secrets：
   - **Name**: `VITE_FIREBASE_CONFIG`
   - **Value**: 您的 Firebase 配置 JSON 字串（與 `.env` 中的相同）

## 常見問題

### Q: Firebase 是免費的嗎？
A: 是的，Firebase 有免費額度（Spark 方案），對於個人使用通常足夠。免費額度包括：
- Firestore: 50,000 次讀取/日，20,000 次寫入/日
- Authentication: 無限制

### Q: 如果不想用 Firebase，可以用其他後端嗎？
A: 可以，但需要修改程式碼。您可以：
- 使用其他資料庫（如 Supabase、MongoDB Atlas）
- 使用 GitHub Pages 搭配 GitHub API 儲存資料
- 使用純前端方案（LocalStorage，但無法跨裝置同步）

### Q: API Key 會暴露在程式碼中，安全嗎？
A: Firebase 的 Web API Key 是設計來公開使用的，它會受到 Firestore 安全規則保護。只要您設定了正確的安全規則，就不會有安全問題。

## 需要幫助？

如果遇到問題，可以：
1. 檢查瀏覽器控制台是否有錯誤訊息
2. 確認 Firebase Console 中的服務都已啟用
3. 確認環境變數格式正確（JSON 字串）
