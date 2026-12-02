import { addDoc, collection, getDocs, query, serverTimestamp, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { getDb } from '@/lib/firebase';
import type { MedicalPlace } from '@/data/medical';

/** 병원이 직접 신청하는 진료 항목. 약 이름은 쓰지 않아요 (전문의약품 광고 금지). */
export const CLINIC_PROGRAMS = ['비만·체중 관리'] as const;
export type ClinicProgram = (typeof CLINIC_PROGRAMS)[number];

/** 운영자가 확인한(status 'open') 병원 진료 항목 하나 */
export type ClinicProgramEntry = {
  id: string;
  name: string;
  tel: string;
  program: ClinicProgram;
};

const digits = (s?: string) => (s ?? '').replace(/\D/g, '');
const normName = (s: string) => s.replace(/\s|\(.*?\)/g, '');

/**
 * Firestore clinic_programs 에서 확인을 마친(open) 것만 읽어요.
 * 병원이 신청하면 pending 으로 들어가고, 운영자가 Firebase 콘솔에서 status 를 open 으로 바꾸면 보여요.
 */
export function useClinicPrograms() {
  const [items, setItems] = useState<ClinicProgramEntry[]>([]);
  useEffect(() => {
    const db = getDb();
    if (!db) return;
    let cancelled = false;
    getDocs(query(collection(db, 'clinic_programs'), where('status', '==', 'open')))
      .then((snap) => {
        if (!cancelled)
          setItems(snap.docs.map((d) => ({ ...(d.data() as ClinicProgramEntry), id: d.id })));
      })
      .catch((e) => console.warn('병원 진료 항목을 읽지 못했어요.', e));
    return () => {
      cancelled = true;
    };
  }, []);
  return items;
}

/** 이 진료 항목을 등록한 병원 id 들 (전화번호, 없으면 이름으로 맞춰 봄) */
export function clinicIdsWith(
  program: ClinicProgram,
  entries: ClinicProgramEntry[],
  clinics: MedicalPlace[],
): Set<string> {
  const mine = entries.filter((e) => e.program === program);
  const tels = new Set(mine.map((e) => digits(e.tel)).filter(Boolean));
  const names = new Set(mine.map((e) => normName(e.name)));
  return new Set(
    clinics
      .filter((c) => (c.tel && tels.has(digits(c.tel))) || names.has(normName(c.name)))
      .map((c) => c.id),
  );
}

export type ClinicProgramRequest = {
  name: string;
  tel: string;
  program: ClinicProgram;
  /** 확인 전화를 받을 담당자 연락처 */
  contact: string;
};

/** 병원 등록 신청 (pending). 운영자가 병원에 전화로 확인한 뒤 open 으로 바꿔요. */
export async function submitClinicProgram(req: ClinicProgramRequest): Promise<void> {
  const db = getDb();
  if (!db) throw new Error('Firebase 설정이 없어요.');
  await addDoc(collection(db, 'clinic_programs'), {
    ...req,
    status: 'pending',
    createdAt: serverTimestamp(),
  });
}
