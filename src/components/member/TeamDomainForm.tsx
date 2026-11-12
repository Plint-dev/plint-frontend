import { useId, useState } from 'react';
import type { FormEvent } from 'react';

import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import {
  normalizeDomain,
  validateTeamDomain,
} from '@/features/team/emailDomain';
import { useUpdateTeam } from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';

interface TeamDomainFormProps {
  teamId: number;
  // TEAM-02 팀 도메인 (없으면 null)
  savedDomain: string | null;
}

// 15c 팀 설정 · 팀 정보 · 회사 메일 도메인 (대표 관리자)
// 도메인이 있으면 그 도메인 메일로 초대를 수락한 사람이 바로 합류, 비우면 메일 지정 초대만
const TeamDomainForm = ({ teamId, savedDomain }: TeamDomainFormProps) => {
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const updateTeam = useUpdateTeam(teamId);
  const titleId = useId();
  // 고치기 전에는 서버 값을 그대로 보여 줌
  const [draft, setDraft] = useState<string>();
  const [error, setError] = useState<string>();

  const value = draft ?? savedDomain ?? '';
  const domain = normalizeDomain(value);
  const isChanged = domain !== (savedDomain ?? '');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (updateTeam.isPending) return;
    const domainError = validateTeamDomain(value);
    if (domainError) {
      setError(domainError);
      return;
    }
    // 빈 값을 보내면 서버가 도메인을 비움
    updateTeam.mutate(
      { emailDomain: domain },
      {
        onSuccess: (updated) => {
          // 저장하는 동안 더 고쳤으면 그 내용은 남김
          setDraft((current) =>
            current === undefined || normalizeDomain(current) === domain
              ? undefined
              : current,
          );
          showToast({
            message: updated.emailDomain
              ? `팀 도메인을 @${updated.emailDomain}로 저장했어요`
              : '팀 도메인을 비웠어요. 메일을 지정하지 않은 초대 링크는 취소됐어요',
          });
        },
        // 도메인 검사 실패는 칸 아래에
        onError: (saveError) => {
          if (isApiError(saveError, 'TEAM_400_PUBLIC_EMAIL_DOMAIN')) {
            setError(validateTeamDomain(value) ?? getErrorMessage(saveError));
          } else if (isApiError(saveError, 'COMMON_400_VALIDATION')) {
            setError(getErrorMessage(saveError));
          } else {
            showApiError(saveError);
          }
        },
      },
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-labelledby={titleId}
      className="flex w-[680px] max-w-full flex-col gap-5 rounded-xl bg-subtle p-5"
    >
      <h2
        id={titleId}
        className="border-b border-line pb-3 text-[15px] leading-normal font-semibold"
      >
        회사 메일 도메인
      </h2>

      <Input
        label="도메인 (선택)"
        placeholder="groserylab.kr"
        value={value}
        error={error}
        hint={
          domain && !error
            ? `@${domain} 메일로 초대를 수락한 사람은 바로 팀에 들어와요`
            : '비워 두면 초대할 사람의 메일을 지정해야 해요. gmail.com 같은 공용 메일 도메인은 쓸 수 없어요'
        }
        onChange={(event) => {
          setDraft(event.target.value);
          setError(undefined);
        }}
      />

      <div className="flex items-center gap-2">
        <Button
          type="submit"
          disabled={!isChanged}
          isLoading={updateTeam.isPending}
        >
          저장
        </Button>
        {savedDomain && (
          <Button
            variant="outline"
            onClick={() => {
              setDraft('');
              setError(undefined);
            }}
          >
            비우기
          </Button>
        )}
      </div>
    </form>
  );
};

export default TeamDomainForm;
