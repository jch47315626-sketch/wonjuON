/** 사진 한 장 (관광공사 사진은 공공누리 유형을 함께 둠) */
export type Photo = {
  url: string;
  /** 공공누리 유형 (Type1, Type3) */
  license?: string;
  caption?: string;
  /** 출처가 가게 정보 출처와 다를 때 (예: "사장님 제공") */
  source?: string;
};

/** 맛집 한 곳. TourAPI 음식점 정보, 나중에는 운영자가 직접 고른 곳도 같은 형태로 저장. */
export type Restaurant = {
  id: string;
  name: string;
  /** TourAPI 분류(FD01~05)를 따름 */
  category: '한식' | '외국식' | '간이음식' | '주점' | '카페·찻집' | '기타';
  /** 읍·면·동 (주소에서 뽑음, 못 찾으면 "원주시") */
  dong: string;
  address: string;
  /** 대표 메뉴 */
  mainMenu?: string;
  /** 그 밖의 메뉴 */
  menus?: string;
  /** 예: "11:00~19:30 (마지막 주문 19:00)" */
  hours?: string;
  /** 예: "매주 월요일", "연중무휴" */
  closedDays?: string;
  parking?: string;
  phone?: string;
  /** 운영자가 쓴 한 줄 추천 이유 (직접 고른 곳만) */
  localTip?: string;
  badges: ('착한가격' | '모범음식점' | '주민추천')[];
  imageUrl?: string;
  /** 공공누리 유형 (Type1: 출처표시, Type3: 출처표시+변경금지) */
  imageLicense?: string;
  /** 가게·음식 사진 여러 장 (첫 장은 imageUrl 과 같음). 2장 이상일 때만 있음 */
  photos?: Photo[];
  /** 메뉴판·메뉴 사진 */
  menuPhotos?: Photo[];
  /** 가게 소개 글 */
  overview?: string;
  homepage?: string;
  /** 좌석 수 */
  seats?: string;
  /** 포장 */
  takeout?: string;
  /** 예약 안내 */
  reservation?: string;
  /** 어린이 놀이방 */
  kids?: string;
  smoking?: string;
  /** 카드 결제 */
  cards?: string;
  lat?: number;
  lng?: number;
  /** 정보 출처 표시용 */
  source: string;
  sourceId?: string;
};

/** 축제·공연·전시·행사 하나. TourAPI·원주시청 문화행사 달력·원주문화재단에서 모아 합침. */
export type EventItem = {
  id: string;
  title: string;
  category: '축제' | '공연' | '전시' | '행사';
  /** YYYY-MM-DD */
  startDate: string;
  /** YYYY-MM-DD */
  endDate: string;
  place: string;
  address?: string;
  /** 예: "무료", "유료" */
  fee?: string;
  playtime?: string;
  host?: string;
  tel?: string;
  overview?: string;
  imageUrl?: string;
  /** 공공누리 유형 (Type1: 출처표시, Type3: 출처표시+변경금지) */
  imageLicense?: string;
  lat?: number;
  lng?: number;
  source: string;
  sourceId?: string;
  /** 관람 대상·등급 (예: "8세 이상") */
  target?: string;
  /** 원문 주소 (시청·문화재단 행사) */
  url?: string;
  /** 같은 행사를 함께 알려 준 다른 출처 */
  alsoFrom?: string[];
};

/** 원주시청 홈페이지 게시판·당근 모임에서 고른 주민 관심 소식. 자세한 내용은 url 의 원문을 봄. */
export type Notice = {
  /** "게시판번호-글번호", 당근 글은 "daangn-글주소" */
  id: string;
  title: string;
  topic: '생활·안전' | '지원·혜택' | '행사·문화' | '모집·채용';
  /** 새소식, 보도자료, 공고, 채용·시험 / 당근·생활정보 */
  board: string;
  /** 올린 날 YYYY-MM-DD */
  date: string;
  /** 담당 부서 */
  dept?: string;
  tel?: string;
  /** 본문 앞부분 한두 문장 */
  summary?: string;
  /** 글에 붙은 사진 (당근 글에서 옴) */
  imageUrl?: string;
  /** 원문 주소 */
  url: string;
  source: string;
  sourceId?: string;
};

/** RSS(구글 뉴스·원주투데이·강원도민일보)로 모은 원주 뉴스 한 건. 누르면 언론사 원문을 엶. */
export type News = {
  /** 원문 주소 해시 */
  id: string;
  title: string;
  /** 지역 신문 RSS 가 주는 짧은 요약 (있을 때만) */
  summary?: string;
  /** 원문 주소 (구글 뉴스 글은 구글을 거쳐 언론사로 감) */
  url: string;
  /** 언론사 이름 */
  press: string;
  /** 서울 시간 기준 YYYY-MM-DD */
  date: string;
  /** ISO 시각 */
  publishedAt: string;
  /** 어느 RSS 에서 왔는지 */
  via?: string;
};

