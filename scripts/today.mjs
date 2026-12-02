/**
 * 홈 '오늘의 원주'에 쓰는 날씨·미세먼지·응급실 빈 침대를 모읍니다. 한 가지가 실패해도 나머지는 저장해요.
 * 키: 공공데이터포털 인증키 하나 (각 서비스 '활용신청' 필요)
 *  - 기상청_단기예보 ((구)_동네예보) 조회서비스
 *  - 한국환경공단_에어코리아_대기오염정보
 *  - 국립중앙의료원_전국 응급의료기관 정보 조회 서비스
 */
import { fetchJson, fetchText, GANGWON_NAMES, kstNow, xmlItems } from './public-data.mjs';

/* ───────── 날씨 (기상청) ───────── */

const KMA = 'https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0';
/** 원주시청 근처 격자 (기상청 격자 좌표) */
const NX = 76;
const NY = 122;

const SKY = { 1: '맑음', 3: '구름많음', 4: '흐림' };
const PTY = {
  0: '',
  1: '비',
  2: '비 또는 눈',
  3: '눈',
  4: '소나기',
  5: '빗방울',
  6: '빗방울·눈날림',
  7: '눈날림',
};

async function kmaItems(key, op, baseDate, baseTime) {
  const url = `${KMA}/${op}?serviceKey=${key}&pageNo=1&numOfRows=1000&dataType=JSON&base_date=${baseDate}&base_time=${baseTime}&nx=${NX}&ny=${NY}`;
  const json = await fetchJson(url);
  const code = json?.response?.header?.resultCode;
  if (code !== '00')
    throw new Error(`기상청 ${op}: ${json?.response?.header?.resultMsg ?? '응답 없음'}`);
  return json.response.body.items.item ?? [];
}

export async function fetchWeather(key) {
  // 초단기실황: 매시 정각 자료가 40분쯤 나와요 → 45분 전 시각의 정각
  const ncstAt = kstNow(45);
  const ncst = await kmaItems(
    key,
    'getUltraSrtNcst',
    ncstAt.date,
    `${String(ncstAt.hour).padStart(2, '0')}00`,
  );
  const now = Object.fromEntries(ncst.map((i) => [i.category, i.obsrValue]));

  // 단기예보 새벽 2시 발표분에 오늘 최저·최고 기온이 다 들어 있어요
  const today = kstNow();
  const fcst = await kmaItems(key, 'getVilageFcst', today.date, '0200');
  const todays = fcst.filter((i) => i.fcstDate === today.date);
  const pick = (cat) => todays.find((i) => i.category === cat)?.fcstValue;
  const hh = `${String(today.hour).padStart(2, '0')}00`;
  const at = (cat) =>
    todays.filter((i) => i.category === cat && i.fcstTime >= hh)[0]?.fcstValue ?? pick(cat);
  const pops = todays
    .filter((i) => i.category === 'POP' && i.fcstTime >= hh)
    .map((i) => Number(i.fcstValue));

  const rain = PTY[Number(now.PTY ?? 0)] || PTY[Number(at('PTY') ?? 0)] || '';
  return {
    temp: now.T1H != null ? Math.round(Number(now.T1H)) : null,
    min: pick('TMN') != null ? Math.round(Number(pick('TMN'))) : null,
    max: pick('TMX') != null ? Math.round(Number(pick('TMX'))) : null,
    sky: rain || SKY[Number(at('SKY'))] || '',
    /** 오늘 남은 시간 중 가장 높은 강수확률 % */
    pop: pops.length ? Math.max(...pops) : null,
    source: '기상청 단기예보',
  };
}

/* ───────── 미세먼지 (에어코리아) ───────── */

const AIR = 'https://apis.data.go.kr/B552584/ArpltnInforInqireSvc';
/**
 * 원주 시내 측정소 이름. 에어코리아는 시·군 없이 측정소 이름만 줘서 이름으로 골라요.
 * 첫 실행 로그에 강원 측정소 이름이 모두 찍히니, 틀린 게 있으면 고쳐 주세요.
 */
