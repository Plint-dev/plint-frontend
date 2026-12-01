import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useBlocker } from 'react-router';

import BrandColorPicker, {
  BrandColorLabel,
} from '@/components/member/BrandColorPicker';
import TeamBrandPreview from '@/components/member/TeamBrandPreview';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Input from '@/components/ui/Input';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import {
  normalizeDomain,
  validateTeamDomain,
} from '@/features/team/emailDomain';
import { useTeam, useUpdateTeam } from '@/features/team/hooks';
import { TEAM_NAME_MAX_LENGTH } from '@/features/team/types';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { cn } from '@/lib/cn';
import { isSvgFile, svgToPng } from '@/lib/svgToPng';

import type { TeamUpdateRequest } from '@/features/team/types';

interface TeamInfoFormProps {
  teamId: number;
}

const VALUE_CLASS = 'pt-2 text-[15px] leading-normal break-words';
// 팀 이름 끝에 늘 붙는 글자 (입력칸 안 오른쪽에 보여 주고 저장할 때 붙임)
const TEAM_SUFFIX = '팀';
const stripSuffix = (teamName: string) =>
  teamName.endsWith(TEAM_SUFFIX)
    ? teamName.slice(0, -TEAM_SUFFIX.length)
    : teamName;

// 로고 옆 변경 · 삭제 (아이콘 + 글자, 같은 너비로 나란히)
const LOGO_ACTION_CLASS =
  'flex h-7 cursor-pointer items-center justify-center gap-1 rounded-md border border-input-border bg-surface px-2.5 text-xs font-medium hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-50';

