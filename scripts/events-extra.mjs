/**
 * TourAPI 말고 원주 행사를 더 모으는 곳 두 군데와, 여러 출처를 하나로 합치는 함수.
 *
 * 1) 원주시청 '주요 문화행사' 달력 (www.wonju.go.kr/www/selectCtyhllCldrList.do?key=213)
 *    백운아트홀 공연, 시립예술단, 시 주최 문화행사. 공공누리 제1유형(출처표시).
 *    robots.txt 는 /www/ 를 허용하고 사진이 있는 /DATA/ 는 막아서, 사진은 쓰지 않고 글만 읽습니다.
 * 2) 원주문화재단 '공연·전시·행사' (www.wcf.or.kr/perform/concert/index.php)
 *    재단 행사와 지역 단체가 직접 올린 공연·전시·축제. robots.txt 없음.
 *    포스터는 올린 단체 저작물이라 사진은 쓰지 않고, 사실 정보(이름·기간·장소·요금·문의)와 원문 링크만 씁니다.
 *
 * 두 사이트 모두 부담을 주지 않도록 요청 사이에 쉬고, 상세 화면은 기간 안의 행사만 읽습니다.
 */

const CITY = 'https://www.wonju.go.kr';
const WCF = 'http://www.wcf.or.kr';
export const CITY_SOURCE = '원주시청 문화행사';
export const WCF_SOURCE = '원주문화재단';

