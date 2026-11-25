import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

// 팀 규칙을 저장한 뒤 도는 재검사. 끝날 때까지 화면 전체를 잠금 (새로고침해도 이어서)
export interface RuleRecheckLock {
  teamId: number;
  jobIds: number[];
  // 저장하면서 닫은 위반 이슈 수 (결과에 같이 보여 줌)
  closedIssues: number;
}

interface RuleRecheckState {
  lock: RuleRecheckLock | null;
  start: (lock: RuleRecheckLock) => void;
  // 실패한 작업을 다시 시도하면 새 작업으로 바꿔 따라감
  replaceJob: (oldJobId: number, newJobId: number) => void;
  clear: () => void;
}

export const useRuleRecheckStore = create<RuleRecheckState>()(
  persist(
    (set) => ({
      lock: null,
      start: (lock) => set({ lock }),
      replaceJob: (oldJobId, newJobId) =>
        set((state) =>
          state.lock
            ? {
                lock: {
                  ...state.lock,
                  jobIds: state.lock.jobIds.map((id) =>
                    id === oldJobId ? newJobId : id,
                  ),
                },
              }
            : state,
        ),
      clear: () => set({ lock: null }),
    }),
    {
      name: 'plint.ruleRecheck',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
