import { useId, useState } from 'react';

import {
  InfoList,
  InfoRow,
  MySection,
  RowButton,
} from '@/components/mypage/MySection';
import PasswordChangeModal from '@/components/mypage/PasswordChangeModal';
import Modal from '@/components/ui/Modal';
import useToast from '@/components/ui/useToast';
import {
  useDeleteAccount,
  useLoginSessions,
  useLogoutSessions,
} from '@/features/account/hooks';
import { useClearSession } from '@/features/auth/hooks';
import { formatMonthDay, toSeoulDate } from '@/lib/date';

import type { LoginSession } from '@/features/account/types';
import type { LoginMethod, MeTeam } from '@/features/auth/types';

interface AccountTabProps {
  email: string;
  loginMethods: LoginMethod[];
  teams: MeTeam[];
  onLogout: () => void;
}

// 2026-11-15T.. → 11/15 (서울 기준)
const deviceLabel = (session: LoginSession) =>
  session.lastUsedAt
    ? `${session.device} · 마지막 접속 ${formatMonthDay(toSeoulDate(session.lastUsedAt))}`
    : session.device;

// 20c 마이페이지 · 계정 (로그인 · 비밀번호 변경 · 로그인 기기 · 계정 삭제) + 20d 삭제 확인 창
const AccountTab = ({
  email,
  loginMethods,
  teams,
  onLogout,
}: AccountTabProps) => {
  const { showToast } = useToast();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isPasswordOpen, setIsPasswordOpen] = useState(false);
  const titleId = useId();
  const sessionsQuery = useLoginSessions();
  const { logoutOthers } = useLogoutSessions();
  const deleteAccount = useDeleteAccount();
  const clearSession = useClearSession();

  const sessions = sessionsQuery.data ?? [];
  const currentDevice = sessions.find((session) => session.current);
  const otherDevices = sessions.filter((session) => !session.current);
  const ownedTeams = teams.filter((team) => team.isOwner);
  const canDelete = ownedTeams.length === 0;

  const confirmDelete = () => {
    deleteAccount.mutate(undefined, {
      onSuccess: () => {
        setIsDeleteOpen(false);
        // 로그아웃과 같은 정리 (토큰 · 캐시 · 고른 팀 비우고 로그인 화면으로)
        clearSession();
      },
      onError: () => {
        setIsDeleteOpen(false);
        showToast({
          type: 'error',
          message: '계정을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.',
        });
      },
    });
  };

  return (
    <div className="flex flex-col gap-9">
      <MySection title="로그인">
        <InfoList>
          <InfoRow label="이메일">
            <p className="truncate">{email}</p>
            <p className="shrink-0 text-xs text-fg-sub">· 바꿀 수 없어요</p>
          </InfoRow>
          <InfoRow
            label="로그인 방식"
            action={
              // Google로만 가입한 계정은 바꿀 비밀번호가 없음
              loginMethods.includes('PASSWORD') && (
                <RowButton onClick={() => setIsPasswordOpen(true)}>
                  비밀번호 변경
                </RowButton>
              )
            }
          >
            <p className="truncate text-[13px] text-fg-sub">{email}</p>
            {loginMethods.includes('GOOGLE') && (
              <span className="shrink-0 rounded bg-success-soft px-1.5 py-px text-[11px] font-semibold text-success">
                Google 연결됨
              </span>
            )}
            {loginMethods.includes('PASSWORD') && (
              <span className="shrink-0 rounded bg-secondary px-1.5 py-px text-[11px] font-semibold text-fg-sub">
                비밀번호
              </span>
            )}
          </InfoRow>
        </InfoList>
      </MySection>

      <MySection title="로그인 기기">
        <InfoList>
          {sessionsQuery.isPending ? (
            <InfoRow label="이 기기">
              <p className="truncate text-fg-sub">불러오는 중…</p>
            </InfoRow>
          ) : (
            <>
              {currentDevice && (
                <InfoRow
                  label="이 기기"
                  action={<RowButton onClick={onLogout}>로그아웃</RowButton>}
                >
                  <span
                    aria-hidden="true"
                    className="size-[7px] shrink-0 rounded-full bg-success"
                  />
                  <p className="truncate">{currentDevice.device}</p>
                </InfoRow>
              )}
              {otherDevices.length > 0 && (
                <InfoRow
                  label="다른 기기"
                  action={
                    <RowButton
                      onClick={() => logoutOthers.mutate()}
                      disabled={logoutOthers.isPending}
                    >
                      모든 기기에서 로그아웃
                    </RowButton>
                  }
                >
                  <p className="truncate">
                    {otherDevices.map(deviceLabel).join(', ')}
                  </p>
                </InfoRow>
              )}
            </>
          )}
        </InfoList>
      </MySection>

      <MySection title="계정 삭제">
        <div className="flex items-center gap-4 rounded-lg bg-subtle px-5 py-4 leading-normal">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-sm font-medium">계정 삭제</p>
            <p className="text-[13px] text-fg-sub">
              모든 팀에서 나가고 되돌릴 수 없습니다.
            </p>
          </div>
          <RowButton tone="danger" onClick={() => setIsDeleteOpen(true)}>
            계정 삭제
          </RowButton>
        </div>
      </MySection>

      <PasswordChangeModal
        isOpen={isPasswordOpen}
        onClose={() => setIsPasswordOpen(false)}
      />

      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        closeOnBackdrop={false}
        labelledBy={titleId}
        className="flex w-[460px] flex-col gap-4 px-7 py-6"
      >
        <div className="flex items-center justify-between leading-normal">
          <h2 id={titleId} className="text-lg font-bold">
            계정을 삭제할까요?
          </h2>
          <button
            type="button"
            aria-label="닫기"
            onClick={() => setIsDeleteOpen(false)}
            className="-m-2 flex size-9 cursor-pointer items-center justify-center rounded-md text-base text-fg-sub hover:bg-secondary"
          >
            ✕
          </button>
        </div>
        <p className="text-sm leading-normal">
          계정을 삭제하면 모든 팀에서 나가고 되돌릴 수 없습니다.
        </p>
        {!canDelete && (
          <div
            role="alert"
            className="flex gap-2.5 rounded-lg bg-danger-soft px-4 py-3 leading-normal"
          >
            <span aria-hidden="true" className="text-sm font-bold text-danger">
              !
            </span>
            <p className="min-w-0 flex-1 text-[13px]">
              대표 관리자인 팀(
              {ownedTeams.map((team) => team.teamName).join(', ')})이 있습니다.
              대표 관리자를 다른 사람에게 넘긴 뒤 삭제할 수 있습니다.
            </p>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setIsDeleteOpen(false)}
            className="cursor-pointer rounded-lg border border-frame-line bg-surface px-[18px] py-2.5 text-sm leading-normal font-medium"
          >
            취소
          </button>
          <button
            type="button"
            disabled={!canDelete || deleteAccount.isPending}
            onClick={confirmDelete}
            className="cursor-pointer rounded-lg bg-danger-soft px-[18px] py-2.5 text-sm leading-normal font-medium text-danger disabled:cursor-not-allowed disabled:opacity-50"
          >
            계정 삭제
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default AccountTab;
