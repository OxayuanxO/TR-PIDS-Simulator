# TR-PIDS-Simulator

臺鐵 2026 年起換裝的新式「黑灰底長條型」車站列車資訊顯示器（PIDS）網頁重現。
以 4 張實拍照片（善化 2 月台、新台南地下大廳 ×2、新台南 1B 月台）為最高依據，用 HTML／CSS／SVG／網頁字型重畫，**沒有使用任何照片當背景**。

> 這是愛好者製作的模擬作品，與臺灣鐵路公司無關。模擬器產生的時刻表是依車次規則生成的示意資料，不是真實時刻表；要看真實資料請用 TDX 模式。

| 檔案 | 說明 |
|---|---|
| `index.html` | 主程式，單一檔案（CSS／JS 內嵌，字型來自 Google Fonts） |
| `worker.js` | Cloudflare Worker：TDX API 代理，金鑰只存在 Worker 環境變數 |
| `wrangler.toml` | Worker 部署設定（不含金鑰） |
| `RESEARCH.md` | 研究摘要、來源連結、照片量測、推測清單、與照片的比對結果 |
| `manifest.webmanifest`、`icon-*.png`、`apple-touch-icon.png` | 手機「加入主畫面」用的設定與圖示（圖示是用色塊畫的迷你看板） |

## 快速開始

直接用瀏覽器開啟 `index.html` 即可，預設是「內建模擬器＋新台南 1B 月台看板」。

想用本機伺服器（例如之後要接 TDX、設定 CORS 白名單）：

```bash
python3 -m http.server 8000
# 開啟 http://localhost:8000/
```

畫面以原生解析度繪製（雙列看板 1920×540，大型多列 1920×1080），再依視窗等比例縮放置中，不會變形。時間一律使用 Asia/Taipei，與電腦本身的時區無關。

## 操作

| 操作 | 功能 |
|---|---|
| `S` 或長按畫面 2 秒（手機用長按） | 開／關設定面板 |
| `F` | 全螢幕 |
| `L` | 立即切換中／英文頁 |
| `Esc` | 關閉面板 |

設定會自動存到瀏覽器的 localStorage（`trpids.settings.v1`），面板最下方可「重設為預設值」。滑鼠停 3 秒不動會隱藏游標，方便當成看板掛著。

### 手機／平板

1. 用手機瀏覽器開啟網站網址（GitHub Pages 的 `https://<帳號>.github.io/TR-PIDS-Simulator/`）。要用 https 網址開，「螢幕常亮」和「加入主畫面」才有作用
2. **橫放**。看板是 1920×540 的長條，直拿只有手機寬度那麼小
3. **長按畫面 2 秒**開設定面板（手機沒有鍵盤，S／F／L 快捷鍵用不到；中英文頁會自動輪替）。面板右上「關閉」收起
4. 去掉網址列：
   - **iPhone**：Safari 不支援網頁全螢幕，請按「分享 →加入主畫面」，之後從主畫面圖示開啟就沒有網址列（iPhone 不能鎖定方向，請關掉直向鎖定再橫放）
   - **iPad**：面板的「全螢幕」可以用；也可以加入主畫面
   - **Android**：面板的「全螢幕」會隱藏網址列並鎖成橫向；或用 Chrome 選單「加到主畫面／安裝應用程式」，之後從圖示開啟直接全螢幕、橫向
5. 想把平板當看板掛著：面板「手機／平板 → 螢幕保持常亮」在手機、平板上預設開啟（電腦預設關）。iOS 要 16.4 以上；開了省電模式時系統可能不允許，面板會顯示狀態

有瀏海或動態島的手機橫放時，看板會自動避開瀏海，不會被切到。

### 設定面板