const ActionIcon = ({ children }: { children: ReactNode }) => (
  <svg
    aria-hidden="true"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

const UploadIcon = () => (
  <ActionIcon>
    <path d="M12 15V4M7 9l5-5 5 5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" />
  </ActionIcon>
);

const TrashIcon = () => (
  <ActionIcon>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
  </ActionIcon>
);

const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const LOGO_MAX_BYTES = 5 * 1024 * 1024;
const LOGO_ERROR = 'PNG · JPG · WEBP · SVG 이미지(5MB 이하)만 올릴 수 있어요.';

// 왼쪽 이름 · 오른쪽 값(수정할 때는 입력칸). 줄은 선 없이 간격으로만 나눔
const SettingRow = ({
  title,
  titleId,
  children,
}: {
  title: string;
  titleId?: string;
  children: ReactNode;
}) => (
  <div className="grid grid-cols-[164px_minmax(0,1fr)] gap-6 py-4">
    <h2
      id={titleId}
      className="pt-2 text-[15px] leading-normal font-medium text-fg-sub"
    >
      {title}
    </h2>
    <div className="min-w-0">{children}</div>
  </div>
);

// 15c 팀 설정 · 팀 정보 (대표 관리자): 로고 · 이름 · 회사 메일 도메인 · 회사 색상
// 평소에는 값만 보이고, 수정을 누르면 입력칸으로 바뀌어 한 번에 저장
const TeamInfoForm = ({ teamId }: TeamInfoFormProps) => {
  const teamQuery = useTeam(teamId);
  const updateTeam = useUpdateTeam(teamId);
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const [isEditing, setIsEditing] = useState(false);
  // 고치기 전에는 서버 값을 그대로 보여 줌
  const [draftName, setDraftName] = useState<string>();
  const [draftDomain, setDraftDomain] = useState<string>();
  const [nameError, setNameError] = useState<string>();
  const [domainError, setDomainError] = useState<string>();
  // 새로 올릴 로고 파일 · 지우기로 한 로고 (저장할 때 보냄)
  const [logoFile, setLogoFile] = useState<File>();
  const [isLogoRemoved, setIsLogoRemoved] = useState(false);
  const [logoError, setLogoError] = useState<string>();
  // 고친 내용이 있을 때 취소를 누르면 확인
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  // 불러오지 못한 로고 주소 (첫 글자로 대신 보여 줌)
  const [brokenLogoUrl, setBrokenLogoUrl] = useState<string>();
  const logoInputRef = useRef<HTMLInputElement>(null);
  // 고르는 중인 색 (undefined면 저장한 색 그대로). 미리 보기에만 보여 주고 저장하면 화면 전체에
  const [draftColor, setDraftColor] = useState<string | null>();
  const nameId = useId();
  const domainId = useId();

  const team = teamQuery.data;
  // 입력칸에는 '팀'을 뺀 앞부분만. "이확인의 팀"처럼 앞 띄어쓰기는 그대로 둠
  const name = draftName ?? stripSuffix(team?.name ?? '');
  const fullName = name.trim() ? name.trimStart() + TEAM_SUFFIX : '';
  const domainValue = draftDomain ?? team?.emailDomain ?? '';
  const domain = normalizeDomain(domainValue);
  // 고치지 않았으면 '팀'으로 끝나지 않는 옛 이름도 그대로
  const isNameChanged =
    draftName !== undefined && fullName !== (team?.name ?? '');
  const isDomainChanged = domain !== (team?.emailDomain ?? '');
  const savedColor = team?.brandColor ?? null;
  const color = draftColor === undefined ? savedColor : draftColor;
  const isColorChanged = color !== savedColor;
  const isLogoChanged = Boolean(logoFile) || isLogoRemoved;
  const hasChanges =
    isEditing &&
    (isNameChanged || isDomainChanged || isColorChanged || isLogoChanged);

  // 고른 로고 파일 미리 보기
  const logoFileUrl = useMemo(
    () => (logoFile ? URL.createObjectURL(logoFile) : undefined),
    [logoFile],
  );
  useEffect(
    () => () => {
      if (logoFileUrl) URL.revokeObjectURL(logoFileUrl);
    },
    [logoFileUrl],
  );

  // 저장하지 않고 다른 화면으로 가면 확인
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasChanges && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!hasChanges) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasChanges]);

  if (teamQuery.isPending) return null;
  // 받아 둔 값이 있으면 다시 받기에 실패해도 폼을 그대로 둠
  if (!team) {
    return (
      <div className="flex flex-col items-start gap-3 py-16 leading-normal">
        <p className="text-sm font-semibold">
          {getErrorMessage(teamQuery.error)}
        </p>
        <Button variant="outline" onClick={() => void teamQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }

  const isSaving = updateTeam.isPending;
  const logoSrc = logoFileUrl ?? (isLogoRemoved ? null : team.logoUrl);

  const closeEdit = () => {
    setIsEditing(false);
    setDraftName(undefined);
    setDraftDomain(undefined);
    setNameError(undefined);
    setDomainError(undefined);
    setLogoFile(undefined);
    setIsLogoRemoved(false);
    setLogoError(undefined);
    setDraftColor(undefined);
  };

  const pickLogo = async (picked: File | undefined) => {
    if (!picked) return;
    let file = picked;
    if (isSvgFile(picked) && picked.size <= LOGO_MAX_BYTES) {
      try {
        file = await svgToPng(picked);
      } catch {
        setLogoError(LOGO_ERROR);
        return;
      }
    }
    if (!LOGO_TYPES.includes(file.type) || file.size > LOGO_MAX_BYTES) {
      setLogoError(LOGO_ERROR);
      return;
    }
    setLogoError(undefined);
    setLogoFile(file);
    setIsLogoRemoved(false);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (updateTeam.isPending || !hasChanges) return;
    const nextNameError =
      isNameChanged && !name.trim() ? '팀 이름을 입력해 주세요.' : undefined;
    const nextDomainError = isDomainChanged
      ? validateTeamDomain(domainValue)
      : undefined;
    setNameError(nextNameError);
    setDomainError(nextDomainError);
    if (nextNameError || nextDomainError) return;

    const request: TeamUpdateRequest = {};
    if (isNameChanged) request.name = fullName;
    // 빈 값을 보내면 서버가 도메인 · 색상을 비움
    if (isDomainChanged) request.emailDomain = domain;
    if (isColorChanged) request.brandColor = color ?? '';
    if (logoFile) request.logo = logoFile;
    else if (isLogoRemoved) request.removeLogo = true;

    updateTeam.mutate(request, {
      onSuccess: () => {
        closeEdit();
        showToast({
          message:
            request.emailDomain === ''
              ? '저장했어요. 메일을 지정하지 않은 초대 링크는 취소됐어요'
              : '팀 정보를 저장했어요',
        });
      },
      // 어느 칸이 잘못됐는지 알 수 있으면 그 칸 아래에
      onError: (error) => {
        if (isApiError(error, 'TEAM_400_INVALID_LOGO')) {
          setLogoError(LOGO_ERROR);
        } else if (isApiError(error, 'TEAM_400_PUBLIC_EMAIL_DOMAIN')) {
          setDomainError(
            validateTeamDomain(domainValue) ?? getErrorMessage(error),
          );
        } else if (
          isApiError(error, 'COMMON_400_VALIDATION') &&
          isNameChanged !== isDomainChanged
        ) {
          if (isNameChanged) setNameError(getErrorMessage(error));
          else setDomainError(getErrorMessage(error));
        } else {
          showApiError(error);
        }
      },
    });
  };

  return (
    <div className="flex items-start gap-16">
      <form
        noValidate
        aria-label="팀 정보"
        onSubmit={handleSubmit}
        className="flex w-[584px] shrink-0 flex-col pt-3"
      >
        <SettingRow title="로고">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-4">
              {logoSrc && logoSrc !== brokenLogoUrl ? (
                <img
                  src={logoSrc}
                  alt={`${team.name} 로고`}
                  onError={() => setBrokenLogoUrl(logoSrc)}
                  className="h-14 w-auto max-w-60 min-w-14 rounded-xl border border-line object-contain p-1"
                />
              ) : (
                <Avatar name={team.name} size="xl" shape="rounded" />
              )}
              {isEditing && (
                <>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept={[...LOGO_TYPES, 'image/svg+xml'].join(',')}
                    className="hidden"
                    onChange={(event) => {
                      void pickLogo(event.target.files?.[0]);
                      event.target.value = '';
                    }}
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => logoInputRef.current?.click()}
                      className={cn(LOGO_ACTION_CLASS, 'text-fg')}
                    >
                      <UploadIcon />
                      {logoSrc ? '변경' : '올리기'}
                    </button>
                    {logoSrc && (
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => {
                          setLogoFile(undefined);
                          setIsLogoRemoved(Boolean(team.logoUrl));
                          setLogoError(undefined);
                        }}
                        className={cn(
                          LOGO_ACTION_CLASS,
                          'text-danger hover:border-danger',
                        )}
                      >
                        <TrashIcon />
                        삭제
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
            {isEditing && (
              <p
                className={
                  logoError
                    ? 'text-xs leading-normal text-danger'
                    : 'text-xs leading-normal text-fg-sub'
                }
              >
                {logoError ?? 'PNG/JPG/WEBP/SVG 가능, 5MB 이하'}
              </p>
            )}
          </div>
        </SettingRow>

        <SettingRow title="팀 이름" titleId={nameId}>
          {isEditing ? (
            <Input
              aria-labelledby={nameId}
              value={name}
              maxLength={TEAM_NAME_MAX_LENGTH - TEAM_SUFFIX.length}
              trailing={
                <span className="pr-5 text-sm font-semibold text-fg">
                  {TEAM_SUFFIX}
                </span>
              }
              error={nameError}
              onChange={(event) => {
                setDraftName(event.target.value);
                setNameError(undefined);
              }}
            />
          ) : (
            <p className={VALUE_CLASS}>{team.name}</p>
          )}
        </SettingRow>

        <SettingRow title="회사 메일 도메인" titleId={domainId}>
          {isEditing ? (
            <Input
              aria-labelledby={domainId}
              placeholder="company.co.kr"
              value={domainValue}
              error={domainError}
              onChange={(event) => {
                setDraftDomain(event.target.value);
                setDomainError(undefined);
              }}
            />
          ) : (
            <p className={VALUE_CLASS}>
              {team.emailDomain ?? <span className="text-fg-muted">없음</span>}
            </p>
          )}
        </SettingRow>

        <SettingRow title="회사 색상">
          {isEditing ? (
            <BrandColorPicker value={color} onChange={setDraftColor} />
          ) : (
            <div className={VALUE_CLASS}>
              <BrandColorLabel value={savedColor} />
            </div>
          )}
        </SettingRow>

        <div className="grid grid-cols-[164px_minmax(0,1fr)] gap-6 pt-6">
          <span aria-hidden="true" />
          <div className="flex gap-2">
            {/* key: 수정을 누른 자리에 생기는 저장 버튼이 같은 클릭으로 눌리지 않게 */}
            {isEditing ? (
              <>
                <Button
                  key="cancel"
                  variant="secondary"
                  disabled={isSaving}
                  onClick={() => {
                    if (hasChanges) setIsCancelOpen(true);
                    else closeEdit();
                  }}
                >
                  취소
                </Button>
                <Button
                  key="save"
                  type="submit"
                  disabled={!hasChanges}
                  isLoading={isSaving}
                >
                  저장
                </Button>
              </>
            ) : (
              <Button
                key="edit"
                variant="secondary"
                onClick={() => setIsEditing(true)}
              >
                수정
              </Button>
            )}
          </div>
        </div>
      </form>

      <div className="ml-5 max-w-[720px] min-w-[420px] flex-1 pt-7">
        <TeamBrandPreview
          teamName={fullName || team.name}
          logoSrc={logoSrc}
          color={color}
          isEditing={isEditing}
        />
      </div>

      <ConfirmDialog
        isOpen={isCancelOpen}
        title="고친 내용이 저장되지 않아요. 수정을 그만둘까요?"
        confirmLabel="그만두기"
        cancelLabel="계속 수정"
        onConfirm={() => {
          setIsCancelOpen(false);
          closeEdit();
        }}
        onCancel={() => setIsCancelOpen(false)}
      />
      <ConfirmDialog
        isOpen={blocker.state === 'blocked'}
        title="고친 내용이 저장되지 않아요. 나갈까요?"
        confirmLabel="나가기"
        cancelLabel="계속 수정"
        onConfirm={() => {
          closeEdit();
          blocker.proceed?.();
        }}
        onCancel={() => blocker.reset?.()}
      />
    </div>
  );
};

export default TeamInfoForm;
