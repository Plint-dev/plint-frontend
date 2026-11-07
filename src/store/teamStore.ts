import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

// 상단 바에서 고른 팀. 새로고침해도 같은 팀으로 열리도록 localStorage에 둠
// 그 팀에서 나가졌거나 다른 계정이면 GET /me의 첫 활성 팀으로 대신 씀
interface TeamState {
  currentTeamId: number | null;
  setCurrentTeamId: (teamId: number) => void;
}

export const useTeamStore = create<TeamState>()(
  persist(
    (set) => ({
      currentTeamId: null,
      setCurrentTeamId: (currentTeamId) => set({ currentTeamId }),
    }),
    {
      name: 'plint.currentTeam',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
