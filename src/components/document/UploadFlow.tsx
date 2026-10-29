import { useCallback, useEffect, useMemo, useState } from 'react';
import ExtractReview from '@/components/document/ExtractReview';
import UploadForm from '@/components/document/UploadForm';
import { MOCK_ANALYZE_DELAY_MS, MOCK_EXTRACT_CHECKS } from '@/mocks/document';

import type { TextCheck } from '@/components/document/ExtractReview';
import type { UploadFile } from '@/components/document/UploadFileCard';
import type { UploadMode } from '@/components/document/UploadForm';

// TODO: 표가 줄글로 풀린 곳은 추출 API가 판단. 지금은 숫자가 2개 넘게 섞인 긴 줄을 표로 봄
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
  // AI 분석 요청을 마치면 원문 검토로 이동
  onAnalyzed: () => void;
}

// 올리기 (03a~03d · 06a) → 추출 결과 확인 (03e~03g) → AI 분석
const UploadFlow = ({ newVersion, onAnalyzed }: UploadFlowProps) => {
  const [step, setStep] = useState<'upload' | 'review'>('upload');
  const [mode, setMode] = useState<UploadMode>('pdf');
  const [projectName, setProjectName] = useState('');
  const [file, setFile] = useState<UploadFile | null>(null);
  const [text, setText] = useState('');
  const [shouldPickFile, setShouldPickFile] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const textChecks = useMemo(
    () => (mode === 'text' ? findTextChecks(text) : []),
    [mode, text],
  );

  // TODO: AI 분석 요청 API 연결. 분석은 서버에서 계속되고 원문 검토(04)로 이동
  useEffect(() => {
    if (!isAnalyzing) return;
    const timer = window.setTimeout(onAnalyzed, MOCK_ANALYZE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [isAnalyzing, onAnalyzed]);

  // 붙여넣은 글에 표로 보이는 곳이 없으면 확인 없이 바로 분석
  const handleSubmit = () => {
    if (mode === 'text' && textChecks.length === 0) {
      setIsAnalyzing(true);
      return;
    }
    setStep('review');
  };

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
      isSubmitting={isAnalyzing}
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
