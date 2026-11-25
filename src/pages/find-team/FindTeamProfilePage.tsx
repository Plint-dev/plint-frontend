import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

import LoadingText from '@/components/recruit/LoadingText';
import ChoiceChips from '@/components/recruit/ChoiceChips';
import FormCard, { FIELD_LABEL_CLASS } from '@/components/recruit/FormCard';
import TagInput from '@/components/recruit/TagInput';
import { WORK_TYPE_LABEL } from '@/components/recruit/recruitLabels';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import { matchingApi } from '@/features/matching/api';
import {
  useApplicantProfileActions,
  useApplicantProfiles,
  useProfile,
  useSaveProfile,
} from '@/features/matching/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { cn } from '@/lib/cn';
import { JOB_LABEL } from '@/types/code';

import type {
  ApplicantProfile,
  Profile,
  WorkType,
} from '@/features/matching/types';
import type { Job } from '@/types/code';

const PROFILE_PATH = '/find-team/profile';
const TITLE_LIMIT = 50;

// GitHub 연결 콜백(MAT-10)이 ?error=코드로 돌려보낼 때의 문구
const GITHUB_ERROR_MESSAGE: Record<string, string> = {
  MATCH_401_GITHUB_FAILED: 'GitHub 연결에 실패했어요. 다시 시도해 주세요.',
  AUTH_400_INVALID_STATE: '연결 요청이 만료됐어요. 다시 시도해 주세요.',
};

// 서버는 http(s) 주소만 받아서, 주소만 적었으면 https://를 붙임
const toUrl = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];

// 어떤 프로필을 고치는지. 주소 ?new=1 · ?id=N 으로 마이페이지 지원용 프로필(MAT-22 · 23)
// 주소에 아무것도 없으면 기본 프로필(MAT-07 · 08)
type ProfileTarget =
  | { kind: 'default' }
  | { kind: 'create' }
  | { kind: 'edit'; applicant: ApplicantProfile };

interface ProfileFormProps {
  profile: Profile;
  target: ProfileTarget;
}

