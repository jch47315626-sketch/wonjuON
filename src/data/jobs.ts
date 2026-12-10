import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { getDb } from '@/lib/firebase';
import type { Job, Notice } from '@/types';
import { todayIso } from '@/utils/date';

import bundled from './jobs.json';
import { useNotices } from './notices';

type State = { items: Job[]; fetchedAt: string };

/** 시청 '모집·채용' 소식 가운데 진짜 일자리 글만 (수강생·참가자 모집은 빼요) */
const JOB_WORDS =
  /채용|일자리|근로자|공공근로|기간제|공무직|임기제|임용시험|구인|인력\s*모집|요원\s*모집|강사\s*모집|해설사\s*모집/;

/** 일자리 탭(공공일자리)으로 가는 시청 글. 홈 '원주 소식'에서는 이 글을 빼서 두 번 나오지 않아요. */
export function isCityJob(n: Notice): boolean {
  return n.topic === '모집·채용' && JOB_WORDS.test(n.title);
}

/** 제목 비교용: 띄어쓰기·괄호 기호·흔한 말 빼기 ([분야]·(직종) 안의 글자는 남겨요) */
const simplify = (t: string) =>
  t.replace(/재공고|공개|채용|모집|공고|접수|[[\]()「」『』'‘’"“”·,\s]/g, '');

/** 두 글자씩 묶어 겹치는 비율 (0~1). 말 몇 개만 다른 같은 공고를 알아봐요 */
export function similar(a: string, b: string): number {
  const grams = (t: string) =>
    new Set(Array.from({ length: t.length - 1 }, (_, i) => t.slice(i, i + 2)));
  const ga = grams(a);
  const gb = grams(b);
  if (!ga.size || !gb.size) return 0;
  let same = 0;
  for (const g of ga) if (gb.has(g)) same++;
  return same / Math.min(ga.size, gb.size);
}

/** 제목 속 숫자들 (제10회·제11회, 2026년·2027년이 다르면 다른 공고) */
const numbers = (t: string): string[] => t.match(/\d+/g) ?? [];

/** 한쪽 제목의 [분야]·(직종)·숫자가 모두 다른 쪽에도 있는지 */
const covers = (a: string, b: string) =>
  numbers(a).every((x) => numbers(b).includes(x)) && tags(a).every((x) => simplify(b).includes(x));

/** [분야]·(직종) 안의 말. 서원주 '(환경정비인력)'과 남원주 '(환경정비인부)'처럼 여기만 다른 공고가 많아요 */
const tags = (t: string) =>
  (t.match(/\[[^\]]*\]|\([^)]*\)/g) ?? []).map((x) => simplify(x)).filter(Boolean);

/** 같은 공고인지: 제목이 거의 같고, 한쪽의 숫자·[분야]·(직종)이 다른 쪽에도 모두 들어 있어야 해요 */
export function sameJob(a: string, b: string): boolean {
  const sa = simplify(a);
  const sb = simplify(b);
  if (sa.length < 6 || sb.length < 6) return false;
  if (similar(sa, sb) < 0.8) return false;
  return covers(a, b) || covers(b, a);
}

/** 시청 소식 → 일자리 모양 */
export function noticeToJob(n: Notice): Job {
  return {
    id: `notice-${n.id}`,
    title: n.title,
    company: n.dept ? `원주시 ${n.dept}` : '원주시청',
    kind: '공공·노인',
    regDate: n.date,
    deadlineText: '공고문 확인',
    url: n.url,
    source: n.source,
  };
}

/**
 * 원주 일자리 공고. 매일 두 번 모은 Firestore 문서 summaries/jobs (나라일터·노인일자리)에
 * 원주시청 채용 소식을 더해, 최근 올라온 순으로.
 */
export function useJobs() {
  const [state, setState] = useState<State>({
    items: bundled.items as Job[],
    fetchedAt: bundled.fetchedAt,
  });
  const { notices, fetchedAt: noticesAt } = useNotices();

  useEffect(() => {
    const db = getDb();
    if (!db) return;
    let cancelled = false;
    getDoc(doc(db, 'summaries', 'jobs'))
      .then((snap) => {
        const data = snap.data() as State | undefined;
        if (!cancelled && data?.items?.length) setState(data);
      })
      .catch((e) => console.warn('Firestore 에서 일자리를 읽지 못했어요.', e));
    return () => {
      cancelled = true;
    };
  }, []);

  const today = todayIso();
  // 나라일터에도 같은 시청 공고가 올라오면 한 번만 보여요
  const fromCity = notices
    .filter(isCityJob)
    .filter((n) => !state.items.some((j) => sameJob(j.title, n.title)))
    // 재공고처럼 시청에 같은 공고가 다시 올라오면 최신 것 하나만 (notices 는 최신 순)
    .filter((n, i, list) => !list.slice(0, i).some((m) => sameJob(m.title, n.title)))
    .map(noticeToJob);
  const jobs = [...state.items.filter((j) => !j.deadline || j.deadline >= today), ...fromCity].sort(
    (a, b) => (b.regDate ?? '').localeCompare(a.regDate ?? ''),
  );
  const fetchedAt = state.fetchedAt > noticesAt ? state.fetchedAt : noticesAt;
  return { jobs, fetchedAt };
}

/** 마감까지 남은 날. 마감일이 없으면 null */
export function daysLeft(job: Job, today: string = todayIso()): number | null {
  if (!job.deadline) return null;
  const ms = Date.parse(`${job.deadline}T00:00:00`) - Date.parse(`${today}T00:00:00`);
  return Math.round(ms / 86_400_000);
}

/** 마감 임박: 오늘 포함 3일 안에 마감 */
export const SOON_DAYS = 3;

/** 공고 출처 꼬리표: 공공기관(나라일터) / 어르신 채용(노인일자리 여기) / 원주시청 */
export function jobSourceLabel(job: Job): string {
  // '노인일자리 여기'의 구인 정보는 어르신 전용 사업만이 아니라 어르신도 지원할 수 있는 채용이라 이렇게 불러요
  if (job.id.startsWith('senuri-')) return '어르신 채용';
  if (job.id.startsWith('notice-')) return '원주시청';
  if (job.id.startsWith('gojobs-')) return '공공기관';
  return job.kind;
}
