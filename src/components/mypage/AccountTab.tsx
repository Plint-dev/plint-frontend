import { useId, useState } from 'react';

import {
  InfoList,
  InfoRow,
  MySection,
  RowButton,
} from '@/components/mypage/MySection';
import Modal from '@/components/ui/Modal';
import useToast from '@/components/ui/useToast';
import { MOCK_LOGIN_DEVICES } from '@/mocks/mypage';

import type { LoginMethod, MeTeam } from '@/features/auth/types';

interface AccountTabProps {
  email: string;
  loginMethods: LoginMethod[];
  teams: MeTeam[];
  onLogout: () => void;
}

// 20c 마이페이지 · 계정 (로그인 · 로그인 기기 · 계정 삭제) + 20d 삭제 확인 창
const AccountTab = ({
  email,
  loginMethods,
  teams,
  onLogout,
}: AccountTabProps) => {
  const { showToast } = useToast();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const titleId = useId();
  const ownedTeams = teams.filter((team) => team.isOwner);
  const canDelete = ownedTeams.length === 0;
  const currentDevice = MOCK_LOGIN_DEVICES.find((device) => device.isCurrent);
  const otherDevices = MOCK_LOGIN_DEVICES.filter((device) => !device.isCurrent);

  return (
    <div className="flex flex-col gap-9">
      <MySection title="로그인">
        <InfoList>
          <InfoRow label="이메일">
            <p className="truncate">{email}</p>
            <p className="shrink-0 text-xs text-fg-sub">· 바꿀 수 없어요</p>
          </InfoRow>
          <InfoRow label="로그인 방식">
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

      {/* TODO: 로그인 기기 API 연결 전까지 목 데이터 */}
      <MySection title="로그인 기기">
        <InfoList>
          {currentDevice && (
            <InfoRow
              label="이 기기"
              action={<RowButton onClick={onLogout}>로그아웃</RowButton>}
            >
              <span
                aria-hidden="true"
                className="size-[7px] shrink-0 rounded-full bg-success"
              />
              <p className="truncate">{currentDevice.name}</p>
            </InfoRow>
          )}
          {otherDevices.length > 0 && (
            <InfoRow
              label="다른 기기"
              action={
                <RowButton onClick={onLogout}>모든 기기에서 로그아웃</RowButton>
              }
            >
              <p className="truncate">
                {otherDevices
                  .map((device) =>
                    device.lastSeen
                      ? `${device.name} · 마지막 접속 ${device.lastSeen}`
                      : device.name,
                  )
                  .join(', ')}
              </p>
            </InfoRow>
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
            disabled={!canDelete}
            onClick={() => {
              // TODO: 계정 삭제 API 연결
              setIsDeleteOpen(false);
              showToast({
                type: 'error',
                message: '계정 삭제는 아직 준비 중이에요',
              });
            }}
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