// 18a 팀 찾기 · 내 프로필 (지원서에 그대로 붙음, MAT-07 · 08)
// 20a 마이페이지의 지원용 프로필 추가 · 수정도 같은 칸을 씀 (MAT-22 · 23)
const ProfileForm = ({ profile, target }: ProfileFormProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const saveProfile = useSaveProfile();
  const { create, update } = useApplicantProfileActions();
  const isApplicant = target.kind !== 'default';
  // 새 프로필은 빈 칸에서 시작 (GitHub을 연결했으면 서버가 연결한 계정 주소로 채움)
  const initial =
    target.kind === 'edit'
      ? target.applicant
      : target.kind === 'create'
        ? {
            roles: [],
            skills: [],
            availableHours: null,
            workType: null,
            portfolioUrl: null,
            githubUrl: profile.githubConnected ? profile.githubUrl : null,
          }
        : profile;
  const [title, setTitle] = useState(
    target.kind === 'edit' ? target.applicant.title : '',
  );
  const [jobs, setJobs] = useState<Job[]>(initial.roles);
  const [skills, setSkills] = useState(initial.skills);
  const [availability, setAvailability] = useState(
    initial.availableHours ?? '',
  );
  const [workType, setWorkType] = useState<WorkType | undefined>(
    initial.workType ?? undefined,
  );
  const [portfolio, setPortfolio] = useState(initial.portfolioUrl ?? '');
  const [github, setGithub] = useState(initial.githubUrl ?? '');
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string>();
  const isSaving =
    saveProfile.isPending || create.isPending || update.isPending;

  const handleSave = () => {
    if (isSaving) return;
    if (isApplicant && !title.trim()) {
      setError('프로필 이름을 적어 주세요.');
      return;
    }
    if (jobs.length === 0) {
      setError('역할을 1개 이상 골라 주세요.');
      return;
    }
    const body = {
      roles: jobs,
      skills,
      availableHours: availability.trim() || undefined,
      workType,
      portfolioUrl: toUrl(portfolio),
      githubUrl: toUrl(github),
    };
    const options = {
      onSuccess: () => {
        showToast({ message: '프로필을 저장했어요' });
        navigate(isApplicant ? '/mypage' : '/find-team');
      },
      onError: showApiError,
    };
    if (target.kind === 'default') {
      saveProfile.mutate(body, options);
    } else if (target.kind === 'create') {
      create.mutate({ ...body, title: title.trim() }, options);
    } else {
      update.mutate(
        {
          profileId: target.applicant.profileId,
          body: { ...body, title: title.trim() },
        },
        options,
      );
    }
  };

  // MAT-09. 받은 GitHub 주소로 이동하고, 연결 뒤 이 화면(고치던 프로필 그대로)으로 돌아옴
  const handleConnectGithub = async () => {
    setIsConnecting(true);
    try {
      const { authorizeUrl } = await matchingApi.authorizeGithub(
        `${PROFILE_PATH}${location.search}`,
      );
      window.location.assign(authorizeUrl);
    } catch (connectError) {
      setIsConnecting(false);
      showApiError(connectError);
    }
  };

  return (
    <div className="mx-auto flex w-[580px] max-w-full flex-col gap-5">
      <PageTop bleed>
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          {target.kind === 'create'
            ? '새 지원용 프로필'
            : target.kind === 'edit'
              ? '지원용 프로필 수정'
              : '내 프로필'}
        </h1>
      </PageTop>

      <FormCard title="기본 정보">
        {isApplicant && (
          <Input
            variant="dialog"
            label="프로필 이름"
            placeholder="예: 백엔드용"
            value={title}
            maxLength={TITLE_LIMIT}
            onChange={(event) => {
              setTitle(event.target.value);
              setError(undefined);
            }}
          />
        )}
        <div className="grid grid-cols-2 gap-2.5">
          <Input variant="dialog" label="이름" value={profile.name} readOnly />
          <Input
            variant="dialog"
            label="이메일"
            value={profile.email}
            readOnly
          />
        </div>
        <div className="flex flex-col gap-2">
          <span aria-hidden="true" className={FIELD_LABEL_CLASS}>
            역할 (여러 개 선택 가능)
          </span>
          <ChoiceChips
            label="역할"
            options={(Object.keys(JOB_LABEL) as Job[]).map((value) => ({
              value,
              label: JOB_LABEL[value],
            }))}
            values={jobs}
            onChange={(value) => {
              setJobs(toggle(jobs, value));
              setError(undefined);
            }}
          />
        </div>
        <div className="flex flex-col gap-2">
          <span aria-hidden="true" className={FIELD_LABEL_CLASS}>
            기술
          </span>
          <TagInput label="기술" tags={skills} onChange={setSkills} />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <Input
            variant="dialog"
            label="가능한 시간"
            placeholder="주 12시간 · 평일 저녁, 주말"
            value={availability}
            onChange={(event) => setAvailability(event.target.value)}
          />
          <div className="flex flex-col gap-1.5">
            <span aria-hidden="true" className={FIELD_LABEL_CLASS}>
              근무 형태
            </span>
            <ChoiceChips
              label="근무 형태"
              options={(Object.keys(WORK_TYPE_LABEL) as WorkType[]).map(
                (value) => ({
                  value,
                  label: value === 'BOTH' ? '둘 다' : WORK_TYPE_LABEL[value],
                }),
              )}
              value={workType}
              onChange={setWorkType}
            />
          </div>
        </div>
      </FormCard>

      <FormCard title="링크와 인증">
        <Input
          variant="dialog"
          label="포트폴리오 링크"
          placeholder="notion.so/..."
          value={portfolio}
          onChange={(event) => setPortfolio(event.target.value)}
        />
        <div className="flex items-end gap-2">
          <div className="flex-1">
            {/* GitHub을 연결하면 연결한 계정 주소로 고정 */}
            <Input
              variant="dialog"
              label="GitHub 링크"
              placeholder="github.com/..."
              value={github}
              readOnly={profile.githubConnected}
              onChange={(event) => setGithub(event.target.value)}
            />
          </div>
          {!profile.githubConnected && (
            <Button
              variant="outline"
              size="md"
              className="border-transparent"
              isLoading={isConnecting}
              disabled={!profile.exists}
              onClick={() => void handleConnectGithub()}
            >
              GitHub 연결
            </Button>
          )}
        </div>
        <p className="flex gap-3 text-xs leading-normal">
          <span
            className={cn(
              'flex items-center gap-1.5',
              profile.githubConnected
                ? 'font-medium text-success'
                : 'text-fg-sub',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-1.5 rounded-full',
                profile.githubConnected ? 'bg-success' : 'bg-dot-gray',
              )}
            />
            {profile.githubConnected
              ? `GitHub 연결됨 · ${profile.githubLogin ?? ''}`
              : profile.exists
                ? 'GitHub 연결 안 됨 (선택)'
                : '프로필을 저장하면 GitHub을 연결할 수 있어요 (선택)'}
          </span>
        </p>
      </FormCard>

      {error && (
        <p role="alert" className="text-xs leading-normal text-danger">
          {error}
        </p>
      )}
      <Button
        size="lg"
        className="self-start"
        isLoading={isSaving}
        onClick={handleSave}
      >
        {isApplicant ? '저장' : '저장하고 공고 보기'}
      </Button>
    </div>
  );
};

