import { useId, useState } from 'react';
import type { FormEvent } from 'react';

import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import useToast from '@/components/ui/useToast';
import {
  normalizeDomain,
  validateTeamDomain,
} from '@/features/team/emailDomain';
import { MOCK_TEAM_EMAIL_DOMAIN } from '@/mocks/teamDomain';

// 15c 팀 설정 · 팀 정보 · 회사 메일 도메인 (대표 관리자)
// 도메인이 있으면 그 도메인 메일로 초대를 수락한 사람이 바로 합류, 비우면 메일 지정 초대만
const TeamDomainForm = () => {
  const { showToast } = useToast();
  const titleId = useId();
  // TODO: 팀 도메인 API 연결 (팀 정보 조회 · 저장)
  const [savedDomain, setSavedDomain] = useState(MOCK_TEAM_EMAIL_DOMAIN);
  const [draft, setDraft] = useState<string>();
  const [error, setError] = useState<string>();

  const value = draft ?? savedDomain ?? '';
  const domain = normalizeDomain(value);
  const isChanged = domain !== (savedDomain ?? '');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const domainError = validateTeamDomain(value);
    if (domainError) {
      setError(domainError);
      return;
    }
    setSavedDomain(domain || null);
    setDraft(undefined);
    showToast({
      message: domain
        ? `팀 도메인을 @${domain}로 저장했어요`
        : '팀 도메인을 비웠어요',
    });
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
        <Button type="submit" disabled={!isChanged}>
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
