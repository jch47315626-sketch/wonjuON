/**
 * 공공데이터포털(apis.data.go.kr) 공통 도우미: 인증키, 다시 시도하는 fetch, 간단한 XML 읽기, 한국 시간.
 */

export function requireDataKey() {
  const key = process.env.DATA_GO_KR_KEY || process.env.TOURAPI_KEY;
  if (!key) throw new Error('DATA_GO_KR_KEY(또는 TOURAPI_KEY) 가 없습니다.');
  return key;
}

/**
 * 공공데이터포털·시청 사이트는 가끔 몇십 초씩 연결을 안 받아요(fetch failed).
 * 몇 초 만에 포기하지 않도록 5초 → 20초 → 60초 쉬면서 다시 해 봐요.
 */
export const RETRY_WAITS_MS = [5_000, 20_000, 60_000];

/** 'fetch failed' 만으로는 이유를 알 수 없어서, 안쪽 원인(ECONNRESET, 시간 초과 등)을 붙여요 */
export function errorText(e) {
  const code = e?.cause?.code || e?.cause?.message;
  if (e?.name === 'TimeoutError') return '응답 시간 초과';
  return code ? `${e.message} (${code})` : String(e?.message ?? e);
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 늦게 답하거나 끊기면 다시 해 봐요 (기본 4번: 처음 + 3번) */
export async function fetchText(url, tries = RETRY_WAITS_MS.length + 1, timeoutMs = 30_000) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      const text = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
      // 키 문제·활용신청 안 됨은 200 으로 와도 본문에 오류가 들어 있어요
      const err = text.match(/<returnAuthMsg>([^<]+)<\/returnAuthMsg>/)?.[1];
      if (err) throw new Error(`공공데이터포털 오류: ${err} (활용신청을 했는지 확인해 주세요)`);
      return text;
    } catch (e) {
      if (i >= tries || /활용신청|HTTP 4/.test(e.message)) throw new Error(errorText(e));
      const wait = RETRY_WAITS_MS[Math.min(i, RETRY_WAITS_MS.length) - 1];
      console.warn(`다시 시도 ${i}/${tries - 1} (${Math.round(wait / 1000)}초 뒤): ${errorText(e)}`);
      await sleep(wait);
    }
  }
}

/**
 * fetch 와 같지만, 연결이 끊기거나(fetch failed) 서버가 5xx 로 답하면 쉬었다가 다시 해 봐요.
 * 응답(Response)을 그대로 돌려줘서 본문 검사는 부르는 쪽에서 해요.
 */
export async function fetchRetrying(url, init = {}, timeoutMs = 60_000) {
  const tries = RETRY_WAITS_MS.length + 1;
  for (let i = 1; ; i++) {
    let res;
    try {
      res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      if (res.status < 500 || i >= tries) return res;
      await res.text();
      console.warn(`다시 시도 ${i}/${tries - 1}: HTTP ${res.status}`);
    } catch (e) {
      if (i >= tries) throw new Error(errorText(e));
      console.warn(`다시 시도 ${i}/${tries - 1}: ${errorText(e)}`);
    }
    await sleep(RETRY_WAITS_MS[i - 1]);
  }
}

export async function fetchJson(url) {
  const text = await fetchText(url);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`JSON 이 아닌 응답: ${text.slice(0, 200)}`);
  }
}

/** <item> … </item> 을 하나씩 잘라 { 태그: 값 } 으로 */
export function xmlItems(xml) {
  return (xml.match(/<item>[\s\S]*?<\/item>/g) ?? []).map((whole) => {
    const out = {};
    // 바깥 <item> 을 벗겨야 안쪽 태그를 하나씩 읽어요
    const item = whole.slice('<item>'.length, -'</item>'.length);
    for (const m of item.matchAll(/<(\w+)>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/\1>/g))
      out[m[1]] = decode(m[2].trim());
    return out;
  });
}

function decode(s) {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

/** 지금 한국 시간을 { date: 'YYYYMMDD', iso: 'YYYY-MM-DD', hour, minute } 로 (분 단위로 당길 수 있음) */
export function kstNow(minusMinutes = 0) {
  const t = new Date(Date.now() + 9 * 3600_000 - minusMinutes * 60_000);
  const iso = t.toISOString().slice(0, 10);
  return {
    date: iso.replace(/-/g, ''),
    iso,
    hour: t.getUTCHours(),
    minute: t.getUTCMinutes(),
  };
}

/** 강원도는 2023년 6월부터 '강원특별자치도'. API마다 옛 이름을 쓰는 곳이 있어 둘 다 해 봐요. */
export const GANGWON_NAMES = ['강원특별자치도', '강원도'];
