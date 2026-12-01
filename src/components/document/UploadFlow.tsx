import { useCallback, useEffect, useState } from 'react';
import ExtractReview from '@/components/document/ExtractReview';
import UploadForm from '@/components/document/UploadForm';
import Button from '@/components/ui/Button';
import useToast from '@/components/ui/useToast';
import { toExtractChecks } from '@/features/document/extraction';
import { documentApi } from '@/features/document/api';
import { useVersion } from '@/features/document/hooks';
import { getErrorMessage, toApiError } from '@/lib/apiError';

import type {
  AnalyzeOutcome,
  ExtractResult,
} from '@/components/document/ExtractReview';
import type {
  UploadFile,
  UploadFileStatus,
} from '@/components/document/UploadFileCard';
import type { UploadMode } from '@/components/document/UploadForm';
import type { ProjectCreateNext } from '@/features/document/types';

// 올릴 때 서버가 거른 PDF는 파일 카드에 실패로 보여 줌 (03c)
const FILE_ERROR_STATUS: Partial<Record<string, UploadFileStatus>> = {
  FILE_415_NOT_PDF: 'NOT_PDF',
  FILE_413_TOO_LARGE: 'TOO_LARGE',
  DOC_422_PDF_NO_TEXT: 'SCANNED',
  DOC_422_PDF_ENCRYPTED: 'ENCRYPTED',
};

export interface UploadInput {
  name: string;
  file?: File;
  text?: string;
}

export interface UploadResult {
  versionId: number;
  next: ProjectCreateNext;
}

// 서버 연동
export interface UploadServer {
  // 올리기 (DOC-01 · 새 버전은 DOC-02). 추출 확인에서 다시 올리면 그 버전에 다시 올리기 (DOC-06)
  upload: (
    input: UploadInput,
    versionId: number | null,
  ) => Promise<UploadResult>;
  // 추출 확인 결과 저장 (DOC-05) 뒤 AI 분석 시작 (DOC-07)
  analyze: (versionId: number, extractResult?: ExtractResult) => Promise<void>;
}

// 처리 안 한 표가 남아 분석을 막음 (force여도). TODO: 백엔드가 코드를 확정하면 맞춤 (예정 이름)
const TABLE_CHECK_PENDING_CODE = 'DOC_409_TABLE_CHECK_PENDING';

// 서버 요청 실패 알림. 권한 없음은 전체 처리(ForbiddenHandler)가 알림
const isForbidden = (error: unknown) =>
  toApiError(error).code === 'COMMON_403_FORBIDDEN';

interface UploadFlowProps {
  // 06a 새 버전 올리기면 버전 · 취소
  newVersion?: { fromLabel: string; toLabel: string; onCancel: () => void };
  // 기획서 없이 만든 프로젝트에 첫 기획서를 올리면 그 프로젝트의 저장된 이름.
  // 이름 칸에 채워 두고, 고치면 올릴 때 저장함
  targetProjectName?: string;
  // 새 프로젝트를 올릴 때만: 기획서 없이 이름만으로 만들기 (나중에 올리기)
  createLater?: { isPending: boolean; onCreate: (name: string) => void };
  server: UploadServer;
  // AI 분석 요청을 마치면 원문 검토로 이동
  onAnalyzed: () => void;
  // 같은 팀에 같은 이름의 프로젝트가 있는지 (TC-18). 있으면 이름 칸에서 막음
  isNameTaken?: (name: string) => boolean;
  // 올려 두고 분석을 시작하지 않은 버전의 추출 확인을 이어서 할 때 (원문 검토 '추출 확인 이어서 하기')
  resumeVersionId?: number;
  // 떠날 때 안내할 상태 (TC-2 · TC-10). 화면이 확인 창을 띄움
  onLeaveStateChange?: (state: UploadLeaveState) => void;
}

// none: 안내 없음 · draft: 파일 · 글을 골랐는데 아직 안 올림 · uploading: 올리는 중
// unanalyzed: 올려서 프로젝트가 생겼는데 분석 시작 전
// renamed: 이미 있는 프로젝트의 이름만 고치고 아직 저장하지 않음
export type UploadLeaveState =
  'none' | 'draft' | 'renamed' | 'uploading' | 'unanalyzed';

