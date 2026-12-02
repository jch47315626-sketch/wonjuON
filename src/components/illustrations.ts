/**
 * 원주ON 분류 그림 (직접 그린 SVG, 저작권 걱정 없음).
 * 흰 바탕에 원주 초록 한 가지 색만 써요. 진한 선(G)과 같은 초록을 옅게 깐 면(S)뿐이에요.
 * 모든 그림 뒤에는 치악산 능선을 옅게 깔아 원주 느낌을 줘요.
 * viewBox 는 200×150 (4:3). 바탕과 땅은 바깥까지 이어 그려서, 카드 비율이 달라도 잘리지 않고 가운데 맞춰 보여요.
 */

export type IllustrationKind =
  | '맛집'
  | '카페'
  | '행사'
  | '생활·안전'
  | '지원·혜택'
  | '행사·문화'
  | '모집·채용'
  | '뉴스'
  | '할인'
  | '일자리'
  | '알바'
  | '병원·약국'
  | '업체';

/** 그림 뒤 치악산 능선 + 바닥선 */
const HILLS = `
<path d="M-400 118 H0 L38 86 L58 100 L92 62 L120 92 L140 78 L200 116 H600 V600 H-400 Z" fill="S" opacity="0.55"/>
<line x1="-400" y1="124" x2="600" y2="124" stroke="G" stroke-width="2" opacity="0.25"/>`;

