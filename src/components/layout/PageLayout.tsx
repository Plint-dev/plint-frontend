import { useState } from 'react';
import { Outlet } from 'react-router';

import Header from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import { useLogout } from '@/features/auth/hooks';
import { MOCK_LAYOUT } from '@/mocks/layout';
import { JOB_LABEL } from '@/types/code';

// 로그인 후 화면 공통 틀. 라우터에서 하위 화면을 Outlet으로 받음
const PageLayout = () => {
  const { userName, jobs, isOwner, notificationCount, teams, projects } =
    MOCK_LAYOUT;
  const logout = useLogout();
  const [currentTeamId, setCurrentTeamId] = useState(teams[0].id);
  const teamProjects = projects.filter(
    (project) => project.teamId === currentTeamId,
  );
  const [currentProjectId, setCurrentProjectId] = useState<number | undefined>(
    teamProjects[0]?.id,
  );

  // 팀을 바꾸면 그 팀의 첫 프로젝트로 (프로젝트가 없으면 비움)
  const handleTeamSelect = (teamId: number) => {
    setCurrentTeamId(teamId);
    setCurrentProjectId(
      projects.find((project) => project.teamId === teamId)?.id,
    );
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar
        userName={userName}
        jobs={jobs}
        isOwner={isOwner}
        badges={{
          issue: { label: '3', tone: 'conflict' },
          task: { label: '갱신', tone: 'warning' },
        }}
      />
      <div className="flex min-w-0 flex-1 flex-col bg-surface">
        <Header
          teams={teams}
          currentTeamId={currentTeamId}
          projects={teamProjects}
          currentProjectId={currentProjectId}
          notificationCount={notificationCount}
          userName={userName}
          userJobLabel={jobs.map((job) => JOB_LABEL[job]).join(' · ')}
          onTeamSelect={handleTeamSelect}
          onProjectSelect={setCurrentProjectId}
          onLogout={() => logout.mutate()}
        />
        <main className="flex-1 px-8 py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default PageLayout;
