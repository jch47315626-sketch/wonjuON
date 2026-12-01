/**
 * 당근 모임 '원주시유익정보방' 게시글에서 원주 생활에 쓸모 있는 글을 골라옵니다.
 * 당근은 공개 API 가 없어서 모임 페이지 HTML 에 들어 있는 window.__remixContext
 * (Remix 서버 데이터)를 읽습니다. 로그인 없이 보이는 글만 다룹니다.
 *
 * 모임 게시판은 8개지만 성격이 다른 세 개(가입인사·오늘의 일상·자유 게시판)는 뺍니다.
 * 혼자만 볼 수 있는 글(groupOnly)과 내용이 빈 글도 뺍니다.
 * 원문은 당근 앱·웹에서만 볼 수 있어서, 앱에서는 제목·요약을 보여주고 누르면 원문을 엽니다.
 */

export const SOURCE = 'daangn';
export const GROUP_NAME = '원주시유익정보방';

const GROUP_PATH = '%EC%9B%90%EC%A3%BC%EC%8B%9C%EC%9C%A0%EC%9D%B5%EC%A0%95%EB%B3%B4%EB%B0%A9-nqzkkp68swc3';
export const GROUP_URL = `https://www.daangn.com/kr/group/${GROUP_PATH}/post/`;

/** 원주 생활에 도움이 되는 게시판만. 나머지는 모임 인사·잡담이라 뺍니다. */
export const BOARDS = ['생활정보', '할인정보', '공연정보', '맛집공유', '까페공유'];

/** 게시판 성격이 뚜렷한 곳의 기본 분류. 생활정보처럼 잡다한 곳은 낱말로 고릅니다. */
const CATEGORY_TOPIC = {
  할인정보: '지원·혜택',
  공연정보: '행사·문화',
  맛집공유: '생활·안전',
  까페공유: '생활·안전',
};

/** 낱말별 분류. 앞에 있는 분류가 먼저 걸립니다. */
const TOPICS = [
  { topic: '모집·채용', words: ['채용', '구인', '구직', '알바', '임용', '공개모집'] },
  {
    // 주민 일정에 바로 영향을 주는 소식은 행사보다 먼저 봅니다
    topic: '생활·안전',
    words: ['교통통제', '통제', '단수', '정전', '한파', '폭설', '재난', '화재', '사고', '휴관', '운행'],
  },
  {
    topic: '행사·문화',
    words: [
      '축제', '공연', '음악회', '콘서트', '전시', '행사', '개최', '체험', '특강', '강좌', '마라톤',
      '대회', '페스티벌', '박람회', '오케스트라', '공연장', '문화센터',
    ],
  },
  {
    topic: '지원·혜택',
    words: [
      '지원', '바우처', '할인', '무료', '감면', '환급', '쿠폰', '상품권', '혜택', '장학', '수당',
      '보조금', '지급', '신청', '접수', '세일', '특가', '이벤트',
    ],
  },
  {
    topic: '생활·안전',
    words: [
      '교통', '미세먼지', '버스', '주차', '쓰레기', '재활용', '검진', '예방접종', '안전', '공사',
      '병원', '폐업',
    ],
  },
  { topic: '모집·채용', words: ['모집', '참가자', '참여자', '수강생'] },
];

const TITLE_MAX = 48;
const SUMMARY_MAX = 150;

/** HTML 조각·마크다운에서 사람이 읽는 글자만 남깁니다. */
export function plain(value) {
  if (!value) return '';
  return String(value)
    // [보이는 글](주소) → 보이는 글, 주소만 있으면 지움
    .replace(/\[([^\]]*)\]\(([^)]*)\)/g, (_, label, href) =>
      /^https?:|^www\./.test(label.trim()) || label.trim() === href.trim() ? '' : label,
    )
    .replace(/https?:\/\/\S+/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .normalize('NFKC')
    .replace(/[\u200b-\u200d\ufeff]/g, '');
}

/** 여러 줄 글 → 줄마다 다듬은 배열 */
function lines(content) {
  return plain(content)
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').replace(/^[>#*\-\s]+/, '').trim())
    .filter(Boolean);
}

/** 첫 줄에서 한 줄 제목을 만듭니다. 너무 길면 문장 끝이나 낱말 경계에서 자릅니다. */
export function makeTitle(content) {
  const first = lines(content)[0] ?? '';
  if (!first) return '';
  const sentence = first.match(/^.{8,60}?[.!?。]/);
  const cut = sentence ? sentence[0] : first;
  const flat = cut.replace(/\s+/g, ' ').trim();
  if (flat.length <= TITLE_MAX) return flat;
  const clipped = flat.slice(0, TITLE_MAX);
  const space = clipped.lastIndexOf(' ');
  return `${(space > 20 ? clipped.slice(0, space) : clipped).trimEnd()}…`;
}

/** 본문 앞부분을 한두 문장으로. 제목으로 쓴 첫 줄은 뺍니다. */
export function makeSummary(content) {
  const rows = lines(content);
  const all = rows.join(' ').replace(/\s+/g, ' ').trim();
  const rest = rows.slice(1).join(' ').replace(/\s+/g, ' ').trim();
  const body = rest.length >= 20 ? rest : all; // 짧은 글은 제목만으로는 뜻이 안 통해 전체를 씁니다
  if (body.length <= SUMMARY_MAX) return body;
  const cut = body.slice(0, SUMMARY_MAX);
  const end = Math.max(cut.lastIndexOf('다. '), cut.lastIndexOf('다.'), cut.lastIndexOf('요. '));
  return end > 40 ? cut.slice(0, end + 2).trim() : `${cut.trimEnd()}…`;
}