- **顯示**：車站、版型、月台、大廳篩選（全部／北上／南下／指定月台）、排序規則
- **中英文切換**：中文頁、英文頁秒數（預設各 8 秒；任一設 0 就只顯示另一種語言）、過場（瞬切／淡出淡入）。跑馬燈不跟著換頁
- **跑馬燈**：捲動方式（開頭停留後捲動／連續捲動）、速度、首列停靠站、異常／通阻訊息（黃色或白色）、英文訊息；中文與英文訊息各一個文字框，一行一則，`{date}` 在中文是民國日期、在英文是英文日期
- **外觀**：方向色（北藍南綠，預設關）、對號列車色塊（依照片校色的藍紫／官方說法的紫）、進站圓點與顏色、字型（Noto 網頁字型／微軟正黑體＋Segoe UI）、外框
- **資料來源**：內建模擬器／TDX 真實資料／照片情境重現
- **模擬器**：誤點、開車未定、停駛機率；觀光列車開關；停駛保留時間；測試按鈕（首列→開車未定、首列→停駛、首列誤點 +5 分、首列進站（看圓點）、全線中斷、清除異常）
- **時鐘**：即時，或自訂起始時間加倍速（1×／5×／30×／120×），方便快轉觀察看板變化
- **手機／平板**：螢幕保持常亮；目前裝置怎麼去掉網址列的說明

### 版型

| 版型 | 說明 | 依據 |
|---|---|---|
| 月台型 | 標題列最左有白色圓角月台方塊；備註欄顯示車廂數或「-」 | 照片 1、4 |
| 大廳型 | 沒有月台方塊；備註欄顯示月台（如「2A月台」） | 照片 2、3 |
| 大型多列 | 16:9、8 列，加上經由、月台、停靠站欄 | **推測**：沒找到照片，依官方公布的完整欄位順序設計 |

### 跑馬燈

- **捲動方式**：每則訊息從左緣出現、停留 3 秒，往左捲到結尾再停 2 秒，然後換下一則；比畫面短的訊息停 6 秒。這樣畫面上隨時都是滿的。這是從照片推論的（照片 3、4 的訊息開頭都剛好停在左緣），也可以改成連續捲動
- **輪播內容**：異常／通阻訊息 → 第一列列車的沿途停靠站（中、英）→ 一般訊息（中、英），一般訊息每則輪完再從頭
- **停靠站**：例如「10:58 開往潮州　103次自強號　沿途停靠站：新左營、高雄、屏東、潮州」，英文是「10:58 T.C.EXP 103 to Chaozhou　Stops: …」
- **異常／通阻**：模擬器會依看板上的停駛、開車未定班次產生「【旅客須知】」，按「全線中斷」會出現「【營運通阻】」；TDX 模式顯示 TDX 營運通阻（Alert）。預設黃字

### 進站圓點

列車接近（到站前 90 秒起）和停靠月台時，那一列最前面會出現上下兩個圓點交替閃爍（上亮下暗、下亮上暗，每 0.5 秒換一次）。始發列車在開車前 5 分鐘起視為停靠中。TDX 模式改用列車即時位置判斷。

### 照片情境重現

資料來源選「照片情境重現」，可以逐張重現 4 張照片當下的畫面（車站、版型、時間、班次、跑馬燈位置都對齊照片）。也可以用網址直接開：

```
index.html?scenario=photo2&freeze=1
```

### 網址參數（只對本次開啟有效，不會寫進設定）

| 參數 | 例 | 說明 |
|---|---|---|
| `scenario` | `photo1`～`photo4` | 開啟照片情境 |
| `freeze` | `1` | 凍結時間與跑馬燈（截圖用） |
| `lang` | `zh`／`en` | 鎖定語言 |
| `mode` | `platform`／`lobby`／`multi` | 版型 |
| `station`、`platform` | `臺南`、`1B` | 車站、月台 |
| `src` | `sim`／`tdx` | 資料來源 |
| `time` | `10:24` 或 `2026-12-05T10:24` | 從指定時間開始 |
| `bezel` | `0` | 不畫外框 |
| `tickx` | `-120` | 跑馬燈起始位置（px） |
| `nohint` | `1` | 不顯示開場提示 |
| `lobbyFilter`、`lobbyPlat`、`sort`、`dirColor`、`purple`、`font` | | 同面板設定 |

## TDX 真實資料（選用）

