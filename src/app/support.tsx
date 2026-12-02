import { NoticeListScreen } from '@/components/notice-list-screen';

/** 지원사업 탭: 원주시청 소식 중 지원·혜택 (지원금, 바우처, 감면 등) */
export default function SupportScreen() {
  // TODO: 정부24 보조금24·기업마당 지원사업 API로 원주 주민 대상 사업 더 모으기
  return (
    <NoticeListScreen
      title="지원사업"
      subtitle="원주시 지원금·바우처·감면 소식"
      topic="지원·혜택"
      sectionTitle="원주시 지원사업"
      empty="최근 원주시청에 올라온 지원사업 소식이 없어요. 하루 두 번 새로 찾아봐요."
    />
  );
}