// 올리기 (03a~03d · 06a) → 추출 결과 확인 (03e~03g) → AI 분석
const UploadFlow = ({
  newVersion,
  targetProjectName,
  createLater,
  server,
  onAnalyzed,
  isNameTaken,
  resumeVersionId,
  onLeaveStateChange,
}: UploadFlowProps) => {
  const { showToast } = useToast();
  const [step, setStep] = useState<'upload' | 'review'>(
    resumeVersionId === undefined ? 'upload' : 'review',
  );
  const [mode, setMode] = useState<UploadMode>('pdf');
  const [projectName, setProjectName] = useState(targetProjectName ?? '');
  const [file, setFile] = useState<UploadFile | null>(null);
  const [text, setText] = useState('');
  const [shouldPickFile, setShouldPickFile] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  // 분석 요청을 서버가 받았는지 (받은 뒤엔 떠나도 분석이 계속됨)
  const [isAnalysisStarted, setIsAnalysisStarted] = useState(false);
  // 서버에 올린 버전. 추출 확인에서 다시 올리면 같은 버전에 올림
  const [versionId, setVersionId] = useState<number | null>(
    resumeVersionId ?? null,
  );
  // 추출 확인 항목 (DOC-04). 붙여넣은 글도 서버가 표 구간을 찾아 줌
  const versionQuery = useVersion(step === 'review' ? versionId : null);
  // 분석에서 빼기 · 되돌리기를 저장하는 중인 항목
  const [busyCheckId, setBusyCheckId] = useState<number | null>(null);

  const leaveState: UploadLeaveState = isAnalysisStarted
    ? 'none'
    : versionId !== null
      ? 'unanalyzed'
      : isUploading
        ? 'uploading'
        : file !== null || text.trim() !== ''
          ? 'draft'
          : targetProjectName !== undefined &&
              projectName.trim() !== targetProjectName
            ? 'renamed'
            : 'none';
  useEffect(() => {
    onLeaveStateChange?.(leaveState);
  }, [leaveState, onLeaveStateChange]);

  const showError = (error: unknown) => {
    if (isForbidden(error)) return;
    showToast({ type: 'error', message: getErrorMessage(error) });
  };

  // 서버: 분석이 시작되면(작업을 받으면) 원문 검토로. 실패하면 이 화면에 남음
  const analyze = async (
    { analyze: send }: UploadServer,
    targetVersionId: number,
    extractResult?: ExtractResult,
  ): Promise<AnalyzeOutcome> => {
    setIsAnalyzing(true);
    try {
      await send(targetVersionId, extractResult);
      setIsAnalysisStarted(true);
      onAnalyzed();
    } catch (error) {
      // 서버 기준 아직 처리 안 한 표가 있음 → 항목을 다시 받고 그 표로 이동 (화면이 안내)
      if (toApiError(error).code === TABLE_CHECK_PENDING_CODE) {
        const { data } = await versionQuery.refetch();
        showToast({
          type: 'error',
          message: '표로 보이는 구간을 확인해 주세요',
        });
        return {
          pendingTableIds: (data?.extractionChecks ?? [])
            .filter(
              (check) => check.kind === 'TABLE' && check.status === 'PENDING',
            )
            .map((check) => check.index),
        };
      }
      showError(error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 확인 · 고친 결과는 분석 시작 때 DOC-05로 저장 (PDF · 붙여넣기 같음)
  const handleAnalyze = async (
    extractResult: ExtractResult,
  ): Promise<AnalyzeOutcome> => {
    if (versionId === null) return;
    return analyze(server, versionId, extractResult);
  };

  // 분석에서 빼기(EXCLUDE) · 되돌리기(INCLUDE)는 바로 저장하고 항목을 다시 받음
  const changeExclusion = async (
    index: number,
    action: 'EXCLUDE' | 'INCLUDE',
  ) => {
    if (versionId === null) return;
    setBusyCheckId(index);
    try {
      await documentApi.editVersion(versionId, {
        checks: [{ index, action }],
      });
      await versionQuery.refetch();
    } catch (error) {
      showError(error);
    } finally {
      setBusyCheckId(null);
    }
  };

  const upload = async (target: UploadServer) => {
    setIsUploading(true);
    try {
      const result = await target.upload(
        mode === 'pdf'
          ? { name: projectName.trim(), file: file?.raw }
          : { name: projectName.trim(), text },
        versionId,
      );
      setVersionId(result.versionId);
      if (result.next === 'ANALYZE') {
        await analyze(target, result.versionId);
      } else {
        setStep('review');
      }
    } catch (error) {
      const status = FILE_ERROR_STATUS[toApiError(error).code];
      if (mode === 'pdf' && file && status) {
        setFile({ ...file, status });
        return;
      }
      showError(error);
    } finally {
      setIsUploading(false);
    }
  };

  // 처음 올리기 전에만 (올린 뒤엔 방금 만든 프로젝트라 같은 이름이 당연함)
  const isProjectNameTaken =
    // 이미 있는 프로젝트는 다시 올릴 때도 이름을 저장하므로 확인 (자기 이름은 화면이 뺌)
    (versionId === null || targetProjectName !== undefined) &&
    !newVersion &&
    // 나중에 올리기로 방금 만든 프로젝트가 같은 이름으로 잡히지 않게
    !createLater?.isPending &&
    Boolean(projectName.trim()) &&
    (isNameTaken?.(projectName) ?? false);

  const handleSubmit = async () => {
    if (isProjectNameTaken) return;
    await upload(server);
  };

  // 서버에 올린 뒤면 다음 올리기는 같은 버전에 다시 올리기 (DOC-06)
  const handleReupload = () => {
    // 분석 요청 중이면 취소해서 원문 검토로 넘어가지 않게 함
    setIsAnalyzing(false);
    setStep('upload');
    if (mode === 'pdf') {
      setFile(null);
      setShouldPickFile(true);
    }
  };

  const handlePickFileHandled = useCallback(() => setShouldPickFile(false), []);

  if (step === 'review') {
    if (versionQuery.isPending) {
      return (
        <p role="status" className="py-20 text-center text-sm text-fg-sub">
          {resumeVersionId !== undefined
            ? '내용을 불러오는 중이에요…'
            : mode === 'pdf'
              ? '인식한 내용을 불러오는 중이에요…'
              : '붙여넣은 내용을 불러오는 중이에요…'}
        </p>
      );
    }
    if (versionQuery.isError) {
      return (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <p className="text-sm text-fg-sub">
            {getErrorMessage(versionQuery.error)}
          </p>
          <Button variant="outline" onClick={() => void versionQuery.refetch()}>
            다시 시도
          </Button>
        </div>
      );
    }
  }

  if (step === 'review') {
    // 이어서 하면 고른 방식이 없어 버전 원본으로 (PDF 링크가 있으면 PDF)
    const reviewMode =
      resumeVersionId !== undefined && versionId === resumeVersionId
        ? versionQuery.data?.originalFileUrl
          ? 'pdf'
          : 'text'
        : mode;
    return reviewMode === 'pdf' ? (
      <ExtractReview
        mode="pdf"
        fileName={file?.name ?? ''}
        originalFileUrl={versionQuery.data?.originalFileUrl ?? null}
        checks={versionQuery.data ? toExtractChecks(versionQuery.data) : []}
        isAnalyzing={isAnalyzing}
        onReupload={handleReupload}
        onAnalyze={handleAnalyze}
      />
    ) : (
      <ExtractReview
        mode="text"
        content={versionQuery.data?.content ?? { type: 'doc', content: [] }}
        checks={versionQuery.data ? toExtractChecks(versionQuery.data) : []}
        busyCheckId={busyCheckId}
        onExclude={(index) => void changeExclusion(index, 'EXCLUDE')}
        onInclude={(index) => void changeExclusion(index, 'INCLUDE')}
        isAnalyzing={isAnalyzing}
        onReupload={handleReupload}
        onAnalyze={handleAnalyze}
      />
    );
  }

  return (
    <UploadForm
      mode={mode}
      projectName={projectName}
      file={file}
      text={text}
      shouldPickFile={shouldPickFile}
      isSubmitting={isUploading || isAnalyzing}
      onModeChange={setMode}
      onProjectNameChange={setProjectName}
      onFileChange={setFile}
      onTextChange={setText}
      onPickFileHandled={handlePickFileHandled}
      onSubmit={() => void handleSubmit()}
      newVersion={newVersion}
      // 한 번 올린 뒤 다시 올리기면 프로젝트가 이미 있어서 숨김
      createLater={
        createLater && versionId === null
          ? {
              isPending: createLater.isPending,
              onCreate: () => createLater.onCreate(projectName.trim()),
            }
          : undefined
      }
      isNameTaken={isProjectNameTaken}
    />
  );
};

export default UploadFlow;
