import { NoticeListScreen } from '@/components/notice-list-screen';

/** 일자리 탭: 원주시청 소식 중 모집·채용 */
export default function JobsScreen() {
  // TODO: 고용24(워크넷) 채용정보 API로 원주 지역 민간 일자리 더 모으기
  return (
    <NoticeListScreen
      title="일자리"
      subtitle="원주시 채용·모집 소식"
      topic="모집·채용"
      sectionTitle="원주시 채용·모집"
      empty="최근 원주시청에 올라온 채용·모집 소식이 없어요. 하루 두 번 새로 찾아봐요."
    />
  );
}
