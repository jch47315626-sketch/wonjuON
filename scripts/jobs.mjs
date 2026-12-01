/**
 * 원주 일자리 공고를 여러 곳에서 모읍니다. 한 곳이 실패해도 나머지는 계속 모아요.
 *
 * 1) 고용24(옛 워크넷) 채용정보 OpenAPI — 원주 민간 일자리 (정규직·계약직·알바)
 *    키: 고용24(work24.go.kr) 회원가입 → 오픈API 인증키 신청. 환경변수 WORK24_KEY
 * 2) 기획재정부 공공기관 채용정보(잡알리오) — 원주 혁신도시 공공기관 채용
 * 3) 한국노인인력개발원 노인일자리 구인정보 — 원주 노인일자리·사회활동
 *    2), 3) 키: 공공데이터포털(data.go.kr) 일반 인증키 하나(DATA_GO_KR_KEY 또는 TOURAPI_KEY),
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

/** 원주에 본사가 있는 공공기관 (혁신도시 등) */
export const WONJU_INSTITUTIONS = [
  '국민건강보험공단',
  '건강보험심사평가원',
  '한국관광공사',
  '한국광해광업공단',
  '대한적십자사',
  '도로교통공단',
  '한국지방행정연구원',
  '국립공원공단',
  '한국보훈복지의료공단',
  '대한석탄공사',
  '한국보건의료정보원',
  '한국에너지공단 강원',
  '원주지방환경청',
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

/* ───────────── 1) 고용24 채용정보 ───────────── */

const WORK24_API = 'https://www.work24.go.kr/cm/openApi/call/wk/callOpenApiSvcInfo210L01.do';
/** 고용24 지역 코드. 강원특별자치도 출범 뒤 51130, 그 전 42130 */
const WORK24_REGIONS = ['51130', '42130'];

/** 고용형태 코드 → 앱 분류 (10 정함 없음, 11 정함 없음·시간제, 20 정함 있음, 21 정함 있음·시간제, 4 파견) */
const EMP_TP = { 10: '정규직', 11: '알바', 20: '계약직', 21: '알바', 4: '계약직' };

export function parseWork24(xml) {
  const title = tag(xml, 'title');
  const company = tag(xml, 'company');
  const id = tag(xml, 'wantedAuthNo');
  if (!title || !id) return null;
  const region = tag(xml, 'region');
  const addr = `${tag(xml, 'basicAddr')} ${tag(xml, 'detailAddr')}`.trim();
  if (!/원주/.test(`${region} ${addr}`)) return null;
  const closeRaw = tag(xml, 'closeDt');
  const salTp = tag(xml, 'salTpNm');
  const sal = tag(xml, 'sal');
  const byCode = EMP_TP[Number(tag(xml, 'empTpCd'))];
  return {
    id: `work24-${id}`,
    title,
    company,
    kind: byCode === '알바' ? '알바' : kindOf(title, byCode ?? '정규직'),
    dong: findDong(addr || region),
    place: addr || region || undefined,
    salary: sal ? `${salTp ? salTp + ' ' : ''}${sal}`.trim() : undefined,
    career: tag(xml, 'career') || undefined,
    education: tag(xml, 'minEdubg') || undefined,
    regDate: toIsoDate(tag(xml, 'regDt')),
    deadline: /채용시/.test(closeRaw) ? undefined : toIsoDate(closeRaw),
    deadlineText: /채용시/.test(closeRaw) ? '채용 시까지' : undefined,
    url: tag(xml, 'wantedMobileInfoUrl') || tag(xml, 'wantedInfoUrl') || 'https://www.work24.go.kr',
    source: '고용24',
  };
}

async function fetchWork24Region(key, region) {
  const out = [];
  for (let page = 1; page <= 10; page++) {
    const url =
      `${WORK24_API}?authKey=${encodeURIComponent(key)}&callTp=L&returnType=XML` +
      `&startPage=${page}&display=100&region=${region}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    const xml = await res.text();
    if (!res.ok || /<error>|<messageCd>/.test(xml)) {
      throw new Error(
        `고용24 오류 ${res.status} ${tag(xml, 'message') || tag(xml, 'error') || xml.slice(0, 200)}`,
      );
    }
    const items = xml.match(/<wanted>[\s\S]*?<\/wanted>/g) ?? [];
    for (const it of items) {
      const j = parseWork24(it);
      if (j) out.push(j);
    }
    const total = Number(tag(xml, 'total')) || 0;
    if (items.length === 0 || page * 100 >= total) break;
  }
  return out;
}

export async function fetchWork24Jobs(key = process.env.WORK24_KEY) {
  if (!key) throw new Error('WORK24_KEY 가 없어 고용24 는 건너뜁니다.');
  for (const region of WORK24_REGIONS) {
    const jobs = await fetchWork24Region(key, region);
    if (jobs.length) return jobs;
  }
  return [];
}

/* ───────────── 2) 공공기관 채용정보 (잡알리오) ───────────── */

const ALIO_API = 'https://apis.data.go.kr/1051000/recruitment/list';

export function parseAlio(r) {
  const inst = r.instNm ?? '';
  const title = r.recrutPbancTtl ?? '';
  const regions = r.workRgnNmLst ?? '';
  const wonju =
    /원주/.test(`${title} ${regions}`) ||
    (/강원/.test(regions) && WONJU_INSTITUTIONS.some((n) => inst.includes(n)));
  if (!wonju || !title) return null;
  const hire = r.hireTypeNmLst ?? '';
  return {
    id: `alio-${r.recrutPblntSn}`,
    title,
    company: inst,
    kind: /정규|무기계약/.test(hire) ? '정규직' : kindOf(`${hire} ${title}`, '계약직'),
    dong: findDong(`${title} ${regions}`),
    place: regions || undefined,
    career: r.recrutSeNm || undefined,
    regDate: toIsoDate(r.pbancBgngYmd),
    deadline: toIsoDate(r.pbancEndYmd),
    url: r.srcUrl || `https://job.alio.go.kr/recruitview.do?idx=${r.recrutPblntSn}`,
    source: '공공기관 채용정보(잡알리오)',
    employType: hire || undefined,
  };
}

export async function fetchAlioJobs(key) {
  const out = [];
  for (let page = 1; page <= 10; page++) {
    const url =
      `${ALIO_API}?serviceKey=${key}&resultType=json&ongoingYn=Y` + `&numOfRows=100&pageNo=${page}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`잡알리오 오류 ${res.status} ${text.slice(0, 200)}`);
    }
    if (!res.ok || (data.resultCode && Number(data.resultCode) !== 200)) {
      throw new Error(`잡알리오 오류 ${res.status} ${data.resultCode} ${data.resultMsg ?? ''}`);
    }
    const rows = data.result ?? [];
    for (const r of rows) {
      const j = parseAlio(r);
      if (j) out.push(j);
    }
    if (rows.length === 0 || page * 100 >= (Number(data.totalCount) || 0)) break;
  }
  return out;
}

/* ───────────── 3) 노인일자리 구인정보 ───────────── */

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
  // 지역으로 거를 수 없어 전국 공고를 넘기며 원주만 골라요 (최대 8,000건)
  for (let page = 1; page <= 80; page++) {
    const url = `${SENURI_API}?serviceKey=${key}&pageNo=${page}&numOfRows=100`;
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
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
    if (items.length === 0 || page * 100 >= total) break;
  }
  return out;
}

/* ───────────── 모으기 ───────────── */

/**
 * 모든 출처에서 원주 공고를 모아, 마감 안 된 것만 최근 등록 순으로.
 * 반환: { items, sources: [{ name, count, error? }] }
 */
export async function fetchWonjuJobs(now = new Date()) {
  const dataKey = process.env.DATA_GO_KR_KEY || process.env.TOURAPI_KEY;
  const jobs = [
    ['고용24', () => fetchWork24Jobs()],
    ['공공기관(잡알리오)', () => (dataKey ? fetchAlioJobs(dataKey) : noKey())],
    ['노인일자리', () => (dataKey ? fetchSenuriJobs(dataKey) : noKey())],
  ];
  const sources = [];
  const all = [];
  for (const [name, run] of jobs) {
    try {
      const got = await run();
      sources.push({ name, count: got.length });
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
