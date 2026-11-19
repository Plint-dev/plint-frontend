import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import HomeHeading from '@/components/home/HomeHeading';
import HomeSection from '@/components/home/HomeSection';
import OpinionStatusIcon from '@/components/home/OpinionStatusIcon';
import Button from '@/components/ui/Button';
import StatusDot from '@/components/ui/StatusDot';
import { formatMonthDay } from '@/lib/date';

import type { MyOpinionRequest } from '@/features/issue/types';
import type { ReactNode } from 'react';
import type { HomeResponse } from '@/features/team/types';
import type { HomeTask, HomeTaskStatus } from '@/mocks/home';

interface MemberHomeProps {
  firstName: string;
  // 프로젝트가 없으면 null
  home: HomeResponse | null;
  opinionRequests: MyOpinionRequest[];
  // 제목 바로 아래 안내 (보이는 프로젝트 없이 숨긴 프로젝트만 있을 때)
  notice?: ReactNode;
}

const TASK_STATUS: Record<
  HomeTaskStatus,
  { label: string; color: 'blue' | 'gray' }
> = {
  IN_PROGRESS: { label: '진행 중', color: 'blue' },
  TODO: { label: '할 일', color: 'gray' },
};

const getHeadline = (firstName: string, home: HomeResponse | null) => {
  const { kind, count } = home?.headline ?? { kind: 'NONE', count: 0 };
  if (kind === 'OPINION_REQUESTED')
    return `${firstName} 님, 답해야 할 의견 요청이 ${count}개 있어요`;
  if (kind === 'PLAN_CHANGED')
    return `${firstName} 님, 내 작업과 관련된 기획이 바뀌었어요`;
  return `${firstName} 님, 지금 확인할 일이 없어요`;
};

const HEAD_CELL = 'px-0 text-[13px] font-medium text-fg-sub';
const CELL = 'text-center text-[13px]';

// 02d 관리자가 아닌 멤버의 홈
const MemberHome = ({
  firstName,
  home,
  opinionRequests,
  notice,
}: MemberHomeProps) => {
  const navigate = useNavigate();
  // TODO: #52 태스크 API 연결 후 home.myTasks로 교체 (지금은 서버도 빈 목록)
  const tasks: HomeTask[] = [];
  // 내 태스크 칸은 개발 직무만 (서버가 그 외에는 null)
  const hasTaskSection = Boolean(home?.myTasks);
  // TODO: #55 닫기 상태는 알림 읽음 API(NOTI-02)로 저장 (지금은 화면에서만 숨김)
  const [isPlanBannerOpen, setIsPlanBannerOpen] = useState(true);
  const changeNotice = home?.changeNotice;

  return (
    <div className="flex flex-col gap-5">
      <HomeHeading title={getHeadline(firstName, home)} />
      {notice}

      {changeNotice && isPlanBannerOpen && (
        <div className="flex items-center gap-3 rounded-lg bg-primary-soft p-5">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 leading-normal">
            <p className="text-[15px] font-semibold text-primary">
              내 작업과 관련된 기획이 바뀌었어요
            </p>
            <p className="truncate text-[13px] text-fg-sub">
              {changeNotice.label} · {changeNotice.text}
            </p>
          </div>
          <Button size="sm" onClick={() => navigate('/documents/review')}>
            원문에서 보기 →
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsPlanBannerOpen(false)}
          >
            닫기
          </Button>
        </div>
      )}

      {hasTaskSection && (
        <HomeSection title="내 태스크">
          {tasks.length === 0 ? (
            <p className="px-4 text-[13px] leading-normal text-fg-sub">
              현재 내 관련 태스크가 없습니다.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] table-fixed leading-normal">
                <thead>
                  <tr className="h-10 border-b border-line">
                    <th className={`${HEAD_CELL} pl-4 text-left`}>태스크</th>
                    <th className={`${HEAD_CELL} w-[102px]`}>상태</th>
                    <th className={`${HEAD_CELL} w-[152px]`}>막힘</th>
                    <th className={`${HEAD_CELL} w-[132px]`}>결정</th>
                    <th className={`${HEAD_CELL} w-[158px] pr-4`}>기간</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task) => {
                    const status = TASK_STATUS[task.status];

                    return (
                      <tr
                        key={task.id}
                        className="h-12 border-b border-line last:border-b-0"
                      >
                        <td className="pl-4">
                          <div className="flex min-w-0 items-center gap-2">
                            <Link
                              to={`/tasks/${task.id}`}
                              className="truncate text-[13px] hover:underline"
                            >
                              {task.code} {task.title}
                            </Link>
                            {task.isChanged && (
                              <span className="shrink-0 rounded bg-primary-soft px-1.5 py-px text-[11px] font-medium text-primary">
                                바뀜
                              </span>
                            )}
                          </div>
                        </td>
                        <td className={CELL}>
                          <StatusDot
                            color={status.color}
                            label={status.label}
                          />
                        </td>
                        <td className={CELL}>
                          {task.isBlocked ? (
                            <StatusDot color="orange" label="막힘" />
                          ) : (
                            '—'
                          )}
                        </td>
                        <td
                          className={`${CELL} ${task.decisionCode ? 'text-fg-sub' : 'text-fg-muted'}`}
                        >
                          {task.decisionCode ?? '–'}
                        </td>
                        <td className={`${CELL} pr-4`}>{task.period}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </HomeSection>
      )}

      <HomeSection title="나에게 온 의견 요청">
        {opinionRequests.length === 0 ? (
          <p className="px-4 text-[13px] leading-normal text-fg-sub">
            현재 나에게 온 의견 요청이 없습니다.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] table-fixed leading-normal">
              <thead>
                <tr className="h-10 border-b border-line">
                  <th className={`${HEAD_CELL} pl-4 text-left`}>요청</th>
                  <th className={`${HEAD_CELL} w-[112px]`}>요청자</th>
                  <th className={`${HEAD_CELL} w-[122px]`}>기한</th>
                  <th className={`${HEAD_CELL} w-[108px] pr-4`}>답변</th>
                </tr>
              </thead>
              <tbody>
                {opinionRequests.map((request) => (
                  <tr
                    key={request.opinionId}
                    className="h-12 border-b border-line last:border-b-0"
                  >
                    <td className="pl-4">
                      {/* TODO: 이슈 상세에서 의견 작성 칸으로 포커스 (09b 작업 때) */}
                      <Link
                        to={`/issues/${request.issueId}`}
                        className="block truncate text-[13px] hover:underline"
                      >
                        {request.content ?? request.title}
                      </Link>
                    </td>
                    <td className={`${CELL} truncate`}>{request.requester}</td>
                    <td className={CELL}>
                      {request.deadline
                        ? formatMonthDay(request.deadline)
                        : '–'}
                    </td>
                    <td className={`${CELL} pr-4`}>
                      <span className="inline-flex align-middle">
                        <OpinionStatusIcon isAnswered={request.answered} />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </HomeSection>
    </div>
  );
};

export default MemberHome;
