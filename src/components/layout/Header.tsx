import { useNavigate } from 'react-router';

import NotificationMenu from '@/components/layout/NotificationMenu';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Avatar from '@/components/ui/Avatar';
import Dropdown from '@/components/ui/Dropdown';
import DropdownDivider from '@/components/ui/DropdownDivider';
import DropdownItem from '@/components/ui/DropdownItem';

import type { AppNotification } from '@/mocks/notification';

interface HeaderOption {
  id: number;
  name: string;
}

interface HeaderProps {
  teams: HeaderOption[];
  currentTeamId: number;
  projects: HeaderOption[];
  currentProjectId?: number;
  notifications: AppNotification[];
  notificationNow: string;
  userName: string;
  userJobLabel: string;
  onTeamSelect: (teamId: number) => void;
  onProjectSelect: (projectId: number) => void;
  onNotificationRead: (id: number) => void;
  onNotificationReadAll: () => void;
  onLogout?: () => void;
}

const FOCUS_CLASS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

const SWITCHER_CLASS = `inline-flex cursor-pointer items-center gap-2 rounded-md text-[13px] leading-normal font-medium text-fg ${FOCUS_CLASS}`;

const Header = ({
  teams,
  currentTeamId,
  projects,
  currentProjectId,
  notifications,
  notificationNow,
  userName,
  userJobLabel,
  onTeamSelect,
  onProjectSelect,
  onNotificationRead,
  onNotificationReadAll,
  onLogout,
}: HeaderProps) => {
  const navigate = useNavigate();
  const currentTeam = teams.find((team) => team.id === currentTeamId);
  const currentProject = projects.find(
    (project) => project.id === currentProjectId,
  );

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface px-8">
      <Dropdown
        triggerLabel={`팀 바꾸기, 현재 ${currentTeam?.name}`}
        triggerClassName={SWITCHER_CLASS}
        trigger={
          <>
            {currentTeam?.name}
            <ArrowDownIcon />
          </>
        }
      >
        {teams.map((team) => (
          <DropdownItem
            key={team.id}
            isSelected={team.id === currentTeamId}
            onClick={() => onTeamSelect(team.id)}
          >
            {team.name}
          </DropdownItem>
        ))}
        <DropdownDivider />
        <DropdownItem onClick={() => navigate('/find-team')}>
          팀 찾기
        </DropdownItem>
      </Dropdown>
      {currentProject && (
        <>
          <span aria-hidden="true" className="text-[13px] text-fg-sub">
            /
          </span>
          <Dropdown
            triggerLabel={`프로젝트 바꾸기, 현재 ${currentProject.name}`}
            triggerClassName={SWITCHER_CLASS}
            trigger={
              <>
                {currentProject.name}
                <ArrowDownIcon />
              </>
            }
          >
            {projects.map((project) => (
              <DropdownItem
                key={project.id}
                isSelected={project.id === currentProjectId}
                onClick={() => onProjectSelect(project.id)}
              >
                {project.name}
              </DropdownItem>
            ))}
          </Dropdown>
        </>
      )}
      <div className="ml-auto">
        <NotificationMenu
          notifications={notifications}
          now={notificationNow}
          onRead={onNotificationRead}
          onReadAll={onNotificationReadAll}
          triggerClassName={`cursor-pointer rounded-md text-[13px] leading-normal text-fg-sub ${FOCUS_CLASS}`}
        />
      </div>
      <Dropdown
        align="right"
        triggerLabel={`${userName} 메뉴`}
        triggerClassName={`cursor-pointer rounded-full ${FOCUS_CLASS}`}
        trigger={<Avatar name={userName} />}
      >
        <div className="px-2.5 py-2 leading-normal">
          <p className="text-[13px] font-medium">{userName}</p>
          <p className="text-xs text-fg-sub">{userJobLabel}</p>
        </div>
        <DropdownDivider />
        <DropdownItem onClick={onLogout}>로그아웃</DropdownItem>
      </Dropdown>
    </header>
  );
};

export default Header;
