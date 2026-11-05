import { useState } from 'react';
import { useNavigate } from 'react-router';

import ChoiceChips from '@/components/recruit/ChoiceChips';
import FormCard, { FIELD_LABEL_CLASS } from '@/components/recruit/FormCard';
import TagInput from '@/components/recruit/TagInput';
import { WORK_TYPE_LABEL } from '@/components/recruit/recruitLabels';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import useToast from '@/components/ui/useToast';
import { cn } from '@/lib/cn';
import { INTEREST_OPTIONS, MOCK_SEEKER_PROFILE } from '@/mocks/findTeam';
import { JOB_LABEL } from '@/types/code';

import type { WorkType } from '@/mocks/recruit';
import type { Job } from '@/types/code';

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];

// 18a 팀 찾기 · 내 프로필 (지원서에 그대로 붙음)
const FindTeamProfilePage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  // TODO: 프로필 조회 · 저장 API 연결
  const initial = MOCK_SEEKER_PROFILE;
  const [name, setName] = useState(initial.name);
  const [jobs, setJobs] = useState<Job[]>(initial.jobs);
  const [skills, setSkills] = useState(initial.skills);
  const [availability, setAvailability] = useState(initial.availability);
  const [workType, setWorkType] = useState<WorkType>(initial.workType);
  const [interests, setInterests] = useState(initial.interests);
  const [portfolio, setPortfolio] = useState(initial.portfolio);
  const [github, setGithub] = useState(initial.github);
  const [error, setError] = useState<string>();

  // 기본 관심 분야 + 직접 넣은 분야
  const customInterests = interests.filter(
    (item) => !INTEREST_OPTIONS.includes(item),
  );

  const handleSave = () => {
    if (!name.trim()) {
      setError('이름을 입력해 주세요.');
      return;
    }
    if (jobs.length === 0) {
      setError('역할을 1개 이상 골라 주세요.');
      return;
    }
    showToast({ message: '프로필을 저장했어요' });
    navigate('/find-team');
  };

  return (
    <div className="mx-auto flex w-[580px] max-w-full flex-col gap-5">
      <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
        내 프로필
      </h1>

      <FormCard title="기본 정보">
        <div className="grid grid-cols-2 gap-2.5">
          <Input
            variant="dialog"
            label="이름"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError(undefined);
            }}
          />
          <Input
            variant="dialog"
            label="이메일"
            value={initial.email}
            readOnly
            hint={initial.isEmailVerified ? '인증됨' : undefined}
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
              options={(['ONLINE', 'OFFLINE', 'HYBRID'] as WorkType[]).map(
                (value) => ({
                  value,
                  label: value === 'HYBRID' ? '둘 다' : WORK_TYPE_LABEL[value],
                }),
              )}
              value={workType}
              onChange={setWorkType}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span aria-hidden="true" className={FIELD_LABEL_CLASS}>
            관심 분야
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <ChoiceChips
              label="관심 분야"
              options={INTEREST_OPTIONS.map((value) => ({
                value,
                label: value,
              }))}
              values={interests}
              onChange={(value) => setInterests(toggle(interests, value))}
            />
            <TagInput
              label="관심 분야 직접 입력"
              tags={customInterests}
              addLabel="+ 직접 입력"
              duplicateMessage="이미 넣은 관심 분야예요."
              onChange={(next) =>
                setInterests([
                  ...interests.filter((item) =>
                    INTEREST_OPTIONS.includes(item),
                  ),
                  ...next,
                ])
              }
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
            <Input
              variant="dialog"
              label="GitHub 링크"
              placeholder="github.com/..."
              value={github}
              onChange={(event) => setGithub(event.target.value)}
            />
          </div>
          <Button
            variant="outline"
            size="md"
            className="border-transparent"
            onClick={() =>
              // TODO: GitHub 연결(OAuth) API 연결
              showToast({ message: 'GitHub 연결은 곧 열려요' })
            }
          >
            GitHub 연결
          </Button>
        </div>
        <p className="flex gap-3 text-xs leading-normal">
          <span
            className={cn(
              'flex items-center gap-1.5 font-medium',
              initial.isEmailVerified ? 'text-success' : 'text-fg-sub',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-1.5 rounded-full',
                initial.isEmailVerified ? 'bg-success' : 'bg-dot-gray',
              )}
            />
            {initial.isEmailVerified ? '이메일 인증됨' : '이메일 인증 전'}
          </span>
          <span className="flex items-center gap-1.5 text-fg-sub">
            <span
              aria-hidden="true"
              className={cn(
                'size-1.5 rounded-full',
                initial.isGithubConnected ? 'bg-success' : 'bg-dot-gray',
              )}
            />
            {initial.isGithubConnected
              ? 'GitHub 연결됨'
              : 'GitHub 연결 안 됨 (선택)'}
          </span>
        </p>
      </FormCard>

      {error && (
        <p role="alert" className="text-xs leading-normal text-danger">
          {error}
        </p>
      )}
      <Button size="lg" className="self-start" onClick={handleSave}>
        저장하고 공고 보기
      </Button>
    </div>
  );
};

export default FindTeamProfilePage;
