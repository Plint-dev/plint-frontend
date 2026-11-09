import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

// 프로젝트별로 진행 중인 AI 분석 작업. 화면을 떠났다 돌아와도 원문 검토에서 이어서 보여 줌
// 서버가 진행 중인 작업 ID를 따로 알려 주지 않아서 시작할 때 받은 jobId를 기억해 둠
export interface AnalysisJob {
  versionId: number;
  jobId: number;
}

interface AnalysisState {
  jobs: Record<number, AnalysisJob>;
  setJob: (projectId: number, job: AnalysisJob) => void;
  clearJob: (projectId: number) => void;
  // 로그아웃 · 다른 계정으로 로그인할 때 이전 계정의 작업을 비움
  clearAll: () => void;
}

export const useAnalysisStore = create<AnalysisState>()(
  persist(
    (set) => ({
      jobs: {},
      clearAll: () => set({ jobs: {} }),
      setJob: (projectId, job) =>
        set((state) => ({ jobs: { ...state.jobs, [projectId]: job } })),
      clearJob: (projectId) =>
        set((state) => ({
          jobs: Object.fromEntries(
            Object.entries(state.jobs).filter(
              ([id]) => Number(id) !== projectId,
            ),
          ),
        })),
    }),
    {
      name: 'plint.analysisJobs',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
