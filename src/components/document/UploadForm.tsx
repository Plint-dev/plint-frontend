import { useEffect, useId, useRef, useState } from 'react';
import type { ChangeEvent, ClipboardEvent, DragEvent } from 'react';

import UploadFileCard from '@/components/document/UploadFileCard';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Input from '@/components/ui/Input';
import PageTop from '@/components/layout/PageTop';
import { cn } from '@/lib/cn';
import { tableHtmlToText } from '@/lib/pasteTable';
import { MAX_FILE_SIZE } from '@/features/document/types';

import type { UploadFile } from '@/components/document/UploadFileCard';

export type UploadMode = 'pdf' | 'text';

interface UploadFormProps {
  mode: UploadMode;
  projectName: string;
  file: UploadFile | null;
  text: string;
  // 추출 확인에서 '파일 다시 올리기'로 돌아오면 파일 선택 창을 바로 엶
  shouldPickFile: boolean;
  // 올리는 중 (글자 추출까지) · 바로 분석하는 중
  isSubmitting: boolean;
  onModeChange: (mode: UploadMode) => void;
  onProjectNameChange: (name: string) => void;
  onFileChange: (file: UploadFile | null) => void;
  onTextChange: (text: string) => void;
  onPickFileHandled: () => void;
  onSubmit: () => void;
  // 06a 새 버전 올리기: 프로젝트 이름 대신 버전을 보여 주고 취소 버튼을 둠
  newVersion?: { fromLabel: string; toLabel: string; onCancel: () => void };
  // 기획서 없이 만든 프로젝트에 올리면 이름 칸 대신 그 프로젝트 이름을 보여 줌
  targetProjectName?: string;
  // 기획서 없이 이름만으로 프로젝트 만들기. 없으면 '나중에 올리기'를 숨김
  createLater?: { isPending: boolean; onCreate: () => void };
  // 같은 이름의 프로젝트가 있으면 이름 칸 아래에 알리고 올리지 않음 (TC-18)
  isNameTaken?: boolean;
}

const LABEL_CLASS = 'text-[13px] font-medium text-fg-sub';

// PDF는 파일 맨 앞이 '%PDF-'로 시작함. 확장자만 바꾼 파일을 거르기 위해 내용을 확인
const PDF_SIGNATURE = '%PDF-';

const getFileStatus = async (file: File): Promise<UploadFile['status']> => {
  if (!file.name.toLowerCase().endsWith('.pdf')) return 'NOT_PDF';
  let head: string;
  try {
    head = await file.slice(0, PDF_SIGNATURE.length).text();
  } catch {
    // 고른 뒤 파일이 지워졌거나 권한이 없어 읽지 못한 경우
    return 'READ_FAILED';
  }
  if (head !== PDF_SIGNATURE) return 'NOT_PDF';
  if (file.size > MAX_FILE_SIZE) return 'TOO_LARGE';
  return 'READY';
};