/** 홈 맨 위 '오늘의 원주 뉴스': 그날 가장 알아야 할 뉴스 하나 */
export type TopNews = News & {
  /** 같은 일을 다룬 기사 수 */
  related: number;
  /** 같은 일을 다룬 언론사 수 */
  presses: number;
  /** 고른 이유. 예: "언론사 9곳이 다룸 · 생활·안전 관련" */
  reason: string;
};

/** 원주 아파트 매매 실거래 한 건 (국토교통부 실거래가 공개). */
export type AptTrade = {
  id: string;
  /** 아파트 이름 */
  apt: string;
  /** 법정동 (예: 무실동) */
  dong: string;
  /** 전용면적 ㎡ */
  area: number;
  floor: number;
  /** 거래 금액, 만원 단위 */
  price: number;
  /** 계약일 YYYY-MM-DD */
  date: string;
  buildYear?: number;
  /** 정보 출처 표시용. 예: "국토교통부 실거래가" */
  source?: string;
};

/** 업종 (검색 화면의 업종 필터) */
export const BUSINESS_CATEGORIES = [
  '음식점',
  '카페',
  '청소·세탁',
  '수리·설비',
  '이사·용달',
  '미용·뷰티',
  '교육·학원',
  '병원·약국',
  '생활서비스',
  '기타',
] as const;
export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];

/**
 * 원주 업체 한 곳. 업체가 직접 등록한 서비스 키워드(예: "세탁기 청소")로 찾음.
 * Firestore businesses 컬렉션. 맛집(restaurants)도 검색할 때 이 형태로 바꿔 함께 보여줌.
 */
export type Business = {
  id: string;
  name: string;
  category: BusinessCategory;
  /** 업체가 등록한 서비스·상품 키워드. 예: ["세탁기 청소", "드럼 세탁기", "에어컨 청소"] */
  keywords: string[];
  /** 한두 줄 소개 */
  intro?: string;
  /** 읍·면·동 (모르면 "원주시") */
  dong: string;
  address: string;
  phone?: string;
  hours?: string;
  imageUrl?: string;
  lat?: number;
  lng?: number;
  /** 리뷰 수 (리뷰 기능이 생기면 채움) */
  reviewCount?: number;
  /** 앱에 등록된 날 YYYY-MM-DD ("새로 생긴 곳" 정렬) */
  registeredAt?: string;
  /** 정보 출처 표시용. 예: "업체 직접 등록", "한국관광공사 TourAPI" */
  source: string;
  /** 화면 확인용 예시 업체 (개발 중에만 보임) */
  sample?: boolean;
};

/** 원주 일자리 공고 하나. 나라일터·노인일자리에서 모으고, 시청 채용 소식도 같은 모양으로 바꿔 보여 줌. */
export type Job = {
  /** "gojobs-…", "senuri-…", 시청 글은 "notice-…" */
  id: string;
  title: string;
  /** 회사·기관 이름 */
  company: string;
  kind: JobKind;
  /** 읍·면·동 (못 찾으면 없음) */
  dong?: string;
  /** 근무지 주소나 지역 */
  place?: string;
  /** 예: "월급 250만원 ~ 300만원" */
  salary?: string;
  /** 경력 조건 (신입, 경력, 관계없음) */
  career?: string;
  education?: string;
  /** 공고 올린 날 YYYY-MM-DD */
  regDate?: string;
  /** 마감일 YYYY-MM-DD. 없으면 deadlineText(예: "채용 시까지") */
  deadline?: string;
  deadlineText?: string;
  /** 원문 고용형태 (예: "정규직,무기계약직") */
  employType?: string;
  /** 공고 원문 주소 */
  url: string;
  source: string;
};

export type JobKind = '정규직' | '계약직' | '알바' | '공공·노인';

/** 동네 가게 사장님이 직접 올린 알바 공고 (Firestore alba_posts). 올리면 바로 보이고, 신고가 쌓이면 내려감. */
export type AlbaPost = {
  id: string;
  /** 예: "주말 카페 홀서빙" */
  title: string;
  /** 가게 이름 */
  store: string;
  /** 읍·면·동 */
  dong: string;
  payType: AlbaPayType;
  /** 원 */
  pay: number;
  /** 예: "토, 일" 또는 "월~금" */
  days: string;
  /** 예: "10:00~16:00" */
  hours: string;
  /** 모집 마감 YYYY-MM-DD */
  deadline: string;
  /** 연락할 전화번호 */
  phone: string;
  /** 하는 일·우대 사항 */
  intro: string;
  /** 올린 시각 ISO (화면용으로 바꿔 둠) */
  createdAt?: string;
  /** 개발 중 화면 확인용 예시 */
  sample?: boolean;
};

export const ALBA_PAY_TYPES = ['시급', '일급', '월급', '건당'] as const;
export type AlbaPayType = (typeof ALBA_PAY_TYPES)[number];