const UA = { 'User-Agent': 'wonjuON-event-bot/1.0' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·' };

/** HTML 조각 → 평문 */
export function text(html) {
  return (html ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    // 진짜 HTML 태그만 지움 ('<환희의 송가>' 같은 한글 꺾쇠 제목은 남김)
    .replace(/<\/?[a-zA-Z!][^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&(\w+);/g, (m, n) => ENTITIES[n] ?? m)
    .replace(/[ \t\r\f\v]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const orUndefined = (s) => (s ? s : undefined);

/** 오늘(한국 시간)에서 n일 더한 날 YYYY-MM-DD */
export function kstDay(n = 0) {
  return new Date(Date.now() + 9 * 3600_000 + n * 86400_000).toISOString().slice(0, 10);
}

/** 사이트가 가끔 연결을 끊거나 차단 화면을 줘서 몇 번 다시 시도합니다. */
async function get(url, mustInclude, tries = 4) {
  let last;
  for (let i = 0; i < tries; i++) {
    if (i) await sleep(2000 * i);
    try {
      const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      if (mustInclude && !html.includes(mustInclude)) {
        throw new Error('행사 화면이 아닌 것을 받음 (접속 차단 화면일 수 있음)');
      }
      return html;
    } catch (e) {
      last = e;
    }
  }
  throw new Error(`${url} 읽기 실패: ${last?.message}`);
}

/** 이름으로 분류 짐작 */
function guessCategory(title, hint = '') {
  const t = `${hint} ${title}`;
  if (/전시|展|사진전|개인전|회원전|초대전|기획전|아트페어/.test(t)) return '전시';
  if (/축제|페스티벌|festival|문화제|마켓|야시장|장터|카니발/i.test(t)) return '축제';
  if (/공연|연주|콘서트|음악회|뮤지컬|연극|오페라|리사이틀|독주회|합창|발레|무용|국악|마당극|쇼/i.test(t))
    return '공연';
  return '행사';
}

// ───────────────────────── 원주시청 문화행사 달력 ─────────────────────────

/** 시청 달력 목록 HTML → [{ no, badge, title, startDate, endDate, place, thumb }] */
export function parseCityList(html) {
  const out = [];
  const parts = html.split('<div class="cont_area">');
  for (let i = 1; i < parts.length; i++) {
    const before = parts[i - 1].slice(-600);
    const li = parts[i];
    const link = li.match(/href="\.?\/?(ctyhllCldrView\.do\?[^"]*ctyhllCldrNo=(\d+)[^"]*)"[^>]*>([\s\S]*?)<\/a>/);
    const period = li.match(/(\d{4}-\d{2}-\d{2})\s*~\s*(\d{4}-\d{2}-\d{2})/);
    if (!link || !period) continue;
    const fields = {};
    for (const m of li.matchAll(/<span class="dt">([\s\S]*?)<\/span>\s*<span class="dd">([\s\S]*?)<\/span>/g)) {
      fields[text(m[1])] = text(m[2]);
    }
    const thumb = before.match(/<div class="image">\s*<img src="([^"]+)"[^>]*>\s*<\/div>\s*$/);
    out.push({
      no: link[2],
      // 목록에 있는 상세 주소 그대로 (파라미터가 빠지면 사이트가 500 을 줌)
      href: link[1].replace(/&amp;/g, '&'),
      badge: text(li.match(/p-badge[^>]*>([^<]*)</)?.[1]),
      title: text(link[3]),
      startDate: period[1],
      endDate: period[2],
      place: fields['장소'] ?? '',
      thumb: thumb ? thumb[1] : undefined,
    });
  }
  return out;
}

/** 시청 달력 상세 HTML → { fields: {구분, 시간, 장소, ...}, image, body } */
export function parseCityView(html) {
  const fields = {};
  for (const m of html.matchAll(/<span class="dt">([\s\S]*?)<\/span>\s*<span class="dd">([\s\S]*?)<\/span>/g)) {
    fields[text(m[1])] = text(m[2]);
  }
  const image = html.match(/<div class="detail_screen_box">\s*<div class="image">\s*<img src="([^"]+)"/);
  const body = html.match(/<h3>내용<\/h3>([\s\S]*?)<div class="text_center">/);
  return { fields, image: image?.[1], body: body ? text(body[1]) : '' };
}

/** 원주시청 '주요 문화행사' 달력에서 from~to 기간 행사를 모읍니다. */
export async function fetchCityEvents({ from = kstDay(-180), to = kstDay(365), log = console.log } = {}) {
  const rows = [];
  const seen = new Set();
  for (let page = 1; page <= 40; page++) {
    const url = `${CITY}/www/selectCtyhllCldrList.do?key=213&pageUnit=9&searchCnd=all&bgnde=${from}&endde=${to}&pageIndex=${page}`;
    const items = parseCityList(await get(url, 'selectCtyhllCldrList'));
    const fresh = items.filter((x) => !seen.has(x.no));
    if (fresh.length === 0) break;
    fresh.forEach((x) => seen.add(x.no));
    rows.push(...fresh);
    await sleep(800);
  }

  const events = [];
  for (const r of rows) {
    const url = `${CITY}/www/ctyhllCldrView.do?key=213&ctyhllCldrNo=${r.no}`;
    let view = { fields: {}, image: undefined, body: '' };
    try {
      view = parseCityView(await get(`${CITY}/www/${r.href}`, 'detail_screen_box'));
    } catch (e) {
      log(`시청 행사 상세 건너뜀: ${e.message}`);
    }
    await sleep(600);
    const f = view.fields;
    const overview = view.body && view.body !== r.title ? view.body.slice(0, 600) : undefined;
    events.push({
      id: `city-${r.no}`,
      title: r.title,
      category: r.badge === '축' ? '축제' : guessCategory(r.title, f['구분']),
      startDate: r.startDate,
      endDate: r.endDate,
      place: f['장소'] || r.place || '원주',
      fee: orUndefined(f['입장권'] || f['요금'] || f['관람료']),
      playtime: orUndefined([f['시간'], f['소요시간'] && `${f['소요시간']} 걸려요`].filter(Boolean).join(' · ')),
      host: orUndefined(f['주최/주관'] || f['주최']),
      tel: orUndefined(f['문의']),
      target: orUndefined(f['대상']),
      overview,
      url,
      source: CITY_SOURCE,
      sourceId: r.no,
    });
  }
  log(`원주시청 문화행사 달력: ${events.length}건 (${from} ~ ${to})`);
  return events;
}

// ───────────────────────── 원주문화재단 공연·전시·행사 ─────────────────────────

/** 재단 목록에서 빼는 분류 (행사가 아닌 모집·교육 글) */
const WCF_SKIP = ['모집&공고', '모집&amp;공고', '교육&포럼', '교육&amp;포럼', '기타'];
/** 분류가 공연이어도 제목이 이러면 모집 글이라 뺌 */
const RECRUIT = /모집|수강생|대관/;

/** 재단 목록 HTML → [{ no, genre, title, startDate, endDate }] */
export function parseWcfList(html) {
  const out = [];
  for (const a of html.match(/<a href="[^"]*view\.php\?[^"]*no=\d+[^"]*">[\s\S]*?<\/a><\/div>/g) ?? []) {
    const no = a.match(/[?&]no=(\d+)/)?.[1];
    const title = a.match(/<p class="h1[^"]*">([\s\S]*?)<\/p>/);
    const period = a.match(/(\d{4}-\d{2}-\d{2})\s*~\s*(\d{4}-\d{2}-\d{2})/);
    if (!no || !title || !period) continue;
    out.push({
      no,
      genre: text(a.match(/<i class="bat">([\s\S]*?)<\/i>/)?.[1]),
      title: text(title[1]),
      startDate: period[1],
      endDate: period[2],
    });
  }
  return out;
}

/** 재단 상세 HTML → { fields: {공연/행사 장소, 가격정보, ...}, body } */
export function parseWcfView(html) {
  const fields = {};
  for (const m of html.matchAll(/<span class="h">([\s\S]*?)<\/span>\s*<span class="t">([\s\S]*?)<\/span>/g)) {
    fields[text(m[1])] = text(m[2]);
  }
  const body = html.match(/<div class="bbs_vcont">([\s\S]*?)<\/div>\s*<div class="bbs_vbotm/);
  return { fields, body: body ? text(body[1]) : '' };
}

/** "0원" → "무료", "0000-00-00" 같은 빈 값 → undefined */
function wcfFee(s) {
  if (!s) return undefined;
  if (/^0\s*원$/.test(s.trim())) return '무료';
  return s;
}

/** 원주문화재단 '공연·전시·행사'에서 from~to 기간 행사를 모읍니다. */
export async function fetchWcfEvents({ from = kstDay(-180), to = kstDay(365), log = console.log } = {}) {
  const rows = [];
  const seen = new Set();
  for (let page = 1; page <= 60; page++) {
    const url = `${WCF}/perform/concert/index.php?tsort=1&msort=8&s_concert_s_day=${from}&s_concert_e_day=${to}&page=${page}`;
    const items = parseWcfList(await get(url, 'view.php'));
    const fresh = items.filter((x) => !seen.has(x.no));
    if (fresh.length === 0) break;
    fresh.forEach((x) => seen.add(x.no));
    rows.push(...fresh);
    await sleep(800);
  }

  const kept = rows.filter((r) => !WCF_SKIP.includes(r.genre) && !RECRUIT.test(r.title) && r.endDate >= from);
  const events = [];
  for (const r of kept) {
    const url = `${WCF}/perform/concert/view.php?tsort=1&msort=8&no=${r.no}`;
    let view = { fields: {}, body: '' };
    try {
      view = parseWcfView(await get(url, 'bbs_view'));
    } catch (e) {
      log(`재단 행사 상세 건너뜀: ${e.message}`);
    }
    await sleep(500);
    const f = view.fields;
    const body = view.body.replace(/^문의\s*:.*$/m, '').trim();
    events.push({
      id: `wcf-${r.no}`,
      title: r.title,
      category: r.genre.includes('축제') ? guessCategory(r.title, '축제') : guessCategory(r.title, r.genre),
      startDate: r.startDate,
      endDate: r.endDate,
      place: f['공연/행사 장소'] || '원주',
      fee: wcfFee(f['가격정보']),
      playtime: orUndefined(f['공연/행사 시간']),
      host: orUndefined(f['주최'] || f['주관']),
      tel: orUndefined(f['공연/행사 문의']),
      target: orUndefined(f['관람등급']),
      overview: body.length > 10 ? body.slice(0, 600) : undefined,
      url,
      source: WCF_SOURCE,
      sourceId: r.no,
    });
  }
  log(`원주문화재단 공연·전시·행사: 목록 ${rows.length}건 중 행사 ${events.length}건 (모집·교육 글 뺌)`);
  return events;
}

// ───────────────────────── 여러 출처 합치기 ─────────────────────────

/** 같은 행사인지 비교하려고 이름을 다듬음: 연도·회차·괄호·띄어쓰기·'원주' 등을 뺌 */
export function normalizeTitle(t) {
  return t
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\b20\d{2}\s*년?/g, '')
    .replace(/제?\s*\d+\s*회(차)?/g, '')
    .replace(/[\[\]()<>《》「」『』〈〉【】"'“”‘’·:;,.!?~\-–—_/|&+]/g, '')
    .replace(/원주시?|강원|in|기획공연|정기공연/g, '')
    .replace(/\s+/g, '');
}

const overlaps = (a, b) => a.startDate <= b.endDate && b.startDate <= a.endDate;

function sameEvent(a, b) {
  if (!overlaps(a, b)) return false;
  const x = normalizeTitle(a.title);
  const y = normalizeTitle(b.title);
  if (!x || !y) return false;
  if (x === y) return true;
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  return short.length >= 5 && long.includes(short);
}

/**
 * 여러 출처의 행사를 하나로 합칩니다. 앞에 있는 출처가 기준이 되고(사진·설명이 좋은 순서),
 * 같은 행사로 보이면 빈 칸만 뒤 출처 값으로 채웁니다. 한 출처 안의 겹침(같은 글 두 번)도 합칩니다.
 */
export function mergeEvents(...lists) {
  const out = [];
  let merged = 0;
  for (const list of lists) {
    for (const e of list) {
      const hit = out.find((o) => sameEvent(o, e));
      if (!hit) {
        out.push({ ...e });
        continue;
      }
      merged++;
      for (const [k, v] of Object.entries(e)) {
        // 사진은 출처 표시가 달라서 다른 출처 사진을 섞지 않음
        if (k === 'imageUrl' || k === 'imageLicense') continue;
        if (v !== undefined && v !== '' && (hit[k] === undefined || hit[k] === '')) hit[k] = v;
      }
      if (e.source !== hit.source && !(hit.alsoFrom ?? []).includes(e.source)) {
        hit.alsoFrom = [...(hit.alsoFrom ?? []), e.source];
      }
    }
  }
  out.sort((a, b) => a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title, 'ko'));
  return { events: out, merged };
}