// 03a 기획서 올리기 · 03b 파일 고른 뒤 · 03c 실패 · 03d 텍스트 붙여넣기
const UploadForm = ({
  mode,
  projectName,
  file,
  text,
  shouldPickFile,
  isSubmitting,
  onModeChange,
  onProjectNameChange,
  onFileChange,
  onTextChange,
  onPickFileHandled,
  onSubmit,
  newVersion,
  targetProjectName,
  createLater,
  isNameTaken = false,
}: UploadFormProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  // 마지막으로 고른 파일 번호. 확인이 늦게 끝난 이전 파일 결과는 버림
  const selectionRef = useRef(0);
  const nameId = useId();
  const textId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const [isClearTextOpen, setIsClearTextOpen] = useState(false);
  const [isLaterOpen, setIsLaterOpen] = useState(false);
  // 이름 없이 '나중에 올리기'를 눌렀는지 (이름을 쓰면 안내가 사라짐)
  const [isNameRequired, setIsNameRequired] = useState(false);

  useEffect(() => {
    if (!shouldPickFile) return;
    fileInputRef.current?.click();
    onPickFileHandled();
  }, [shouldPickFile, onPickFileHandled]);

  useEffect(() => {
    if (mode === 'text') textareaRef.current?.focus();
  }, [mode]);

  const selectFile = async (selected: File) => {
    const selectionId = ++selectionRef.current;
    // 확인이 끝날 때까지 이전 파일로 검토를 시작하지 못하게 바로 '읽는 중'으로 바꿈
    onFileChange({
      name: selected.name,
      size: selected.size,
      status: 'CHECKING',
    });
    const status = await getFileStatus(selected);
    if (selectionId !== selectionRef.current) return;
    onFileChange({
      name: selected.name,
      size: selected.size,
      status,
      raw: selected,
    });
    // 프로젝트 이름이 비어 있으면 확장자를 뺀 파일 이름으로 채움
    if (status === 'READY' && !projectName.trim()) {
      onProjectNameChange(selected.name.replace(/\.pdf$/i, ''));
    }
  };

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    if (selected) void selectFile(selected);
    // 같은 파일을 다시 골라도 change가 일어나도록 비움
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped) void selectFile(dropped);
  };

  const handleTextChange = (value: string) => {
    onTextChange(value);
    // 프로젝트 이름이 비어 있으면 첫 줄로 채움
    if (!projectName.trim()) {
      const firstLine = value.split('\n').find((line) => line.trim());
      if (firstLine) onProjectNameChange(firstLine.trim());
    }
  };

  // 표를 복사해 붙이면 행마다 '키: 값'(3칸 이상은 ' | ')으로 바꿔 커서 자리에 넣음. 표가 없으면 기본 붙여넣기
  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const converted = tableHtmlToText(event.clipboardData.getData('text/html'));
    if (converted === null) return;
    event.preventDefault();
    const target = event.currentTarget;
    const start = target.selectionStart;
    const end = target.selectionEnd;
    handleTextChange(text.slice(0, start) + converted + text.slice(end));
    const caret = start + converted.length;
    requestAnimationFrame(() => {
      textareaRef.current?.setSelectionRange(caret, caret);
    });
  };

  const switchToPdf = () => {
    if (text.trim()) {
      setIsClearTextOpen(true);
      return;
    }
    onModeChange('pdf');
  };

  // 새 버전 · 기획서 없이 만든 프로젝트는 이미 있는 프로젝트라 이름을 받지 않음
  const isNameValid =
    Boolean(newVersion) ||
    targetProjectName !== undefined ||
    (Boolean(projectName.trim()) && !isNameTaken);
  const canSubmit =
    isNameValid &&
    (mode === 'pdf' ? file?.status === 'READY' : Boolean(text.trim()));

  // 이름이 비었거나 이미 있으면 이름 칸으로. 고른 파일 · 쓴 글은 저장되지 않으므로 있으면 한 번 확인
  const handleCreateLater = () => {
    if (!isNameValid) {
      setIsNameRequired(!projectName.trim());
      nameInputRef.current?.focus();
      return;
    }
    if (file !== null || text.trim()) {
      setIsLaterOpen(true);
      return;
    }
    createLater?.onCreate();
  };

  return (
    <div className="flex flex-col gap-5">
      <PageTop>
        <div className="flex flex-col gap-0.5 leading-normal">
          <h1 className="text-[26px] font-semibold tracking-[-0.02em]">
            {newVersion ? '새 버전 올리기' : '기획서 올리기'}
          </h1>
          {!newVersion && (
            <p className="text-[13px] text-fg-sub">
              {mode === 'pdf'
                ? '기획서를 올리면 AI가 바로 검토해요.'
                : '기획서를 붙여넣으면 AI가 바로 검토해요.'}
            </p>
          )}
        </div>
      </PageTop>

      <div className="flex flex-col gap-7">
        {newVersion ? (
          <div className="flex flex-col gap-2">
            <p className={LABEL_CLASS}>버전</p>
            <p className="flex w-fit items-center gap-2.5 rounded-lg bg-subtle px-3.5 py-2.5 text-sm leading-normal">
              <span className="text-fg-sub">{newVersion.fromLabel}</span>
              <span aria-hidden="true" className="text-fg-muted">
                →
              </span>
              <span className="font-semibold">{newVersion.toLabel}</span>
            </p>
          </div>
        ) : targetProjectName !== undefined ? (
          <div className="flex flex-col gap-2">
            <p className={LABEL_CLASS}>프로젝트</p>
            <p className="w-fit max-w-full rounded-lg bg-subtle px-3.5 py-2.5 text-sm leading-normal font-semibold break-words">
              {targetProjectName}
            </p>
          </div>
        ) : (
          <div className="flex w-[480px] max-w-full flex-col gap-2">
            <label htmlFor={nameId} className={LABEL_CLASS}>
              프로젝트 이름
            </label>
            <Input
              ref={nameInputRef}
              id={nameId}
              required
              placeholder={
                mode === 'pdf'
                  ? 'PDF를 올리면 기획서 제목으로 채워져요'
                  : '붙여넣은 글의 첫 줄로 채워져요'
              }
              value={projectName}
              error={
                isNameTaken
                  ? '이미 있는 프로젝트 이름이에요.'
                  : isNameRequired && !projectName.trim()
                    ? '프로젝트 이름을 써 주세요.'
                    : undefined
              }
              onChange={(event) => {
                setIsNameRequired(false);
                onProjectNameChange(event.target.value);
              }}
            />
          </div>
        )}

        {mode === 'pdf' ? (
          <div className="flex flex-col gap-2">
            <p className={LABEL_CLASS}>기획서 파일</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={handleFileInput}
            />
            {file ? (
              <UploadFileCard
                file={file}
                onPickFile={() => fileInputRef.current?.click()}
                onDelete={() => {
                  selectionRef.current += 1;
                  onFileChange(null);
                }}
                onPasteText={() => onModeChange('text')}
              />
            ) : (
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={cn(
                  'flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-14 leading-normal',
                  isDragging
                    ? 'border-primary bg-primary-soft'
                    : 'border-border-strong bg-surface',
                )}
              >
                <p className="text-sm font-medium">
                  PDF 파일을 여기에 끌어다 놓으세요
                </p>
                <p className="text-xs text-fg-sub">
                  글자를 선택할 수 있는 PDF만 가능해요. 스캔한 PDF는 지원하지
                  않아요.
                </p>
                <Button
                  variant="secondary"
                  size="lg"
                  className="my-1"
                  onClick={() => fileInputRef.current?.click()}
                >
                  파일 선택
                </Button>
                <Button
                  variant="text"
                  size="xs"
                  className="text-[13px]"
                  onClick={() => onModeChange('text')}
                >
                  또는 텍스트 붙여넣기
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <label htmlFor={textId} className={LABEL_CLASS}>
              기획서 내용
            </label>
            <div className="flex flex-col gap-3 rounded-xl border-[1.5px] border-border-strong bg-surface px-6 pt-5 pb-4 focus-within:border-primary">
              <textarea
                ref={textareaRef}
                id={textId}
                value={text}
                onChange={(event) => handleTextChange(event.target.value)}
                onPaste={handlePaste}
                placeholder="기획서 내용을 붙여넣어 주세요"
                className="h-60 w-full resize-none text-sm leading-[23px] outline-none placeholder:text-fg-muted"
              />
              <p className="self-end text-xs text-fg-muted">
                {text.length.toLocaleString()}자
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-5">
        {mode === 'text' && (
          <Button
            variant="text"
            size="xs"
            className="text-[13px]"
            onClick={switchToPdf}
          >
            PDF로 올리기
          </Button>
        )}
        {newVersion && (
          <button
            type="button"
            onClick={newVersion.onCancel}
            className="cursor-pointer text-[13px] leading-normal font-medium text-fg-sub hover:text-fg"
          >
            취소
          </button>
        )}
        {createLater && (
          <button
            type="button"
            disabled={isSubmitting || createLater.isPending}
            onClick={handleCreateLater}
            className="cursor-pointer text-[13px] leading-normal font-medium text-fg-sub hover:text-fg disabled:cursor-not-allowed disabled:text-fg-disabled"
          >
            {createLater.isPending ? '만드는 중…' : '나중에 올리기'}
          </button>
        )}
        <Button
          size="lg"
          className="px-6"
          disabled={!canSubmit || createLater?.isPending}
          isLoading={isSubmitting}
          onClick={onSubmit}
        >
          검토 시작
        </Button>
      </div>

      <ConfirmDialog
        isOpen={isLaterOpen}
        title="기획서 없이 프로젝트를 만들까요?"
        description="고른 파일과 입력한 내용은 저장되지 않아요. 기획서는 나중에 다시 올릴 수 있어요."
        confirmLabel="프로젝트 만들기"
        cancelLabel="계속 올리기"
        onConfirm={() => {
          setIsLaterOpen(false);
          createLater?.onCreate();
        }}
        onCancel={() => setIsLaterOpen(false)}
      />

      <ConfirmDialog
        isOpen={isClearTextOpen}
        type="danger"
        title="PDF로 올릴까요?"
        description="작성하던 기획서를 삭제합니다."
        confirmLabel="삭제하고 PDF로 올리기"
        onConfirm={() => {
          setIsClearTextOpen(false);
          onTextChange('');
          onModeChange('pdf');
        }}
        onCancel={() => setIsClearTextOpen(false)}
      />
    </div>
  );
};

export default UploadForm;
