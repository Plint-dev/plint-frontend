import AdminHome from '@/components/home/AdminHome';
import MemberHome from '@/components/home/MemberHome';
import { canSeeAdminHome } from '@/lib/permission';
import { MOCK_LAYOUT } from '@/mocks/layout';

// 02 홈. 관리자면 02a~02c, 아니면 02d
const HomePage = () => {
  // TODO: authStore 연결 후 로그인 사용자 값으로 교체
  const { userName, isAdmin, isOwner } = MOCK_LAYOUT;
  // 인사말은 성을 뺀 이름 (한서윤 → 서윤)
  const firstName = userName.slice(1);

  return canSeeAdminHome({ isAdmin }) ? (
    <AdminHome firstName={firstName} isOwner={isOwner} />
  ) : (
    <MemberHome firstName={firstName} />
  );
};

export default HomePage;
