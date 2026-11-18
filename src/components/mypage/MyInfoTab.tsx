import { useState } from 'react';
import { useNavigate } from 'react-router';

import {
  InfoList,
  InfoRow,
  MySection,
  OutlineChip,
  RowButton,
} from '@/components/mypage/MySection';
import useToast from '@/components/ui/useToast';
import { cn } from '@/lib/cn';
import { MOCK_APPLY_PROFILES } from '@/mocks/mypage';
import { JOB_LABEL } from '@/types/code';

import type { MeTeam } from '@/features/auth/types';

interface MyInfoTabProps {
  name: string;
  email: string;
  teams: MeTeam[];
  currentTeamId: number;
}

const roleChip = (team: MeTeam) => {
  if (team.isOwner)
    return { label: '대표 관리자', className: 'bg-dark text-white' };
  if (team.isAdmin) return { label: '관리자', className: 'bg-dark text-white' };
  return { label: '멤버', className: 'bg-secondary text-fg-sub' };
};

// 20a 마이페이지 · 내 정보
const MyInfoTab = ({ name, email, teams, currentTeamId }: MyInfoTabProps) => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  // TODO: 이름 변경 API 연결 전까지 화면에서만 바뀜
  const [savedName, setSavedName] = useState(name);
  const [draftName, setDraftName] = useState<string | null>(null);
  const isEditing = draftName !== null;
  const trimmed = draftName?.trim() ?? '';

  const saveName = () => {
    if (!trimmed) return;
    setSavedName(trimmed);
    setDraftName(null);
    showToast({ message: '이름을 바꿨어요' });
  };

  return (
    <div className="flex flex-col gap-9">
      <MySection title="기본 정보">
        <InfoList>
          <InfoRow
            label="이름"
            action={
              isEditing ? (
                <div className="flex shrink-0 gap-2">
                  <RowButton onClick={() => setDraftName(null)}>취소</RowButton>
                  <RowButton onClick={saveName}>저장</RowButton>
                </div>
              ) : (
                <>
                  <p className="shrink-0 text-xs text-fg-sub">
                    팀원에게 해당 이름으로 보입니다.
                  </p>
                  <RowButton onClick={() => setDraftName(savedName)}>
                    변경
                  </RowButton>
                </>
              )
            }
          >
            {isEditing ? (
              <input
                aria-label="이름"
                value={draftName}
                maxLength={20}
                autoFocus
                onChange={(event) => setDraftName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') saveName();
                  if (event.key === 'Escape') setDraftName(null);
                }}
                className="h-9 w-full max-w-60 rounded-lg border border-input-border bg-surface px-3 text-sm focus:border-primary focus:outline-none"
              />
            ) : (
              <p className="truncate">{savedName}</p>
            )}
          </InfoRow>
          <InfoRow label="이메일">
            <p className="truncate">{email}</p>
          </InfoRow>
        </InfoList>
      </MySection>

      <MySection title="소속 팀">
        <InfoList>
          {teams.map((team) => {
            const role = roleChip(team);
            const isCurrent = team.teamId === currentTeamId;
            return (
              <div
                key={team.teamId}
                className="flex items-center gap-3 border-frame-line px-5 py-3.5 leading-normal [&:not(:first-child)]:border-t"
              >
                <span
                  className={cn(
                    'size-2 shrink-0 rounded-full',
                    isCurrent && 'bg-primary',
                  )}
                />
                <p
                  className={cn(
                    'min-w-0 flex-1 truncate text-[15px]',
                    isCurrent ? 'font-semibold' : 'font-medium',
                  )}
                >
                  {team.teamName}
                  {isCurrent && (
                    <span className="sr-only"> (지금 보는 팀)</span>
                  )}
                </p>
                <span
                  className={cn(
                    'shrink-0 rounded px-2 py-0.5 text-xs font-medium',
                    role.className,
                  )}
                >
                  {role.label}
                </span>
                {team.jobs.length > 0 && (
                  <>
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-px shrink-0 bg-frame-line"
                    />
                    <div className="flex shrink-0 gap-1.5">
                      {team.jobs.map((job) => (
                        <OutlineChip key={job}>{JOB_LABEL[job]}</OutlineChip>
                      ))}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </InfoList>
      </MySection>

      <MySection
        title={
          <>
            지원용 프로필
            <span className="text-sm text-fg-sub">
              {MOCK_APPLY_PROFILES.length}
            </span>
          </>
        }
        aside={
          <button
            type="button"
            onClick={() => navigate('/find-team/profile')}
            className="cursor-pointer text-[13px] leading-normal font-medium text-primary"
          >
            + 새 프로필
          </button>
        }
      >
        <ul className="flex flex-col gap-2">
          {MOCK_APPLY_PROFILES.map((profile) => (
            <li
              key={profile.id}
              className="flex items-center gap-4 rounded-lg bg-subtle px-5 py-4 leading-normal"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[15px] font-semibold">{profile.title}</p>
                  {profile.isDefault && (
                    <span className="rounded bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                      기본
                    </span>
                  )}
                  <span
                    className={cn(
                      'rounded px-2 py-0.5 text-xs font-medium',
                      profile.isPublic
                        ? 'bg-success-soft text-success'
                        : 'bg-secondary text-fg-sub',
                    )}
                  >
                    {profile.isPublic ? '공개' : '비공개'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {profile.skills.map((skill) => (
                    <OutlineChip key={skill} muted>
                      {skill}
                    </OutlineChip>
                  ))}
                  <span aria-hidden="true" className="h-3 w-px bg-frame-line" />
                  <p className="text-xs text-fg-sub">
                    {profile.github
                      ? `GitHub ${profile.github}`
                      : 'GitHub 연결 안 함'}
                  </p>
                </div>
              </div>
              <RowButton onClick={() => navigate('/find-team/profile')}>
                수정
              </RowButton>
            </li>
          ))}
        </ul>
      </MySection>
    </div>
  );
};

export default MyInfoTab;