const BODY: Record<IllustrationKind, string> = {
  // 김 나는 국그릇과 젓가락
  맛집: `
<path d="M66 80 H134 C134 102 118 114 100 114 C82 114 66 102 66 80 Z" fill="B" stroke="G" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M70 92 H130" stroke="G" stroke-width="2" opacity="0.4"/>
<rect x="88" y="114" width="24" height="7" rx="3" fill="S" stroke="G" stroke-width="3"/>
<path d="M86 70 C80 62 92 58 86 48 M100 70 C94 60 106 56 100 44 M114 70 C108 62 120 58 114 48" stroke="G" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M128 52 L156 86 M136 48 L162 82" stroke="G" stroke-width="3.5" stroke-linecap="round"/>`,

  // 커피잔과 김
  카페: `
<path d="M72 74 H124 V100 C124 110 116 116 108 116 H88 C80 116 72 110 72 100 Z" fill="B" stroke="G" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M124 82 H130 C138 82 138 98 130 98 H124" fill="none" stroke="G" stroke-width="3.5"/>
<ellipse cx="98" cy="121" rx="36" ry="4" fill="S" stroke="G" stroke-width="3"/>
<path d="M88 66 C82 58 94 54 88 44 M104 66 C98 58 110 54 104 44" stroke="G" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M84 92 C90 88 96 96 102 92 C108 88 112 94 112 94" stroke="G" stroke-width="2" fill="none" opacity="0.4"/>`,

  // 줄 깃발과 축제 천막
  행사: `
<path d="M20 34 Q100 62 180 34" stroke="G" stroke-width="2.5" fill="none"/>
<path d="M40 42 L46 56 L52 45 Z M70 50 L76 64 L82 52 Z M100 52 L106 66 L112 53 Z M130 50 L136 63 L142 49 Z M158 42 L164 55 L170 40 Z" fill="S" stroke="G" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M64 124 V92 L100 72 L136 92 V124" fill="B" stroke="G" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M64 92 Q73 100 82 92 Q91 100 100 92 Q109 100 118 92 Q127 100 136 92" fill="S" stroke="G" stroke-width="3" stroke-linejoin="round"/>
<path d="M90 124 V108 H110 V124" fill="S" stroke="G" stroke-width="3"/>
<path d="M100 72 V62 L110 66 L100 70" fill="S" stroke="G" stroke-width="2.5" stroke-linejoin="round"/>`,

  // 집과 방패
  '생활·안전': `
<path d="M58 124 V88 L92 62 L126 88 V124 Z" fill="B" stroke="G" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M50 94 L92 60 L134 94" fill="none" stroke="G" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="82" y="100" width="20" height="24" rx="2" fill="S" stroke="G" stroke-width="3"/>
<path d="M132 70 L152 62 L172 70 V88 C172 102 162 110 152 114 C142 110 132 102 132 88 Z" fill="S" stroke="G" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M143 87 L150 94 L162 80" fill="none" stroke="G" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`,

  // 선물 상자와 동전
  '지원·혜택': `
<rect x="62" y="84" width="60" height="40" rx="3" fill="B" stroke="G" stroke-width="3.5"/>
<rect x="56" y="72" width="72" height="14" rx="3" fill="S" stroke="G" stroke-width="3.5"/>
<path d="M92 72 V124" stroke="G" stroke-width="3.5"/>
<path d="M92 72 C80 54 64 62 74 70 C78 73 86 72 92 72 C98 72 106 73 110 70 C120 62 104 54 92 72 Z" fill="S" stroke="G" stroke-width="3" stroke-linejoin="round"/>
<circle cx="146" cy="104" r="16" fill="S" stroke="G" stroke-width="3.5"/>
<circle cx="146" cy="104" r="9" fill="none" stroke="G" stroke-width="2" opacity="0.5"/>
<circle cx="156" cy="70" r="11" fill="B" stroke="G" stroke-width="3"/>
<path d="M156 65 V75" stroke="G" stroke-width="2.5" stroke-linecap="round"/>`,

  // 무대와 음표
  '행사·문화': `
<path d="M48 44 H152 V56 Q140 64 128 56 Q116 64 100 56 Q84 64 72 56 Q60 64 48 56 Z" fill="S" stroke="G" stroke-width="3" stroke-linejoin="round"/>
<path d="M54 56 V112 M146 56 V112" stroke="G" stroke-width="3.5"/>
<rect x="40" y="112" width="120" height="12" rx="2" fill="B" stroke="G" stroke-width="3.5"/>
<path d="M88 100 V74 L114 68 V94" fill="none" stroke="G" stroke-width="3.5" stroke-linejoin="round"/>
<ellipse cx="82" cy="100" rx="7" ry="5.5" fill="S" stroke="G" stroke-width="3"/>
<ellipse cx="108" cy="94" rx="7" ry="5.5" fill="S" stroke="G" stroke-width="3"/>`,

  // 사원증(명찰)
  '모집·채용': `
<path d="M100 30 V50" stroke="G" stroke-width="3" stroke-linecap="round"/>
<rect x="70" y="50" width="60" height="74" rx="8" fill="B" stroke="G" stroke-width="3.5"/>
<rect x="90" y="44" width="20" height="10" rx="3" fill="S" stroke="G" stroke-width="3"/>
<circle cx="100" cy="76" r="10" fill="S" stroke="G" stroke-width="3"/>
<path d="M84 102 C86 92 114 92 116 102" fill="S" stroke="G" stroke-width="3"/>
<path d="M84 112 H116" stroke="G" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
<path d="M140 64 L146 70 L158 56" fill="none" stroke="G" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`,

  // 신문
  뉴스: `
<path d="M58 50 H136 V116 C136 120 132 124 128 124 H64 C58 124 54 120 54 114 V60" fill="B" stroke="G" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M136 70 H148 V116 C148 120 144 124 140 124 H128" fill="S" stroke="G" stroke-width="3.5" stroke-linejoin="round"/>
<rect x="68" y="62" width="28" height="22" rx="2" fill="S" stroke="G" stroke-width="2.5"/>
<path d="M104 64 H124 M104 74 H124 M104 84 H120 M68 96 H124 M68 106 H118" stroke="G" stroke-width="3" stroke-linecap="round"/>`,

  // 장바구니와 가격표
  할인: `
<path d="M48 58 H62 L72 104 H128 L138 70 H66" fill="none" stroke="G" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M68 70 H138 L130 98 H74 Z" fill="S" opacity="0.8"/>
<circle cx="78" cy="116" r="6" fill="B" stroke="G" stroke-width="3.5"/>
<circle cx="122" cy="116" r="6" fill="B" stroke="G" stroke-width="3.5"/>
<path d="M136 34 H164 V62 L146 80 L118 52 Z" fill="B" stroke="G" stroke-width="3.5" stroke-linejoin="round"/>
<circle cx="154" cy="44" r="4" fill="S" stroke="G" stroke-width="2.5"/>
<path d="M134 64 L148 50" stroke="G" stroke-width="3" stroke-linecap="round"/>`,

  // 서류가방과 건물
  일자리: `
<path d="M124 124 V50 H164 V124" fill="S" stroke="G" stroke-width="3" stroke-linejoin="round"/>
<path d="M134 62 H142 M146 62 H154 M134 76 H142 M146 76 H154 M134 90 H142 M146 90 H154" stroke="G" stroke-width="3" stroke-linecap="round" opacity="0.6"/>
<rect x="44" y="76" width="76" height="48" rx="6" fill="B" stroke="G" stroke-width="3.5"/>
<path d="M68 76 V68 C68 64 70 62 74 62 H90 C94 62 96 64 96 68 V76" fill="none" stroke="G" stroke-width="3.5"/>
<path d="M44 96 H120" stroke="G" stroke-width="3"/>
<rect x="76" y="90" width="12" height="12" rx="2" fill="S" stroke="G" stroke-width="3"/>`,

  // 가게 앞 차양과 앞치마
  알바: `
<path d="M50 124 V76 H150 V124" fill="B" stroke="G" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M44 58 H156 L150 76 Q143 84 136 76 Q129 84 122 76 Q115 84 108 76 Q101 84 94 76 Q87 84 80 76 Q73 84 66 76 Q59 84 50 76 Z" fill="S" stroke="G" stroke-width="3" stroke-linejoin="round"/>
<rect x="62" y="92" width="34" height="22" rx="2" fill="S" stroke="G" stroke-width="3"/>
<path d="M114 124 V92 H138 V124" fill="none" stroke="G" stroke-width="3"/>
<circle cx="132" cy="108" r="2" fill="G"/>
`,

  // 십자 방패와 알약
  '병원·약국': `
<rect x="58" y="56" width="56" height="56" rx="14" fill="B" stroke="G" stroke-width="3.5"/>
<path d="M86 70 V98 M72 84 H100" stroke="G" stroke-width="6" stroke-linecap="round"/>
<g transform="rotate(-35 140 96)">
<rect x="122" y="86" width="40" height="20" rx="10" fill="B" stroke="G" stroke-width="3.5"/>
<path d="M142 86 V106" stroke="G" stroke-width="3"/>
<path d="M142 86 H152 C158 86 162 91 162 96 C162 101 158 106 152 106 H142 Z" fill="S"/>
</g>
<circle cx="146" cy="58" r="6" fill="S" stroke="G" stroke-width="2.5"/>`,

  // 작은 가게
  업체: `
<path d="M60 124 V78 H140 V124" fill="B" stroke="G" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M54 62 H146 L140 78 Q130 86 120 78 Q110 86 100 78 Q90 86 80 78 Q70 86 60 78 Z" fill="S" stroke="G" stroke-width="3" stroke-linejoin="round"/>
<path d="M88 124 V98 H112 V124" fill="S" stroke="G" stroke-width="3"/>
<rect x="76" y="44" width="48" height="14" rx="3" fill="B" stroke="G" stroke-width="3"/>
<path d="M86 51 H114" stroke="G" stroke-width="2.5" stroke-linecap="round" opacity="0.5"/>`,
};

export type IllustrationColors = {
  /** 바탕 */
  bg: string;
  /** 진한 선 (원주 초록) */
  line: string;
  /** 옅은 면 (같은 초록을 연하게) */
  soft: string;
};

/** 작은 네모 칸에서 쓰는 가운데 부분 (그림을 크게 보이게) */
const ZOOMED_VIEW = '36 24 128 108';

/** 그림 한 장을 SVG 문자열로 만들어요. zoom 이면 가운데를 크게 잘라 보여줘요 (작은 썸네일용). */
export function illustrationXml(kind: IllustrationKind, c: IllustrationColors, zoom = false) {
  const body = (BODY[kind] ?? BODY.업체).trim();
  const paint = (s: string) =>
    s.replace(/"G"/g, `"${c.line}"`).replace(/"S"/g, `"${c.soft}"`).replace(/"B"/g, `"${c.bg}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${zoom ? ZOOMED_VIEW : '0 0 200 150'}"><rect x="-400" y="-400" width="1000" height="1000" fill="${c.bg}"/>${paint(HILLS)}${paint(body)}</svg>`;
}

export const ILLUSTRATION_KINDS = Object.keys(BODY) as IllustrationKind[];
