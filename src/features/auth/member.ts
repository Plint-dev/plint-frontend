import { createContext, useContext } from 'react';

import type { Me, MeTeam } from '@/features/auth/types';

// 로그인 후 화면에서 쓰는 나 · 지금 고른 팀의 멤버 정보 (RequireMember가 넣어 줌)
export interface CurrentMember {
  me: Me;
  // 승인된(ACTIVE) 팀만. 상단 바 팀 목록
  activeTeams: MeTeam[];
  team: MeTeam;
}

export const MemberContext = createContext<CurrentMember | null>(null);

// 승인된 팀 중 고른 팀. 고른 팀이 없거나 더는 멤버가 아니면 첫 팀
export const pickCurrentTeam = (activeTeams: MeTeam[], teamId: number | null) =>
  activeTeams.find((team) => team.teamId === teamId) ?? activeTeams[0];

export const useMember = () => {
  const member = useContext(MemberContext);
  if (!member) throw new Error('useMember는 RequireMember 안에서만 씁니다.');
  return member;
};

// 인사말에 쓰는 이름. 한글 이름(2~4자)이면 성을 뺌 (한서윤 → 서윤), 그 외는 그대로
export const getGreetingName = (name: string) =>
  /^[가-힣]{2,4}$/.test(name) ? name.slice(1) : name;