const FindTeamProfilePage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const profileQuery = useProfile();
  const githubResult = searchParams.get('github');
  const githubError = searchParams.get('error');
  const isCreate = searchParams.get('new') === '1';
  const editId = Number(searchParams.get('id')) || null;
  const isApplicant = isCreate || editId !== null;
  const applicantsQuery = useApplicantProfiles();

  // GitHub 연결에서 돌아오면 결과를 알리고 주소의 결과 값을 지움
  useEffect(() => {
    if (!githubResult && !githubError) return;
    if (githubResult === 'connected') {
      showToast({ message: 'GitHub을 연결했어요' });
    } else if (githubError) {
      showToast({
        type: 'error',
        message:
          GITHUB_ERROR_MESSAGE[githubError] ??
          'GitHub 연결에 실패했어요. 다시 시도해 주세요.',
      });
    }
    // 고치던 프로필(?new · ?id)은 남기고 결과 값만 지움
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('github');
        next.delete('error');
        return next;
      },
      { replace: true },
    );
  }, [githubResult, githubError, showToast, setSearchParams]);

  const error = profileQuery.error ?? (isApplicant && applicantsQuery.error);
  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <p className="text-sm text-fg-sub">{getErrorMessage(error)}</p>
        <Button
          variant="outline"
          onClick={() => {
            void profileQuery.refetch();
            if (isApplicant) void applicantsQuery.refetch();
          }}
        >
          다시 시도
        </Button>
      </div>
    );
  }
  if (!profileQuery.data) {
    return <LoadingText>프로필을 불러오는 중이에요…</LoadingText>;
  }
  if (editId === null) {
    return (
      <ProfileForm
        profile={profileQuery.data}
        target={{ kind: isCreate ? 'create' : 'default' }}
      />
    );
  }
  if (!applicantsQuery.data) {
    return <LoadingText>프로필을 불러오는 중이에요…</LoadingText>;
  }
  const applicant = applicantsQuery.data.find(
    (item) => item.profileId === editId,
  );
  if (!applicant) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <p className="text-sm text-fg-sub">지원용 프로필을 찾을 수 없어요.</p>
        <Button variant="outline" onClick={() => navigate('/mypage')}>
          마이페이지로
        </Button>
      </div>
    );
  }
  // 다른 프로필로 옮기면 칸을 새로 채우도록 key를 줌
  return (
    <ProfileForm
      key={applicant.profileId}
      profile={profileQuery.data}
      target={{ kind: 'edit', applicant }}
    />
  );
};

export default FindTeamProfilePage;
