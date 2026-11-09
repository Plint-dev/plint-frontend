import { useCallback, useEffect, useMemo, useState } from 'react';
import ExtractReview from '@/components/document/ExtractReview';
import UploadForm from '@/components/document/UploadForm';
import useToast from '@/components/ui/useToast';
import { getErrorMessage, toApiError } from '@/lib/apiError';
import { MOCK_ANALYZE_DELAY_MS, MOCK_EXTRACT_CHECKS } from '@/mocks/document';

import type { TextCheck } from '@/components/document/ExtractReview';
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
  // 올리기 (DOC-01). 다음 화면(추출 확인 · 바로 분석)을 돌려줌
  // TODO: #49 새 버전 올리기 API 연결 전까지 새 버전은 넘기지 않고 화면에서 판단
  onUpload?: (input: UploadInput) => Promise<ProjectCreateNext>;
  // AI 분석 요청을 마치면 원문 검토로 이동
  onAnalyzed: () => void;
}

// 올리기 (03a~03d · 06a) → 추출 결과 확인 (03e~03g) → AI 분석
const UploadFlow = ({ newVersion, onUpload, onAnalyzed }: UploadFlowProps) => {
  const { showToast } = useToast();
  const [step, setStep] = useState<'upload' | 'review'>('upload');
  const [mode, setMode] = useState<UploadMode>('pdf');
  const [projectName, setProjectName] = useState('');
  const [file, setFile] = useState<UploadFile | null>(null);
  const [text, setText] = useState('');
  const [shouldPickFile, setShouldPickFile] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const textChecks = useMemo(
    () => (mode === 'text' ? findTextChecks(text) : []),
    [mode, text],
  );

  // TODO: #42 AI 분석 요청 API(DOC-07) 연결. 분석은 서버에서 계속되고 원문 검토(04)로 이동
  useEffect(() => {
    if (!isAnalyzing) return;
    const timer = window.setTimeout(onAnalyzed, MOCK_ANALYZE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [isAnalyzing, onAnalyzed]);

  const goNext = (next: ProjectCreateNext) => {
    if (next === 'ANALYZE') setIsAnalyzing(true);
    else setStep('review');
  };

  const upload = async (send: NonNullable<typeof onUpload>) => {
    setIsUploading(true);
    try {
      goNext(
        await send(
          mode === 'pdf'
            ? { name: projectName.trim(), file: file?.raw }
            : { name: projectName.trim(), text },
        ),
      );
    } catch (error) {
      const { code } = toApiError(error);
      const status = FILE_ERROR_STATUS[code];
      if (mode === 'pdf' && file && status) {
        setFile({ ...file, status });
        return;
      }
      // 권한 없음은 전체 처리(ForbiddenHandler)가 알림
      if (code === 'COMMON_403_FORBIDDEN') return;
      showToast({ type: 'error', message: getErrorMessage(error) });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = () => {
    if (onUpload) {
      void upload(onUpload);
      return;
    }
    // 새 버전: 붙여넣은 글에 표로 보이는 곳이 없으면 확인 없이 바로 분석
    goNext(
      mode === 'text' && textChecks.length === 0
        ? 'ANALYZE'
        : 'EXTRACTION_CHECK',
    );
  };

  // TODO: #42 만든 뒤 다시 올리기는 파일 다시 올리기 API(DOC-06)로. 지금은 다시 올리면 프로젝트가 새로 생김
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
    return mode === 'pdf' ? (
      <ExtractReview
        mode="pdf"
        fileName={file?.name ?? ''}
        pageCount={file?.pageCount ?? 0}
        checks={MOCK_EXTRACT_CHECKS}
        isAnalyzing={isAnalyzing}
        onReupload={handleReupload}
        onAnalyze={() => setIsAnalyzing(true)}
      />
    ) : (
      <ExtractReview
        mode="text"
        text={text}
        checks={textChecks}
        isAnalyzing={isAnalyzing}
        onReupload={handleReupload}
        onAnalyze={() => setIsAnalyzing(true)}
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
