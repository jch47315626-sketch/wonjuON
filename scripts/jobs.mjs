/**
 * 원주 일자리 공고를 여러 곳에서 모읍니다. 한 곳이 실패해도 나머지는 계속 모아요.
 *
 * 1) 인사혁신처 나라일터 공공취업정보 — 원주 근무 공무원·공공기관 채용
 * 2) 한국노인인력개발원 노인일자리 구인정보 — 원주 노인일자리·사회활동
 *    1), 2) 키: 공공데이터포털(data.go.kr) 일반 인증키 하나(DATA_GO_KR_KEY 또는 TOURAPI_KEY),
 *    각 서비스 '활용신청'만 따로 하면 됩니다.
 *
 * 원주시청 채용 공고는 이미 시청 소식(notices) 으로 모으고 있어, 앱에서 함께 보여 줍니다.
 */

/** 원주 읍·면·동. 주소에서 동네 이름을 뽑을 때 씁니다. */
export const WONJU_DONGS = [
  '문막읍',
  '소초면',
  '호저면',
  '지정면',
  '부론면',
  '귀래면',
  '흥업면',
  '판부면',
  '신림면',
  '중앙동',
  '원인동',
  '개운동',
  '명륜1동',
  '명륜2동',
  '단구동',
  '일산동',
  '학성동',
  '단계동',
  '우산동',
  '태장1동',
  '태장2동',
  '봉산동',
  '행구동',
  '무실동',
  '반곡관설동',
  // 법정동 (주소에는 행정동 대신 이 이름이 많이 나와요)
  '명륜동',
  '태장동',
  '반곡동',
  '관설동',
  '가현동',
  '평원동',
];

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${name}>`));
  return m ? decode(m[1].trim()) : '';
};

function decode(s) {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

/** 주소·근무지 글에서 원주 동네 이름 하나 */
export function findDong(text = '') {
  const t = text.replace(/\s+/g, '');
  const known = WONJU_DONGS.find((d) => t.includes(d));
  if (known) return known.replace(/[12]동$/, '동');
  const m = text.match(/원주시\s*([가-힣]+(?:읍|면|동))/);
  return m ? m[1].replace(/\d동$/, '동') : undefined;
}

/** "20261215", "2026-12-15", "26-12-15" → "2026-12-15". 못 읽으면 undefined */
export function toIsoDate(raw = '') {
  const s = String(raw);
  let m = s.match(/(20\d{2})[-.\/]?(\d{2})[-.\/]?(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/\b(\d{2})-(\d{2})-(\d{2})\b/);
  if (m) return `20${m[1]}-${m[2]}-${m[3]}`;
  return undefined;
}

/** 제목·고용형태로 정규직 / 계약직 / 알바 나누기 */
export function kindOf(text = '', fallback = '정규직') {
  if (/알바|아르바이트|시간제|파트|단시간|일용|주\s*\d+\s*시간/.test(text)) return '알바';
  if (/노인일자리|어르신|시니어|공공근로|지역공동체|희망일자리/.test(text)) return '공공·노인';
  if (/계약|기간제|파견|임시|인턴|체험형|대체인력|촉탁/.test(text)) return '계약직';
  if (/정규|무기계약|상용/.test(text)) return '정규직';
  return fallback;
}

/**
 * 공공데이터포털은 가끔 연결이 끊기거나 늦게 답해요. 넉넉히 기다리고, 안 되면 3번까지 다시 해 봐요.
 * (서버가 답한 오류는 그대로 돌려줘서 위에서 이유를 알려요)
 */
async function fetchRetry(url, tries = 3, timeoutMs = 60_000) {
  for (let i = 1; ; i++) {
    try {
      return await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    } catch (e) {
      if (i >= tries) throw new Error(`${e.cause?.code ?? e.name} (${tries}번 시도)`);
      await new Promise((r) => setTimeout(r, 3000 * i));
    }
  }
}

/* ───────────── 1) 나라일터 공공취업정보 (인사혁신처) ───────────── */

const GOJOBS_API = 'https://apis.data.go.kr/1760000/PblJobService/getList';
/** 원주 지역 코드. 강원특별자치도 출범 뒤 51130, 그 전 42130 */
const WONJU_AREA = /^(51130|42130)/;
/** 지역 없이(00000) 올라온 공고는 기관 이름에 '원주'가 있을 때만 */
const WONJU_INST = /원주/;
/** 최근 며칠 안에 올라온 공고만 훑어요 */
const GOJOBS_DAYS = 30;
/**
 * 한 번에 읽을 건수. 뒤쪽 쪽은 건수와 상관없이 응답이 50초쯤 걸리고, 너무 많으면 서버가 504로 끊어요.
 * 큰 것부터 해 보고 안 되면 줄여요. (하루 공고 100건 남짓)
 */
const GOJOBS_ROWS = [500, 250, 100];

export function parseGojobs(xml) {
  const title = tag(xml, 'title');
  const inst = tag(xml, 'insttname');
  const area = tag(xml, 'areacode');
  const idx = tag(xml, 'idx');
  if (!title || !idx) return null;
  // 원주 근무지만 (사용자 요청 2026-12-02)
  if (!WONJU_AREA.test(area) && !(/^0+$/.test(area) && WONJU_INST.test(inst))) return null;
  return {
    id: `gojobs-${idx}`,
    title,
    company: inst,
    kind: '공공·노인',
    dong: findDong(`${inst} ${title}`),
    regDate: toIsoDate(tag(xml, 'regdate')),
    deadline: toIsoDate(tag(xml, 'enddate')),
    url: `https://www.gojobs.go.kr/apmView.do?empmnsn=${idx}`,
    source: '나라일터(인사혁신처)',
  };
}

