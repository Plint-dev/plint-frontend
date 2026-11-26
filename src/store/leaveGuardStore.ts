import { create } from 'zustand';

// 화면 이동 말고 상단 바 팀 · 프로젝트 바꾸기처럼 주소 이동 전에 상태가 바뀌는 동작을 막을 때 (TC-10)
// 막는 화면(기획서 · 새 버전 올리기)이 isLocked를 켜고, 바꾸려는 쪽은 request로 확인을 받은 뒤 실행
interface LeaveGuardState {
  isLocked: boolean;
  // 확인 창에서 '나가기'를 누르면 실행할 동작 (없으면 확인 창 닫힘)
  pendingAction: (() => void) | null;
  setLocked: (isLocked: boolean) => void;
  // 잠겨 있으면 확인을 기다리고 false, 아니면 바로 실행하고 true
  request: (action: () => void) => boolean;
  clearPending: () => void;
}

export const useLeaveGuardStore = create<LeaveGuardState>()((set, get) => ({
  isLocked: false,
  pendingAction: null,
  setLocked: (isLocked) => set({ isLocked }),
  request: (action) => {
    if (!get().isLocked) {
      action();
      return true;
    }
    set({ pendingAction: action });
    return false;
  },
  clearPending: () => set({ pendingAction: null }),
}));
