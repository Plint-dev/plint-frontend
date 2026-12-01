import { useEffect, useRef, useState } from 'react';
import { useBlocker } from 'react-router';

import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useLeaveGuardStore } from '@/store/leaveGuardStore';

import type { UploadLeaveState } from '@/components/document/UploadFlow';

// 받침에 맞춘 조사 (기획서가 · 새 버전이)
const NOUN = {
  기획서: { subject: '기획서가', object: '기획서를', topic: '기획서는' },
  '새 버전': { subject: '새 버전이', object: '새 버전을', topic: '새 버전은' },
} as const;

// 떠날 때 확인 창 문구 (올리기 단계별)
const leaveText = (target: '기획서' | '새 버전') => ({
  draft: {
    title: `올리던 ${NOUN[target].subject} 저장되지 않아요`,
    description: '나가면 고른 파일과 입력한 내용이 사라져요.',
    stay: '계속 올리기',
  },
  renamed: {
    title: '바꾼 프로젝트 이름이 저장되지 않아요',
    description:
      '이름은 기획서를 올릴 때 저장돼요. 나가면 원래 이름으로 남아요.',
    stay: '계속 올리기',
  },
  uploading: {
    title: `${NOUN[target].object} 올리는 중이에요`,
    description:
      '잠시만 기다려 주세요. 지금 나가도 올리기는 끝까지 진행되고, 원문 검토에서 이어서 분석할 수 있어요.',
    stay: '기다리기',
  },
  unanalyzed: {
    title: '아직 AI 분석을 시작하지 않았어요',
    description: `${NOUN[target].topic} 프로젝트에 저장됐어요. 나가도 원문 검토에서 분석을 이어서 시작할 수 있어요.`,
    stay: '계속 확인하기',
  },
});

// 기획서 · 새 버전 올리기에서 올리던 중 · 분석 시작 전에 다른 화면으로 가면 한 번 알림 (TC-2 · TC-10)
// 새로고침 · 닫기는 브라우저 경고. 분석을 시작해 원문 검토로 가는 건 막지 않음
const useUploadLeaveGuard = (target: '기획서' | '새 버전') => {
  const [leaveState, setLeaveState] = useState<UploadLeaveState>('none');
  // 분석 시작 직후 바로 이동하므로 상태 대신 ref로
  const isAnalysisStartedRef = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      leaveState !== 'none' &&
      !isAnalysisStartedRef.current &&
      currentLocation.pathname !== nextLocation.pathname,
  );
  // 상단 바 팀 · 프로젝트 바꾸기도 같은 확인을 받게 잠금을 알림
  const setLocked = useLeaveGuardStore((state) => state.setLocked);
  const pendingAction = useLeaveGuardStore((state) => state.pendingAction);
  const clearPending = useLeaveGuardStore((state) => state.clearPending);
  useEffect(() => {
    setLocked(leaveState !== 'none');
    return () => setLocked(false);
  }, [leaveState, setLocked]);
  useEffect(() => {
    if (leaveState === 'none') return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [leaveState]);

  const text = leaveText(target)[leaveState === 'none' ? 'draft' : leaveState];
  const dialog = (
    <ConfirmDialog
      isOpen={blocker.state === 'blocked' || pendingAction !== null}
      title={text.title}
      description={text.description}
      confirmLabel="나가기"
      cancelLabel={text.stay}
      onConfirm={() => {
        if (pendingAction) {
          // 팀 · 프로젝트를 바꾸고 이동하므로 그 이동은 다시 막지 않음
          isAnalysisStartedRef.current = true;
          clearPending();
          pendingAction();
          return;
        }
        blocker.proceed?.();
      }}
      onCancel={() => {
        clearPending();
        blocker.reset?.();
      }}
    />
  );

  return {
    setLeaveState,
    markAnalysisStarted: () => {
      isAnalysisStartedRef.current = true;
    },
    dialog,
  };
};

export default useUploadLeaveGuard;
