import { useCallback, useEffect, useMemo, useState } from 'react';
import ExtractReview from '@/components/document/ExtractReview';
import UploadForm from '@/components/document/UploadForm';
import Button from '@/components/ui/Button';
import useToast from '@/components/ui/useToast';
import { toExtractChecks } from '@/features/document/extraction';
import { useVersion } from '@/features/document/hooks';
import { getErrorMessage, toApiError } from '@/lib/apiError';
import { MOCK_ANALYZE_DELAY_MS, MOCK_EXTRACT_CHECKS } from '@/mocks/document';

import type {
  ExtractResult,
  TextCheck,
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

// 서버 연동. 새 버전 올리기는 #49 전까지 없음 (목업으로 동작)
export interface UploadServer {
  // 올리기 (DOC-01). 추출 확인에서 다시 올리면 그 버전에 다시 올리기 (DOC-06)
  upload: (
    input: UploadInput,
    versionId: number | null,
  ) => Promise<UploadResult>;
  // 추출 확인 결과 저장 (DOC-05) 뒤 AI 분석 시작 (DOC-07)
  analyze: (versionId: number, extractResult?: ExtractResult) => Promise<void>;
}

// 서버 요청 실패 알림. 권한 없음은 전체 처리(ForbiddenHandler)가 알림
const isForbidden = (error: unknown) =>
  toApiError(error).code === 'COMMON_403_FORBIDDEN';

// TODO: #42 표가 줄글로 풀린 곳은 추출 확인 API(DOC-04)로. 지금은 숫자가 2개 넘게 섞인 긴 줄을 표로 봄
const findTextChecks = (text: string): TextCheck[] =>
  text.split('\n').flatMap((line, lineIndex) => {
    const tokens = line.trim().split(/\s+/);
    const numberCount = tokens.filter((token) => /\d/.test(token)).length;
    return tokens.length >= 6 && numberCount >= 2
      ? [{ id: lineIndex, lineIndex, text: line.trim() }]
      : [];
  });

interface UploadFlowProps {
  // 06a 새 버전 올리기면 버전 · 취소
  newVersion?: { fromLabel: string; toLabel: string; onCancel: () => void };
  server?: UploadServer;
  // AI 분석 요청을 마치면 원문 검토로 이동
  onAnalyzed: () => void;
}

// 올리기 (03a~03d · 06a) → 추출 결과 확인 (03e~03g) → AI 분석
const UploadFlow = ({ newVersion, server, onAnalyzed }: UploadFlowProps) => {
  const { showToast } = useToast();
  const [step, setStep] = useState<'upload' | 'review'>('upload');
  const [mode, setMode] = useState<UploadMode>('pdf');
  const [projectName, setProjectName] = useState('');
  const [file, setFile] = useState<UploadFile | null>(null);
  const [text, setText] = useState('');
  const [shouldPickFile, setShouldPickFile] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  // 서버에 올린 버전. 추출 확인에서 다시 올리면 같은 버전에 올림
  const [versionId, setVersionId] = useState<number | null>(null);
  const versionQuery = useVersion(
    server && step === 'review' && mode === 'pdf' ? versionId : null,
  );

  const textChecks = useMemo(
    () => (mode === 'text' ? findTextChecks(text) : []),
    [mode, text],
  );

  // 새 버전(목업): 일정 시간 뒤 분석 요청을 마친 것으로 봄
  useEffect(() => {
    if (server || !isAnalyzing) return;
    const timer = window.setTimeout(onAnalyzed, MOCK_ANALYZE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [server, isAnalyzing, onAnalyzed]);

  const showError = (error: unknown) => {
    if (isForbidden(error)) return;
    showToast({ type: 'error', message: getErrorMessage(error) });
  };

  // 서버: 분석이 시작되면(작업을 받으면) 원문 검토로. 실패하면 이 화면에 남음
  const analyze = async (
    { analyze: send }: UploadServer,
    targetVersionId: number,
    extractResult?: ExtractResult,
  ) => {
    setIsAnalyzing(true);
    try {
      await send(targetVersionId, extractResult);
      onAnalyzed();
    } catch (error) {
      showError(error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyze = (extractResult: ExtractResult) => {
    if (server && versionId !== null) {
      // 붙여넣은 글의 확인 항목은 화면에서만 찾은 것이라 서버에 보내지 않음
      void analyze(
        server,
        versionId,
        mode === 'pdf' ? extractResult : undefined,
      );
      return;
    }
    setIsAnalyzing(true);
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

  const goNext = (next: ProjectCreateNext) => {
    if (next === 'ANALYZE') setIsAnalyzing(true);
    else setStep('review');
  };

  const handleSubmit = () => {
    if (server) {
      void upload(server);
      return;
    }
    // 새 버전: 붙여넣은 글에 표로 보이는 곳이 없으면 확인 없이 바로 분석
    goNext(
      mode === 'text' && textChecks.length === 0
        ? 'ANALYZE'
        : 'EXTRACTION_CHECK',
    );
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

  if (step === 'review' && mode === 'pdf' && server) {
    if (versionQuery.isPending) {
      return (
        <p role="status" className="py-20 text-center text-sm text-fg-sub">
          옮긴 내용을 불러오는 중이에요…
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
    return mode === 'pdf' ? (
      <ExtractReview
        mode="pdf"
        fileName={file?.name ?? ''}
        originalFileUrl={versionQuery.data?.originalFileUrl ?? null}
        checks={
          versionQuery.data
            ? toExtractChecks(versionQuery.data)
            : MOCK_EXTRACT_CHECKS
        }
        isAnalyzing={isAnalyzing}
        onReupload={handleReupload}
        onAnalyze={handleAnalyze}
      />
    ) : (
      <ExtractReview
        mode="text"
        text={text}
        checks={textChecks}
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
      onSubmit={handleSubmit}
      newVersion={newVersion}
    />
  );
};

export default UploadFlow;
