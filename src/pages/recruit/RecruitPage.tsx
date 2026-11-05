import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';

import ApplicantPanel from '@/components/recruit/ApplicantPanel';
import {
  NEXT_STAGE,
  STAGES,
  STAGE_LABEL,
} from '@/components/recruit/recruitLabels';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Dropdown from '@/components/ui/Dropdown';
import DropdownDivider from '@/components/ui/DropdownDivider';
import DropdownItem from '@/components/ui/DropdownItem';
import Select from '@/components/ui/Select';
import Tabs from '@/components/ui/Tabs';
import useToast from '@/components/ui/useToast';
import { cn } from '@/lib/cn';
import { MOCK_LAYOUT } from '@/mocks/layout';
import { MOCK_APPLICANTS, MOCK_RECRUIT_POSTING } from '@/mocks/recruit';
import { JOB_LABEL } from '@/types/code';

import type { Applicant, ApplicantStage } from '@/mocks/recruit';

type PostingAction = 'CLOSE' | 'DELETE';

const formatDeadline = (value: string) =>
  `${Number(value.slice(5, 7))}/${Number(value.slice(8, 10))}`;

// 17a 빈 상태 · 17d 지원자 목록 · 17e 지원자 상세 · 17g 공고 관리 (대표 관리자)
const RecruitPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  // TODO: 팀원 모집 API 연결
  const [posting, setPosting] = useState(MOCK_RECRUIT_POSTING);
  const [applicants, setApplicants] = useState(() => [...MOCK_APPLICANTS]);
  const [roleJob, setRoleJob] = useState(posting?.roles[0]?.job ?? '');
  const [stage, setStage] = useState<ApplicantStage>('APPLIED');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [postingAction, setPostingAction] = useState<PostingAction | null>(
    null,
  );

  // TODO: authStore 연결 후 로그인 사용자 값으로 교체. 사이드바에서도 대표 관리자만 보임
  if (!MOCK_LAYOUT.isOwner) return <Navigate to="/" replace />;

  const title = (
    <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
      팀원 모집
    </h1>
  );

  if (!posting) {
    return (
      <div className="flex flex-col gap-6">
        {title}
        <div className="flex flex-col items-center gap-4 rounded-xl bg-subtle py-20">
          <p className="text-[15px] leading-normal font-semibold">
            아직 모집 공고가 없어요
          </p>
          <Button size="lg" onClick={() => navigate('/recruit/new')}>
            공고 작성
          </Button>
        </div>
      </div>
    );
  }

  const roleApplicants = applicants.filter(
    (applicant) => applicant.job === roleJob,
  );
  const visible = roleApplicants.filter(
    (applicant) => applicant.stage === stage,
  );
  const selected = applicants.find((applicant) => applicant.id === selectedId);

  const updateApplicant = (id: number, patch: Partial<Applicant>) =>
    setApplicants(
      applicants.map((applicant) =>
        applicant.id === id ? { ...applicant, ...patch } : applicant,
      ),
    );

  // TODO: 단계 바꾸기 API 연결. 바뀌면 지원자에게 안내 메일 (실패하면 "단계는 변경되었으나 지원자 이메일 알림 발송에 실패했습니다.")
  const moveTo = (applicant: Applicant, next: ApplicantStage) => {
    updateApplicant(applicant.id, { stage: next });
    setSelectedId(null);
    showToast({
      message:
        next === 'ACCEPTED'
          ? `${applicant.name} 님을 합격 처리했어요. 팀 초대가 자동으로 가요`
          : `${applicant.name} 님을 ${STAGE_LABEL[next]}(으)로 옮겼어요`,
    });
  };

  const handleAdvance = (applicant: Applicant) => {
    // 서류 통과 다음은 면접 시간을 먼저 열어야 면접 단계로
    if (applicant.stage === 'SCREENED') {
      navigate(`/recruit/interview/${applicant.id}`);
      return;
    }
    const next = NEXT_STAGE[applicant.stage];
    if (next) moveTo(applicant, next);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(
        `https://plint.site/find-team/posts/${posting.id}`,
      );
      showToast({ message: '공고 링크를 복사했어요' });
    } catch {
      showToast({ type: 'error', message: '링크를 복사하지 못했어요' });
    }
  };

  const applyPostingAction = () => {
    if (postingAction === 'DELETE') {
      setPosting(null);
      showToast({ message: '공고를 삭제했어요' });
    } else {
      setPosting({ ...posting, isOpen: false });
      showToast({ message: '모집을 마감했어요' });
    }
    setPostingAction(null);
  };

  return (
    <div className="flex gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-5">
        <div className="flex items-center justify-between">
          {title}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/recruit/new')}
          >
            공고 작성
          </Button>
        </div>

        <div className="flex items-center gap-3">
          <Select
            aria-label="모집 역할"
            value={roleJob}
            options={posting.roles.map((role) => ({
              value: role.job,
              label: `${JOB_LABEL[role.job]} · ${role.count}명`,
            }))}
            onChange={(event) => {
              setRoleJob(event.target.value as typeof roleJob);
              setSelectedId(null);
            }}
          />
          <span
            className={cn(
              'flex items-center gap-1.5 text-xs leading-normal font-medium',
              posting.isOpen ? 'text-success' : 'text-fg-sub',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-1.5 rounded-full',
                posting.isOpen ? 'bg-success' : 'bg-dot-gray',
              )}
            />
            {posting.isOpen ? '모집 중' : '마감'} ·{' '}
            {formatDeadline(posting.deadline)} 마감
          </span>
          <div className="ml-auto">
            <Dropdown
              align="right"
              triggerClassName="flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-outline bg-surface px-3 text-[13px] leading-normal aria-expanded:border-fg"
              trigger={<span>공고 관리 ▾</span>}
            >
              <DropdownItem onClick={() => navigate('/recruit/new')}>
                공고 수정
              </DropdownItem>
              <DropdownItem onClick={() => navigate('/recruit/new')}>
                마감일 바꾸기
              </DropdownItem>
              <DropdownItem onClick={() => void copyLink()}>
                공고 링크 복사
              </DropdownItem>
              <DropdownDivider />
              <DropdownItem
                disabled={!posting.isOpen}
                onClick={() => setPostingAction('CLOSE')}
              >
                모집 마감
              </DropdownItem>
              <DropdownItem
                tone="danger"
                onClick={() => setPostingAction('DELETE')}
              >
                공고 삭제
              </DropdownItem>
            </Dropdown>
          </div>
        </div>

        <Tabs
          items={STAGES.map((value) => ({
            value,
            label: `${STAGE_LABEL[value]} ${
              roleApplicants.filter((applicant) => applicant.stage === value)
                .length
            }`,
          }))}
          value={stage}
          onChange={(value) => {
            setStage(value as ApplicantStage);
            setSelectedId(null);
          }}
        />

        {visible.length === 0 ? (
          <p className="py-16 text-center text-sm leading-normal text-fg-sub">
            {STAGE_LABEL[stage]} 단계에 지원자가 없어요
          </p>
        ) : (
          <table className="w-full table-fixed text-[13px] leading-normal">
            <thead>
              <tr className="border-b border-line text-left text-xs text-fg-sub">
                <th scope="col" className="w-[160px] px-2 py-2.5 font-normal">
                  지원자
                </th>
                <th scope="col" className="py-2.5 font-normal">
                  기술
                </th>
                <th scope="col" className="w-[90px] py-2.5 font-normal">
                  지원일
                </th>
                <th scope="col" className="w-[110px] py-2.5 font-normal">
                  면접
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((applicant) => (
                <tr
                  key={applicant.id}
                  aria-selected={applicant.id === selectedId}
                  className="cursor-pointer border-b border-line hover:bg-subtle aria-selected:bg-primary-soft"
                  onClick={() => setSelectedId(applicant.id)}
                >
                  <td className="px-2 py-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedId(applicant.id)}
                      className="flex cursor-pointer items-center gap-2 font-medium"
                    >
                      <Avatar name={applicant.name} className="size-6" />
                      {applicant.name}
                    </button>
                  </td>
                  <td className="truncate py-2.5 text-fg-sub">
                    {applicant.skills.join(', ')}
                  </td>
                  <td className="py-2.5">{applicant.appliedAt}</td>
                  <td className="py-2.5">{applicant.interviewAt ?? '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selected && (
        <ApplicantPanel
          key={selected.id}
          applicant={selected}
          onClose={() => setSelectedId(null)}
          onAddMemo={(text) =>
            updateApplicant(selected.id, {
              memos: [
                ...selected.memos,
                { author: '한서윤', date: '10/14', text },
              ],
            })
          }
          onReject={() => moveTo(selected, 'REJECTED')}
          onAdvance={() => handleAdvance(selected)}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(postingAction)}
        type={postingAction === 'DELETE' ? 'danger' : 'default'}
        title={
          postingAction === 'DELETE'
            ? '공고를 삭제할까요?'
            : '모집을 마감할까요?'
        }
        description={
          postingAction === 'DELETE'
            ? '지원서도 함께 사라지고 되돌릴 수 없어요.'
            : '팀 찾기에서 더 이상 지원할 수 없어요. 지원자 목록은 그대로 남아요.'
        }
        confirmLabel={postingAction === 'DELETE' ? '삭제' : '마감'}
        onConfirm={applyPostingAction}
        onCancel={() => setPostingAction(null)}
      />
    </div>
  );
};

export default RecruitPage;
