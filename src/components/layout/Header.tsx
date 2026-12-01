import { useNavigate } from 'react-router';

import NotificationMenu from '@/components/layout/NotificationMenu';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Avatar from '@/components/ui/Avatar';
import Dropdown from '@/components/ui/Dropdown';
import DropdownDivider from '@/components/ui/DropdownDivider';
import DropdownItem from '@/components/ui/DropdownItem';
import ThemeControl from '@/components/layout/ThemeControl';

import type { AppNotification } from '@/components/layout/NotificationMenu';

interface HeaderOption {
  id: number;
  name: string;
}

interface HeaderProps {
  teams: HeaderOption[];
  currentTeamId: number;
  projects: HeaderOption[];
  currentProjectId?: number;
  // 02n 다른 팀을 골라 그 팀의 프로젝트를 고르는 중 (아직 이동 전). 목록은 받는 중이면 undefined
  pendingTeamId?: number | null;
  pendingProjects?: HeaderOption[];
  isPendingProjectsError?: boolean;
  // 02o 이동 확인 중인 프로젝트 (확인 창 뒤 상단 바에 미리 보임)
  pickedProjectId?: number | null;
  isProjectMenuOpen: boolean;
  onProjectMenuOpenChange: (isOpen: boolean) => void;
  notifications: AppNotification[];
  notificationUnread: number;
  notificationNow: string;
  isNotificationMenuOpen: boolean;
  onNotificationMenuOpenChange: (isOpen: boolean) => void;
  userName: string;
  userJobLabel: string;
  onTeamSelect: (teamId: number) => void;
  onProjectSelect: (projectId: number) => void;
  // 프로젝트 목록 아래 '프로젝트 추가' (보고 있는 팀 · 고르는 중인 팀에서 기획서를 올릴 수 있는 관리자 + 기획만)
  onProjectAdd?: () => void;
  onNotificationOpen: (id: number) => void;
  onNotificationReadAll: () => void;
  onLogout?: () => void;
}

const FOCUS_CLASS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

// 팀 · 프로젝트가 많아져도 목록은 화면 높이의 40%까지만, 넘치면 안에서만 스크롤 (목록 끝에서 뒤 화면으로 스크롤이 넘어가지 않게)
const OPTION_LIST_CLASS =
  'flex max-h-[40vh] flex-col overflow-y-auto overscroll-contain';

const SWITCHER_CLASS = `inline-flex cursor-pointer items-center gap-2 rounded-md text-[13px] leading-normal font-medium text-fg ${FOCUS_CLASS}`;

const Header = ({
  teams,
  currentTeamId,
  projects,
  currentProjectId,
  pendingTeamId = null,
  pendingProjects,
  isPendingProjectsError = false,
  pickedProjectId = null,
  isProjectMenuOpen,
  onProjectMenuOpenChange,
  notifications,
  notificationUnread,
  notificationNow,
  isNotificationMenuOpen,
  onNotificationMenuOpenChange,
  userName,
  userJobLabel,
  onTeamSelect,
  onProjectSelect,
  onProjectAdd,
  onNotificationOpen,
  onNotificationReadAll,
  onLogout,
}: HeaderProps) => {
  const navigate = useNavigate();
  const currentTeam = teams.find((team) => team.id === currentTeamId);
  const pendingTeam = teams.find((team) => team.id === pendingTeamId);
  // 다른 팀을 고르는 중이면 그 팀 이름 · 그 팀의 프로젝트로 보여 줌
  const shownTeam = pendingTeam ?? currentTeam;
  const projectOptions = pendingTeam ? (pendingProjects ?? []) : projects;
  const shownProject = projectOptions.find(
    (project) =>
      project.id ===
      (pickedProjectId ?? (pendingTeam ? null : currentProjectId)),
  );
  // 프로젝트 없는 팀(02p)이면 프로젝트 칸 없이
  const hasProjectSlot = pendingTeam
    ? pendingProjects === undefined || pendingProjects.length > 0
    : Boolean(shownProject);

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b border-frame-line bg-surface px-8">
      <Dropdown
        locksPageScroll
        triggerLabel={`팀 바꾸기, 현재 ${currentTeam?.name}`}
        triggerClassName={SWITCHER_CLASS}
        trigger={
          <>
            {shownTeam?.name}
            <ArrowDownIcon />
          </>
        }
      >
        <div className={OPTION_LIST_CLASS}>
          {teams.map((team) => (
            <DropdownItem
              key={team.id}
              isSelected={team.id === currentTeamId}
              onClick={() => onTeamSelect(team.id)}
            >
              {team.name}
            </DropdownItem>
          ))}
        </div>
      </Dropdown>
      {hasProjectSlot && (
        <>
          <span aria-hidden="true" className="text-[13px] text-fg-sub">
            /
          </span>
          <Dropdown
            locksPageScroll
            triggerLabel={
              shownProject
                ? `프로젝트 바꾸기, 현재 ${shownProject.name}`
                : `${shownTeam?.name}의 프로젝트 고르기`
            }
            triggerClassName={SWITCHER_CLASS}
            trigger={
              <>
                {shownProject ? (
                  shownProject.name
                ) : (
                  <span className="text-fg-sub">프로젝트 고르기</span>
                )}
                <ArrowDownIcon />
              </>
            }
            isOpen={isProjectMenuOpen}
            onOpenChange={onProjectMenuOpenChange}
          >
            {pendingTeam && (
              <p className="px-2.5 py-1 text-[11px] leading-normal font-medium text-fg-sub">
                {pendingTeam.name}의 프로젝트
              </p>
            )}
            {pendingTeam && pendingProjects === undefined ? (
              <p
                role="status"
                className="px-2.5 py-2 text-[13px] leading-normal text-fg-sub"
              >
                {isPendingProjectsError
                  ? '프로젝트를 불러오지 못했어요.'
                  : '불러오는 중…'}
              </p>
            ) : (
              <>
                {/* 프로젝트만 최대 높이 안에서 스크롤 */}
                <div className={OPTION_LIST_CLASS}>
                  {projectOptions.map((project) => (
                    <DropdownItem
                      key={project.id}
                      isSelected={
                        !pendingTeam && project.id === currentProjectId
                      }
                      onClick={() => onProjectSelect(project.id)}
                    >
                      {project.name}
                    </DropdownItem>
                  ))}
                </div>
                {/* 프로젝트 추가는 목록 밖 맨 아래에 고정 (스크롤 없이 늘 보임). 다른 팀을 고르는 중이면 그 팀에 추가 */}
                {onProjectAdd && (
                  <>
                    <DropdownDivider />
                    <DropdownItem onClick={onProjectAdd}>
                      <span className="font-medium text-primary">
                        + 프로젝트 추가
                      </span>
                    </DropdownItem>
                  </>
                )}
              </>
            )}
          </Dropdown>
        </>
      )}
      <div className="mr-2 ml-auto">
        <NotificationMenu
          notifications={notifications}
          unread={notificationUnread}
          now={notificationNow}
          onOpen={onNotificationOpen}
          onReadAll={onNotificationReadAll}
          isOpen={isNotificationMenuOpen}
          onOpenChange={onNotificationMenuOpenChange}
          triggerClassName={`relative flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-secondary ${FOCUS_CLASS}`}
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
        <ThemeControl />
        <DropdownDivider />
        <DropdownItem onClick={() => navigate('/mypage')}>
          마이페이지
        </DropdownItem>
        <DropdownItem onClick={onLogout}>로그아웃</DropdownItem>
      </Dropdown>
    </header>
  );
};

export default Header;