async function fetchGojobsPage(key, page, rows, tries = 3) {
  const url = `${GOJOBS_API}?serviceKey=${key}&pageNo=${page}&numOfRows=${rows}`;
  let res;
  // 504(서버가 늦게 답함)는 잠깐 쉬었다 다시 하면 되는 때가 많아요
  for (let i = 1; ; i++) {
    res = await fetchRetry(url, 2, 120_000);
    if (res.status < 500 || i >= tries) break;
    await res.text();
    await new Promise((r) => setTimeout(r, 15_000 * i));
  }
  const xml = await res.text();
  const code = tag(xml, 'resultCode');
  if (!res.ok || (code && !['00', '0', '000', '0000'].includes(code))) {
    throw new Error(
      `나라일터 오류 ${res.status} ${code} ${tag(xml, 'resultMsg') || tag(xml, 'returnAuthMsg') || xml.slice(0, 120)}`,
    );
  }
  return {
    items: xml.match(/<item>[\s\S]*?<\/item>/g) ?? [],
    total: Number(tag(xml, 'totalCount')) || 0,
  };
}

/** 오래된 공고부터 나오는 목록이라, 맨 뒤 쪽부터 거꾸로 최근 GOJOBS_DAYS 일치를 훑어요 */
export async function fetchGojobsJobs(key, now = new Date()) {
  const since = new Date(now.getTime() - GOJOBS_DAYS * 86_400_000).toISOString().slice(0, 10);
  const { total } = await fetchGojobsPage(key, 1, 1);
  const out = [];
  for (const rows of GOJOBS_ROWS) {
    const last = Math.ceil(total / rows);
    let page = last;
    try {
      for (; page >= 1 && last - page <= Math.ceil((GOJOBS_DAYS * 200) / rows); page--) {
        // 맨 뒤 쪽이 안 되면 바로 더 적게 읽어 보고, 중간 쪽은 몇 번 더 기다려 봐요
        const tries = page === last && rows !== GOJOBS_ROWS.at(-1) ? 1 : 3;
        const { items } = await fetchGojobsPage(key, page, rows, tries);
        let older = 0;
        for (const it of items) {
          if ((toIsoDate(tag(it, 'regdate')) ?? '') < since) older++;
          const j = parseGojobs(it);
          if (j) out.push(j);
        }
        // 이 쪽의 공고가 전부 기준일보다 오래됐으면 그만
        if (items.length && older === items.length) break;
      }
      return out;
    } catch (e) {
      // 맨 뒤 쪽부터 안 되면 더 적게 읽어 다시. 중간에 멈췄으면 모은 것만이라도 저장
      if (page !== last) {
        console.warn(`나라일터 ${page}쪽에서 멈춤: ${e.message}`);
        // 다 못 읽었다는 표시. 저장할 때 지난번 공고로 빈 곳을 채워요
        out.partial = true;
        return out;
      }
      if (rows === GOJOBS_ROWS.at(-1)) throw e;
      console.warn(`나라일터 ${rows}건씩은 안 돼서 줄여요: ${e.message}`);
    }
  }
  return out;
}

/* ───────────── 2) 노인일자리 구인정보 ───────────── */

const SENURI_API = 'https://apis.data.go.kr/B552474/SenuriService/getJobList';

