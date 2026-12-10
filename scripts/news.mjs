/**
 * 원주 뉴스를 열쇠(API 키) 없이 RSS 로 모으고, 그날 가장 알아야 할 뉴스 하나를 고릅니다.
 * (네이버 뉴스 API 는 쓰지 않기로 함, 2026-12-10)
 *
 * 출처
 *  1) 구글 뉴스 '원주' 검색 RSS — 여러 언론사 기사를 한 번에 (누르면 언론사 원문으로 감)
 *  2) 원주투데이 RSS — 원주 지역 신문 (모든 기사가 원주 이야기)
 *  3) 강원도민일보 RSS — 제목에 '원주'가 있는 기사만
 * 한 곳이 실패해도 나머지로 저장해요.
 *
 * '오늘의 뉴스' 고르는 기준 (pickTop)
 *  - 최근 24시간 기사 중에서
 *  - 여러 언론사가 함께 다룬 일일수록 (같은 일을 다룬 기사끼리 묶어 언론사 수를 셈)
 *  - 주민 생활·안전에 바로 닿는 말(폭설·화재·사고·통제·단수·휴교·지원금…)이 있으면 더 높게
 *  - 부고·인사·동정·포토·스포츠 경기 결과·광고성 글은 빼요
 */

export const SOURCE = 'RSS 뉴스 모음';

const FEEDS = [
  {
    name: '구글 뉴스',
    url: 'https://news.google.com/rss/search?q=%EC%9B%90%EC%A3%BC%20when%3A3d&hl=ko&gl=KR&ceid=KR:ko',
    needWonju: true,
  },
  { name: '원주투데이', url: 'https://www.wonjutoday.co.kr/rss/allArticle.xml', press: '원주투데이' },
  {
    name: '강원도민일보',
    url: 'https://www.kado.net/rss/allArticle.xml',
    press: '강원도민일보',
    needWonju: true,
  },
];

const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; WonjuON/1.0; +https://date-3ab2f.web.app)' };

/** 보관 기간: 3일 */
const KEEP_HOURS = 72;

/** '원주'가 들어가도 원주시 이야기가 아닌 말 */
const NOT_WONJU = /원주민|원주율/g;

/** 빼는 글 */
const SKIP =
  /부고|별세|모친상|부친상|빙부상|빙모상|\[인사\]|인사발령|\[동정\]|\[포토\]|\[사진\]|포토뉴스|\[광고\]|\[게시판\]|오늘의 운세|날씨\]|\[알림\]|프로농구|DB프로미|원주\s*DB|K리그|배구|야구|축구|골프|\d+-\d+\s*(승|패)|연승|연패/;

/** 생활·안전에 바로 닿는 말 (높은 가중치) */
const URGENT =
  /폭설|대설|한파|폭염|호우|태풍|지진|산불|화재|불이|사고|사망|숨져|부상|붕괴|정전|단수|가스|통제|폐쇄|휴교|휴업|대피|실종|감염|확진|식중독|경보|주의보|긴급|비상/;

/** 주민에게 쓸모 있는 말 (중간 가중치) */
const USEFUL =
  /지원금|지원|무료|할인|감면|환급|바우처|신청|접수|개통|개장|개관|개최|축제|착공|준공|이전|노선|버스|요금|인상|인하|예산|시장|시의회|조례|선정|유치|일자리|채용|아파트|분양|병원|학교|도로|공사/;

/* ───────────── RSS 읽기 ───────────── */

function decode(s = '') {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? m[1] : '';
};

/** 문자열 → 짧은 id (같은 주소면 늘 같은 값) */
export function hashId(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** 한국 시간 YYYY-MM-DD */
const kstDate = (iso) => new Date(new Date(iso).getTime() + 9 * 3600_000).toISOString().slice(0, 10);

/** RSS 글 하나 → 뉴스 한 건 (원주 이야기가 아니거나 뺄 글이면 null) */
export function parseItem(xml, feed) {
  let title = decode(tag(xml, 'title'));
  const link = decode(tag(xml, 'link'));
  const when = new Date(decode(tag(xml, 'pubDate')) || decode(tag(xml, 'dc:date')));
  if (!title || !link || Number.isNaN(when.getTime())) return null;
  // 구글 뉴스 제목은 "제목 - 언론사" 꼴
  let press = feed.press ?? decode(tag(xml, 'source'));
  if (!feed.press) {
    const m = title.match(/^(.*)\s+-\s+([^-]{2,30})$/);
    if (m) {
      title = m[1].trim();
      press ||= m[2].trim();
    }
  }
  if (feed.needWonju && !/원주/.test(title.replace(NOT_WONJU, ''))) return null;
  if (SKIP.test(title)) return null;
  const summary = feed.press ? decode(tag(xml, 'description')).slice(0, 160) : undefined;
  const publishedAt = when.toISOString();
  return {
    id: hashId(link),
    title,
    summary: summary || undefined,
    url: link,
    press: press || feed.name,
    date: kstDate(publishedAt),
    publishedAt,
    via: feed.name,
  };
}

async function fetchFeed(feed) {
  let lastErr;
  for (let i = 1; i <= 3; i++) {
    try {
      const res = await fetch(feed.url, { headers: UA, signal: AbortSignal.timeout(20_000) });
      const xml = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const items = xml.match(/<item[\s>][\s\S]*?<\/item>/g) ?? [];
      if (!items.length) throw new Error(`글이 없어요: ${xml.slice(0, 120)}`);
      return items.map((x) => parseItem(x, feed)).filter(Boolean);
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 3000 * i));
    }
  }
  throw lastErr;
}

