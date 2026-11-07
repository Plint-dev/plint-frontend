import AdminHome from '@/components/home/AdminHome';
import MemberHome from '@/components/home/MemberHome';
import { getGreetingName, useMember } from '@/features/auth/member';
import { canSeeAdminHome } from '@/lib/permission';

// 02 홈. 관리자면 02a~02c, 아니면 02d
const HomePage = () => {
  const { me, team } = useMember();
  const { isAdmin, isOwner } = team;
  const firstName = getGreetingName(me.name);

  return canSeeAdminHome({ isAdmin }) ? (
    <AdminHome firstName={firstName} isOwner={isOwner} />
  ) : (
    <MemberHome firstName={firstName} />
  );
};

export default HomePage;