export function parseSenuri(xml) {
  const title = tag(xml, 'recrtTitle');
  const place = tag(xml, 'workPlaceNm') || tag(xml, 'workPlcNm') || tag(xml, 'oranNm');
  if (!title || !/원주/.test(`${title} ${place} ${tag(xml, 'oranNm')}`)) return null;
  return {
    id: `senuri-${tag(xml, 'jobId')}`,
    title,
    company: tag(xml, 'oranNm') || '노인일자리',
    kind: '공공·노인',
    dong: findDong(`${place} ${title}`),
    place: place || undefined,
    regDate: toIsoDate(tag(xml, 'frDd')),
    deadline: toIsoDate(tag(xml, 'toDd')),
    url: 'https://www.seniorro.or.kr',
    source: '노인일자리 여기(한국노인인력개발원)',
    employType: tag(xml, 'emplymShpNm') || undefined,
  };
}

export async function fetchSenuriJobs(key) {
  const out = [];
  // 지역으로 거를 수 없어 전국 공고를 넘기며 원주만 골라요 (500건씩, 최대 10,000건)
  for (let page = 1; page <= 20; page++) {
    const url = `${SENURI_API}?serviceKey=${key}&pageNo=${page}&numOfRows=500`;
    let res;
    try {
      res = await fetchRetry(url);
    } catch (e) {
      // 앞 페이지에서 모은 게 있으면 그것만이라도 저장해요
      if (out.length) {
        console.warn(`노인일자리 ${page}쪽에서 멈춤: ${e.message}`);
        break;
      }
      throw e;
    }
    const xml = await res.text();
    const code = tag(xml, 'resultCode');
    if (!res.ok || (code && !['00', '0', '000', '0000'].includes(code))) {
      throw new Error(
        `노인일자리 오류 ${res.status} ${code} ${tag(xml, 'resultMsg') || xml.slice(0, 200)}`,
      );
    }
    const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
    for (const it of items) {
      const j = parseSenuri(it);
      if (j) out.push(j);
    }
    const total = Number(tag(xml, 'totalCount')) || 0;
    if (items.length === 0 || page * 500 >= total) break;
  }
  return out;
}

/* ───────────── 모으기 ───────────── */

/** 출처 이름 → 공고 id 앞부분. 한 출처가 실패하면 지난번 그 출처 공고를 남길 때 써요 */
export const SOURCE_PREFIX = { 나라일터: 'gojobs-', 노인일자리: 'senuri-' };

/**
 * 실패했거나 중간에 멈춘 출처는 지난번 저장한 공고 중 그 출처 것(마감 안 된 것)을 다시 넣어요.
 * 서버가 잠깐 안 될 때마다 앱에서 공고가 우르르 사라졌다 돌아오는 걸 막아요.
 */
export function carryOverJobs(items, sources, prevItems = [], now = new Date()) {
  const bad = sources.filter((s) => s.error || s.partial).map((s) => SOURCE_PREFIX[s.name]);
  if (!bad.length || !prevItems.length) return { items, carried: 0 };
  const today = new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
  const have = new Set(items.map((j) => j.id));
  const extra = prevItems.filter(
    (j) =>
      bad.some((p) => p && j.id?.startsWith(p)) &&
      !have.has(j.id) &&
      (!j.deadline || j.deadline >= today),
  );
  const merged = [...items, ...extra].sort((a, b) =>
    (b.regDate ?? '').localeCompare(a.regDate ?? ''),
  );
  return { items: merged, carried: extra.length };
}

/**
 * 모든 출처에서 원주 공고를 모아, 마감 안 된 것만 최근 등록 순으로.
 * 반환: { items, sources: [{ name, count, error? }] }
 */
export async function fetchWonjuJobs(now = new Date()) {
  const dataKey = process.env.DATA_GO_KR_KEY || process.env.TOURAPI_KEY;
  const jobs = [
    // 이름은 SOURCE_PREFIX 와 맞춰 주세요
    ['나라일터', () => (dataKey ? fetchGojobsJobs(dataKey, now) : noKey())],
    ['노인일자리', () => (dataKey ? fetchSenuriJobs(dataKey) : noKey())],
  ];
  const sources = [];
  const all = [];
  for (const [name, run] of jobs) {
    try {
      const got = await run();
      sources.push({ name, count: got.length, ...(got.partial ? { partial: true } : {}) });
      all.push(...got);
    } catch (e) {
      sources.push({ name, count: 0, error: e.message });
    }
  }
  const today = new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
  const seen = new Set();
  const items = all
    .filter((j) => !j.deadline || j.deadline >= today)
    .filter((j) => (seen.has(j.id) ? false : (seen.add(j.id), true)))
    .map((j) => Object.fromEntries(Object.entries(j).filter(([, v]) => v !== undefined)))
    .sort((a, b) => (b.regDate ?? '').localeCompare(a.regDate ?? ''));
  return { items, sources };
}

function noKey() {
  throw new Error('DATA_GO_KR_KEY(또는 TOURAPI_KEY) 가 없어 건너뜁니다.');
}