/* ───────────── 같은 일 묶기 ───────────── */

const simplify = (t) =>
  t
    .replace(/\[[^\]]*\]|\([^)]*\)|<[^>]*>|「|」|'|'|'|"|"|"|…|·|,|\.|!|\?/g, ' ')
    .replace(/원주시?|강원(특별자치도|도)?/g, '')
    .replace(/\s+/g, '');

/** 두 글자씩 묶어 겹치는 비율 (0~1) */
export function similar(a, b) {
  const grams = (t) => new Set(Array.from({ length: Math.max(t.length - 1, 0) }, (_, i) => t.slice(i, i + 2)));
  const ga = grams(simplify(a));
  const gb = grams(simplify(b));
  if (!ga.size || !gb.size) return 0;
  let both = 0;
  for (const g of ga) if (gb.has(g)) both++;
  return both / Math.min(ga.size, gb.size);
}

/** 같은 일을 다룬 기사끼리 묶어요. 반환: [[기사, …], …] */
export function cluster(items) {
  const groups = [];
  for (const it of items) {
    const g = groups.find((grp) => grp.some((o) => similar(o.title, it.title) >= 0.55));
    if (g) g.push(it);
    else groups.push([it]);
  }
  return groups;
}

/* ───────────── 오늘의 뉴스 고르기 ───────────── */

/** 묶음 하나의 점수와 이유 */
export function scoreGroup(group, now = new Date()) {
  const presses = new Set(group.map((n) => n.press));
  const titles = group.map((n) => n.title).join(' ');
  const newest = Math.max(...group.map((n) => new Date(n.publishedAt).getTime()));
  const hours = (now.getTime() - newest) / 3600_000;
  let score = presses.size * 3;
  const reasons = [];
  if (presses.size >= 2) reasons.push(`언론사 ${presses.size}곳이 다룸`);
  if (URGENT.test(titles)) {
    score += 6;
    reasons.push('생활·안전 관련');
  } else if (USEFUL.test(titles)) {
    score += 2;
  }
  if (hours <= 6) score += 2;
  else if (hours <= 12) score += 1;
  return { score, presses: presses.size, reasons, hours };
}

/**
 * 최근 24시간 기사 중 가장 중요한 일 하나. 고를 게 없으면 null.
 * 대표 기사는 그 묶음에서 원주 지역 신문 → 가장 최근 순으로 골라요.
 */
export function pickTop(items, now = new Date()) {
  const recent = items.filter((n) => now.getTime() - new Date(n.publishedAt).getTime() <= 24 * 3600_000);
  if (!recent.length) return null;
  const ranked = cluster(recent)
    .map((g) => ({ g, ...scoreGroup(g, now) }))
    .sort((a, b) => b.score - a.score || a.hours - b.hours);
  const best = ranked[0];
  const lead = [...best.g].sort(
    (a, b) =>
      Number(b.press === '원주투데이') - Number(a.press === '원주투데이') ||
      b.publishedAt.localeCompare(a.publishedAt),
  )[0];
  return {
    ...lead,
    related: best.g.length,
    presses: best.presses,
    reason: best.reasons.join(' · ') || '오늘 원주 소식',
    score: best.score,
  };
}

/* ───────────── 모으기 ───────────── */

export async function fetchWonjuNews(now = new Date(), keepHours = KEEP_HOURS) {
  const sources = [];
  const all = [];
  for (const feed of FEEDS) {
    try {
      const got = await fetchFeed(feed);
      sources.push({ name: feed.name, count: got.length });
      all.push(...got);
    } catch (e) {
      sources.push({ name: feed.name, count: 0, error: e.message });
    }
  }
  const since = now.getTime() - keepHours * 3600_000;
  const seen = new Set();
  const items = all
    .filter((n) => new Date(n.publishedAt).getTime() >= since)
    .filter((n) => new Date(n.publishedAt).getTime() <= now.getTime() + 3600_000)
    // 같은 주소·같은 제목은 한 번만
    .filter((n) => {
      const k = simplify(n.title);
      if (seen.has(n.id) || seen.has(k)) return false;
      seen.add(n.id);
      seen.add(k);
      return true;
    })
    .map((n) => Object.fromEntries(Object.entries(n).filter(([, v]) => v !== undefined)))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return { items, sources, top: pickTop(items, now) };
}
