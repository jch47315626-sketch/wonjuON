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
  /채용|일자리|근로자|공공근로|기간제|공무직|임기제|임용시험|구인|인력\s*모집|요원\s*모집/;

/** 제목 비교용: [말머리]·괄호·띄어쓰기·흔한 말 빼기 */
const simplify = (t: string) =>
  t.replace(/\[[^\]]*\]|\([^)]*\)|재공고|공개|채용|모집|공고|접수|\s/g, '');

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
  const known = state.items.map((j) => simplify(j.title)).filter((k) => k.length >= 6);
  const fromCity = notices
    .filter((n) => n.topic === '모집·채용' && JOB_WORDS.test(n.title))
    .filter((n) => {
      const t = simplify(n.title);
      return t.length < 6 || !known.some((k) => similar(k, t) >= 0.8);
    })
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

/** 공고 출처 꼬리표: 공공기관(나라일터) / 노인일자리 / 원주시청 */
export function jobSourceLabel(job: Job): string {
  if (job.id.startsWith('senuri-')) return '노인일자리';
  if (job.id.startsWith('notice-')) return '원주시청';
  if (job.id.startsWith('gojobs-')) return '공공기관';
  return job.kind;
}