const WONJU_STATIONS =
  /^(중앙동\(강원\)|중앙동\(원주\)|반곡동|명륜동|단구동|문막읍|지정면|태장동|관설동|소초면|원주)/;

const pm10Grade = (v) => (v <= 30 ? '좋음' : v <= 80 ? '보통' : v <= 150 ? '나쁨' : '매우나쁨');
const pm25Grade = (v) => (v <= 15 ? '좋음' : v <= 35 ? '보통' : v <= 75 ? '나쁨' : '매우나쁨');
const ORDER = ['좋음', '보통', '나쁨', '매우나쁨'];

export async function fetchAir(key) {
  const url = `${AIR}/getCtprvnRltmMesureDnsty?serviceKey=${key}&returnType=json&numOfRows=300&pageNo=1&sidoName=${encodeURIComponent('강원')}&ver=1.0`;
  const json = await fetchJson(url);
  const items = json?.response?.body?.items ?? [];
  console.log(`air: 강원 측정소 ${items.length}곳 — ${items.map((i) => i.stationName).join(', ')}`);
  const mine = items.filter((i) => WONJU_STATIONS.test(i.stationName));
  const nums = (k) => mine.map((i) => Number(i[k])).filter((v) => Number.isFinite(v) && v >= 0);
  const avg = (a) => (a.length ? Math.round(a.reduce((s, v) => s + v, 0) / a.length) : null);
  const pm10 = avg(nums('pm10Value'));
  const pm25 = avg(nums('pm25Value'));

  let forecast = null;
  try {
    forecast = await fetchForecast(key);
  } catch (e) {
    console.warn(`air: 예보 실패 — ${e.message}`);
  }

  const grades = [pm10 != null && pm10Grade(pm10), pm25 != null && pm25Grade(pm25)].filter(Boolean);
  return {
    pm10,
    pm25,
    /** 둘 중 나쁜 쪽 */
    grade: grades.length
      ? grades.sort((a, b) => ORDER.indexOf(b) - ORDER.indexOf(a))[0]
      : (forecast ?? null),
    /** 오늘 강원영서 미세먼지 예보 등급 */
    forecast,
    stations: mine.map((i) => i.stationName),
    time: mine[0]?.dataTime ?? null,
    source: '한국환경공단 에어코리아',
  };
}

async function fetchForecast(key) {
  const today = kstNow().iso;
  const url = `${AIR}/getMinuDustFrcstDspth?serviceKey=${key}&returnType=json&numOfRows=100&pageNo=1&searchDate=${today}&InformCode=PM10`;
  const json = await fetchJson(url);
  const items = json?.response?.body?.items ?? [];
  const forToday = items.filter((i) => i.informData === today);
  for (const it of forToday) {
    const m = String(it.informGrade ?? '').match(/(?:강원영서|영서)\s*:\s*([^,]+)/);
    if (m) return m[1].trim();
  }
  return null;
}

/* ───────── 응급실 빈 침대 (국립중앙의료원) ───────── */

const ER = 'https://apis.data.go.kr/B552657/ErmctInfoInqireService';

export async function fetchErBeds(key) {
  for (const stage1 of GANGWON_NAMES) {
    const url = `${ER}/getEmrrmRltmUsefulSckbdInfoInqire?serviceKey=${key}&STAGE1=${encodeURIComponent(stage1)}&STAGE2=${encodeURIComponent('원주시')}&pageNo=1&numOfRows=50`;
    const items = xmlItems(await fetchText(url));
    if (items.length === 0) continue;
    return items.map((i) => ({
      id: i.hpid,
      name: i.dutyName,
      /** 응급실 전화 */
      tel: i.dutyTel3 || undefined,
      /** 응급실 남은 침대 (음수면 대기 중) */
      beds: i.hvec != null && i.hvec !== '' ? Number(i.hvec) : null,
      /** 정보 시각 YYYYMMDDHHMMSS */
      at: i.hvidate || undefined,
    }));
  }
  return [];
}
