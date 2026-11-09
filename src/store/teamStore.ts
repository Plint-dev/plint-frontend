import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

// 상단 바에서 고른 팀 · 프로젝트. 새로고침해도 같은 곳으로 열리도록 localStorage에 둠
// 그 팀에서 나가졌으면 GET /me의 첫 활성 팀으로, 프로젝트는 목록의 첫 프로젝트로 대신 씀
interface TeamState {
  currentTeamId: number | null;
  currentProjectId: number | null;
  // 팀을 바꾸면 고른 프로젝트는 비움 (그 팀의 첫 프로젝트로)
  setCurrentTeamId: (teamId: number) => void;
  setCurrentProjectId: (projectId: number) => void;
  // 다른 계정으로 로그인할 때 이전 계정이 고른 팀 · 프로젝트를 비움
  clearCurrentTeam: () => void;
}

export const useTeamStore = create<TeamState>()(
  persist(
    (set) => ({
      currentTeamId: null,
      currentProjectId: null,
      setCurrentTeamId: (currentTeamId) =>
        set((state) =>
          state.currentTeamId === currentTeamId
            ? state
            : { currentTeamId, currentProjectId: null },
        ),
      setCurrentProjectId: (currentProjectId) => set({ currentProjectId }),
      clearCurrentTeam: () =>
        set({ currentTeamId: null, currentProjectId: null }),
    }),
    {
      name: 'plint.currentTeam',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