/** 게시판 이름과 글 내용으로 분류 하나를 고릅니다. */
export function classify(categoryName, text) {
  for (const { topic, words } of TOPICS) {
    if (words.some((w) => text.includes(w))) return topic;
  }
  return CATEGORY_TOPIC[categoryName] ?? '생활·안전';
}

/** "/kr/group-post/zqhc9yceyws4/" → "zqhc9yceyws4" */
export function slugOf(id) {
  return String(id ?? '').match(/group-post\/([A-Za-z0-9]+)/)?.[1] ?? '';
}

/** 서울 시간 기준 YYYY-MM-DD */
function kstDate(iso) {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '';
  return new Date(t + 9 * 3600_000).toISOString().slice(0, 10);
}

/** 모임 페이지 HTML → Remix 서버 데이터(JSON) */
export function extractContext(html) {
  const marker = 'window.__remixContext';
  const at = html.indexOf(marker);
  if (at < 0) throw new Error('모임 페이지에서 __remixContext 를 찾지 못했습니다 (차단 화면일 수 있음)');
  let i = html.indexOf('{', at);
  if (i < 0) throw new Error('__remixContext 안에서 데이터를 찾지 못했습니다');
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let k = i; k < html.length; k++) {
    const c = html[k];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) return JSON.parse(html.slice(i, k + 1));
    }
  }
  throw new Error('__remixContext 데이터가 중간에 끊겼습니다');
}

/** Remix 데이터 → 모임 정보. 화면 구조가 바뀌어도 찾을 수 있게 몇 곳을 살핍니다. */
export function findGroup(ctx) {
  const loaderData = ctx?.state?.loaderData ?? {};
  const direct = loaderData['routes/kr.group.$community_group_id.post']?.communityGroup;
  if (direct) return direct;
  for (const value of Object.values(loaderData)) {
    const group = value?.communityGroup ?? value?.group;
    if (group?.boardCategories) return group;
  }
  throw new Error('모임 게시판 데이터를 찾지 못했습니다');
}

/** 게시판 목록 → 글 배열 (같은 글이 여러 번 나와도 한 번만) */
export function collectPosts(group) {
  const seen = new Set();
  const out = [];
  for (const category of group?.boardCategories ?? []) {
    if (!BOARDS.includes(category?.categoryName)) continue;
    for (const post of category?.postList ?? []) {
      const slug = slugOf(post?.id);
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      out.push({ ...post, boardName: category.categoryName, slug });
    }
  }
  return out;
}

/** 당근 글 하나 → 앱의 Notice, 쓸모없는 글이면 null */
export function toNotice(post) {
  const content = post?.summaryContent?.content ?? '';
  if (post?.groupOnly) return null; // 모임원만 보는 글
  if (!plain(content).trim()) return null; // 사진만 있거나 내용이 빈 글
  const title = makeTitle(content) || '당근 모임 글';
  const text = `${title} ${plain(content)}`;
  const summary = makeSummary(content);
  return {
    id: `daangn-${post.slug}`,
    title,
    topic: classify(post.boardName, text),
    board: `당근·${post.boardName}`,
    date: kstDate(post.createdAt),
    // 제목과 같은 글은 두 번 쓰지 않음
    summary: summary && summary !== title ? summary : undefined,
    url: `https://www.daangn.com${post.id}`,
    imageUrl: post.summaryContent?.firstMediaUrl || undefined,
    source: SOURCE,
    sourceId: post.slug,
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 모임 페이지 읽기. 당근이 가끔 빈 화면이나 차단 화면을 줘서 몇 번 다시 시도합니다. */
async function get(tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    if (i) await sleep(2000 * i);
    try {
      const res = await fetch(GROUP_URL, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml',
          'Accept-Language': 'ko-KR,ko;q=0.9',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      last = e;
    }
  }
  throw new Error(`${GROUP_URL} 읽기 실패: ${last?.message}`);
}

/**
 * 최근 days 일 동안 모임에 올라온 쓸모 있는 글을 돌려줍니다.
 * @returns {Promise<import('../src/types').Notice[]>}
 */
export async function fetchDaangnNotices({ days = 30, log = console.log } = {}) {
  const group = findGroup(extractContext(await get()));
  const posts = collectPosts(group);
  const since = kstDate(new Date(Date.now() - days * 86400_000).toISOString());

  const out = [];
  let skipped = 0;
  for (const post of posts) {
    const notice = toNotice(post);
    if (!notice || !notice.date) {
      skipped++;
      continue;
    }
    if (notice.date < since) {
      skipped++;
      continue;
    }
    out.push(notice);
  }
  // 최근 글이 먼저. 같은 날이면 원래 목록 순서(최신순)를 지킵니다.
  out.sort((a, b) => b.date.localeCompare(a.date));
  log(`${GROUP_NAME} 게시글 ${posts.length}건 중 최근 ${days}일 알찬 글 ${out.length}건 (건너뜀 ${skipped}건)`);
  return out;
}
