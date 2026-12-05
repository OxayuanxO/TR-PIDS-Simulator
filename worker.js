/**
 * TR-PIDS TDX 代理（Cloudflare Worker）
 *
 * 用途：讓 index.html 的「TDX 真實資料」模式取得交通部 TDX 運輸資料流通服務的臺鐵資料，
 *       而 TDX 的 Client ID / Client Secret 只存在 Worker 的環境變數（Secret），不會出現在前端。
 *
 * 前端呼叫格式：GET https://<你的 worker>/tra/<TDX 臺鐵 v3 路徑>
 *   例：/tra/StationLiveBoard/Station/4220          → 車站即時到離站看板（臺南）
 *       /tra/DailyStationTimetable/Today/Station/4220 → 今日車站時刻表
 *       /tra/Alert                                    → 營運通阻
 * 轉發到：https://tdx.transportdata.tw/api/basic/v3/Rail/TRA/<同一路徑>?$format=JSON
 *
 * 環境變數：
 *   TDX_CLIENT_ID      （Secret，必填）
 *   TDX_CLIENT_SECRET  （Secret，必填）
 *   ALLOWED_ORIGINS    （選填，逗號分隔，例如 "https://example.github.io,http://localhost:8000"；
 *                        未設定時為 "*"。直接用 file:// 開 index.html 時瀏覽器送出的 Origin 是 "null"，
 *                        若有設定白名單，請把 null 也加進去）
 *
 * 路徑與欄位以 TDX 官方 Swagger 文件為準：https://tdx.transportdata.tw/api-service/swagger
 */

const TDX_AUTH_URL = 'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
const TDX_BASE = 'https://tdx.transportdata.tw/api/basic/v3/Rail/TRA/';

// 只允許看板需要的唯讀端點，避免 Worker 被當成任意 TDX 代理
const ALLOW = [
  [/^StationLiveBoard(\/Station\/\d{4})?$/, 30],
  [/^TrainLiveBoard(\/TrainNo\/\w{1,6})?$/, 30],
  [/^DailyStationTimetable\/Today(\/Station\/\d{4})?$/, 1800],
  [/^DailyStationTimetable\/TrainDate\/\d{4}-\d{2}-\d{2}(\/Station\/\d{4})?$/, 1800],
  [/^DailyTrainTimetable\/Today(\/TrainNo\/\w{1,6})?$/, 1800],
  [/^DailyTrainTimetable\/TrainDate\/\d{4}-\d{2}-\d{2}$/, 1800],
  [/^Alert$/, 120],
  [/^News$/, 600],
  [/^Station$/, 86400],
];
// 允許前端附帶的 OData 參數
const PASS_QUERY = ['$select', '$filter', '$orderby', '$top', '$skip'];

let tokenCache = null; // { token, exp }（同一個 isolate 內共用）

async function getToken(env) {
  if (tokenCache && tokenCache.exp - 60_000 > Date.now()) return tokenCache.token;
  if (!env.TDX_CLIENT_ID || !env.TDX_CLIENT_SECRET) throw new HttpError(500, 'Worker 尚未設定 TDX_CLIENT_ID / TDX_CLIENT_SECRET');
  const res = await fetch(TDX_AUTH_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: env.TDX_CLIENT_ID,
      client_secret: env.TDX_CLIENT_SECRET,
    }),
  });
  if (!res.ok) throw new HttpError(502, `TDX 認證失敗（HTTP ${res.status}）`);
  const j = await res.json();
  tokenCache = { token: j.access_token, exp: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
  return tokenCache.token;
}

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function corsHeaders(req, env) {
  const origin = req.headers.get('Origin');
  const allowed = (env.ALLOWED_ORIGINS || '*').split(',').map(s => s.trim()).filter(Boolean);
  let allow = '*';
  if (!allowed.includes('*')) allow = origin && allowed.includes(origin) ? origin : allowed[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Accept, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(body, status, extra) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...extra },
  });
}

export default {
  async fetch(req, env, ctx) {
    const cors = corsHeaders(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'GET') return json({ error: 'Method not allowed' }, 405, cors);

    const url = new URL(req.url);
    if (url.pathname === '/' || url.pathname === '/health') {
      return json({ ok: true, service: 'tr-pids-tdx-proxy' }, 200, cors);
    }
    const m = /^\/tra\/(.+)$/.exec(url.pathname);
    if (!m) return json({ error: 'Not found. Use /tra/<TDX TRA v3 path>' }, 404, cors);

    const path = decodeURIComponent(m[1]).replace(/\/+$/, '');
    const rule = ALLOW.find(([re]) => re.test(path));
    if (!rule) return json({ error: `Path not allowed: ${path}` }, 403, cors);
    const ttl = rule[1];

    // 組上游網址（強制 JSON）
    const up = new URL(TDX_BASE + path);
    up.searchParams.set('$format', 'JSON');
    for (const k of PASS_QUERY) {
      const v = url.searchParams.get(k);
      if (v && v.length <= 500) up.searchParams.set(k, v);
    }

    // 先查邊緣快取（快取鍵不含任何認證資訊）
    const cache = caches.default;
    const cacheKey = new Request(up.toString(), { method: 'GET' });
    let res = await cache.match(cacheKey);
    if (!res) {
      try {
        let token = await getToken(env);
        let upRes = await fetch(up.toString(), {
          headers: { authorization: `Bearer ${token}`, accept: 'application/json', 'accept-encoding': 'br, gzip' },
        });
        if (upRes.status === 401) { // token 過期：重取一次
          tokenCache = null;
          token = await getToken(env);
          upRes = await fetch(up.toString(), { headers: { authorization: `Bearer ${token}`, accept: 'application/json' } });
        }
        if (!upRes.ok) {
          const text = await upRes.text();
          return json({ error: `TDX HTTP ${upRes.status}`, detail: text.slice(0, 300) }, upRes.status === 429 ? 429 : 502, cors);
        }
        const body = await upRes.text();
        res = new Response(body, {
          status: 200,
          headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': `public, max-age=${ttl}` },
        });
        ctx.waitUntil(cache.put(cacheKey, res.clone()));
      } catch (e) {
        return json({ error: e.message || String(e) }, e.status || 502, cors);
      }
    }
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(cors)) out.headers.set(k, v);
    out.headers.set('cache-control', `public, max-age=${Math.min(ttl, 60)}`);
    return out;
  },
};
