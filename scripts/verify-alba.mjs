/**
 * '확인 중'(pending) 알바 공고의 사업자등록증 정보를 국세청 진위확인 API로 확인합니다.
 *  - 번호·대표자·개업일이 맞고 계속사업자(영업 중)면 → 공고를 open 으로 올림
 *  - 아니면 → rejected (이유를 rejectReason 에 남김)
 *  - 확인이 끝난 사업자 정보(alba_biz)는 바로 지움 (개인정보를 남기지 않으려고)
 * GitHub Actions 가 낮 시간에 한 시간마다 실행합니다 (.github/workflows/verify-alba.yml).
 *
 * 키: 공공데이터포털 일반 인증키(DATA_GO_KR_KEY 또는 TOURAPI_KEY)
 *     + '국세청_사업자등록정보 진위확인 및 상태조회 서비스' 활용신청
 *
 *   npm run verify:alba
 */
import { cert, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const API = 'https://api.odcloud.kr/api/nts-businessman/v1/validate';

export function verdict(row) {
  if (!row) return { ok: false, reason: '국세청 응답 없음' };
  if (row.valid !== '01') return { ok: false, reason: '사업자등록증 정보가 맞지 않음' };
  const st = row.status ?? {};
  if (st.b_stt_cd && st.b_stt_cd !== '01')
    return { ok: false, reason: `영업 중이 아님 (${st.b_stt || st.b_stt_cd})` };
  return { ok: true };
}

async function validate(key, list) {
  // 인증키가 이미 인코딩된 키(% 포함)면 그대로, 아니면 인코딩
  const sk = key.includes('%') ? key : encodeURIComponent(key);
  const res = await fetch(`${API}?serviceKey=${sk}&returnType=JSON`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      businesses: list.map((b) => ({ b_no: b.bizNo, start_dt: b.startDate, p_nm: b.owner })),
    }),
    signal: AbortSignal.timeout(60_000),
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`국세청 API 오류 ${res.status} ${text.slice(0, 200)}`);
  }
  if (!res.ok || data.status_code !== 'OK') {
    throw new Error(
      `국세청 API 오류 ${res.status} ${data.status_code ?? ''} ${data.msg ?? JSON.stringify(data).slice(0, 200)}`,
    );
  }
  return data.data ?? [];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const key = process.env.DATA_GO_KR_KEY || process.env.TOURAPI_KEY;
    if (!key) throw new Error('DATA_GO_KR_KEY(또는 TOURAPI_KEY) 가 없습니다.');
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT 가 없습니다.');
    initializeApp({ credential: cert(JSON.parse(raw)) });
    const db = getFirestore();

    const pending = await db.collection('alba_posts').where('status', '==', 'pending').get();
    console.log(`확인할 공고 ${pending.size}건`);
    const items = [];
    for (const post of pending.docs) {
      const biz = await db.collection('alba_biz').doc(post.id).get();
      items.push({ post, biz: biz.exists ? biz.data() : null });
    }
    const withBiz = items.filter((i) => i.biz);
    // 한 번에 100건까지
    for (let i = 0; i < withBiz.length; i += 100) {
      const chunk = withBiz.slice(i, i + 100);
      const rows = await validate(
        key,
        chunk.map((c) => c.biz),
      );
      for (const c of chunk) {
        const row = rows.find((r) => r.b_no === c.biz.bizNo);
        const v = verdict(row);
        await c.post.ref.update(
          v.ok
            ? { status: 'open', verifiedAt: FieldValue.serverTimestamp() }
            : { status: 'rejected', rejectReason: v.reason },
        );
        await db.collection('alba_biz').doc(c.post.id).delete();
        console.log(
          `- ${c.post.data().store} · ${c.post.data().title}: ${v.ok ? '통과' : `거절 (${v.reason})`}`,
        );
      }
    }
    for (const i of items.filter((x) => !x.biz)) {
      await i.post.ref.update({ status: 'rejected', rejectReason: '사업자 정보 없음' });
      console.log(`- ${i.post.id}: 거절 (사업자 정보 없음)`);
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