前端**不放任何金鑰**。`index.html` 只呼叫你自己的 Cloudflare Worker，由 Worker 向 [TDX 運輸資料流通服務](https://tdx.transportdata.tw/) 取 token 並轉發資料。

### 1. 取得 TDX 金鑰

到 TDX 註冊會員，在會員中心取得 **Client ID** 與 **Client Secret**。

### 2. 部署 Worker（Wrangler CLI）

```bash
npm install -g wrangler        # 或之後都用 npx wrangler
wrangler login

# 金鑰存成 Worker Secret（會提示輸入，不會寫進任何檔案）
wrangler secret put TDX_CLIENT_ID
wrangler secret put TDX_CLIENT_SECRET

wrangler deploy
# 完成後會得到 https://tr-pids-proxy.<你的子網域>.workers.dev
```

不用 CLI 也可以：Cloudflare 後台 → Workers & Pages → 建立 Worker → 貼上 `worker.js` → Settings → Variables and Secrets，新增 `TDX_CLIENT_ID`、`TDX_CLIENT_SECRET`（類型選 Secret）。

### 3. 限制來源（建議）

`wrangler.toml` 的 `ALLOWED_ORIGINS` 預設是 `"*"`。正式使用時改成你放 `index.html` 的網址，多個用逗號分隔：

```toml
[vars]
ALLOWED_ORIGINS = "https://你的帳號.github.io,http://localhost:8000"
```

直接用 `file://` 開 `index.html` 時，瀏覽器送出的 Origin 是 `null`，有設白名單的話要把 `null` 也加進去。

### 4. 測試與連接

```bash
curl https://tr-pids-proxy.<子網域>.workers.dev/health
curl https://tr-pids-proxy.<子網域>.workers.dev/tra/StationLiveBoard/Station/4220   # 臺南
```

打開 `index.html` → 按 `S` → 資料來源選「TDX 真實資料」→ 填入 Worker 網址 → 「立即更新」。面板會顯示更新時間與筆數。

### Worker 行為

- 只轉發看板需要的唯讀端點：`StationLiveBoard`、`TrainLiveBoard`、`DailyStationTimetable`、`DailyTrainTimetable`、`Alert`、`News`、`Station`，其他路徑一律 403，避免被當成任意代理
- `/tra/<路徑>` 轉發到 `https://tdx.transportdata.tw/api/basic/v3/Rail/TRA/<路徑>?$format=JSON`；只放行 `$select`、`$filter`、`$orderby`、`$top`、`$skip`
- token 快取在 Worker 記憶體，遇到 401 會重取一次
- 用 Cloudflare 邊緣快取減少 TDX 呼叫：即時看板 30 秒、時刻表 30 分、通阻 2 分

### TDX 模式的限制

- TDX 沒有「開車未定」這種狀態，這個狀態只有模擬器會出現
- 進站圓點依 `TrainLiveBoard` 的列車位置（在本站「進站中」或「在站上」）；拿不到位置時，依表定與誤點時間推算
- 跑馬燈的首列停靠站來自 `DailyTrainTimetable/Today/TrainNo/{車次}`，首列換車時才查一次
- 資料每 30 秒更新一次（Worker 端另有邊緣快取）
- 即時看板只涵蓋近期班次；看板會用「今日車站時刻表＋即時看板」合併，即時資料有的班次才會顯示誤點與停駛
- 部分班次 TDX 沒有月台資料，面板可選「照樣顯示」或「隱藏」
- 車站代碼為 TDX v3 的 4 碼代碼（例：臺北 1000、臺中 3300、嘉義 4080、善化 4170、臺南 4220、新左營 4340、高雄 4400）。欄位名稱以 [TDX Swagger](https://tdx.transportdata.tw/api-service/swagger) 為準，若 TDX 改版請對照調整 `index.html` 第 10 節

## 字型

- 網頁字型：Noto Sans TC（中文）＋Noto Sans（英數，時間數字用 87% 字寬模擬照片中偏窄的數字）
- 系統字型選項：微軟正黑體＋Segoe UI。照片中的英數字形接近 Segoe 系列，在 Windows 上選這個會更像
- 右下角時鐘是方正的七段式字形，用 SVG 重畫，不依賴字型

詳細的研究過程、來源與哪些地方是推測，請看 [RESEARCH.md](RESEARCH.md)。
