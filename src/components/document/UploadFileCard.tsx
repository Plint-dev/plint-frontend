import Button from '@/components/ui/Button';
import { cn } from '@/lib/cn';

// CHECKING: PDF인지 확인 중 · READING: 글자 읽는 중 (화면에선 둘 다 '읽는 중')
export type UploadFileStatus =
  | 'CHECKING'
  | 'READING'
  | 'READY'
  | 'SCANNED'
  | 'ENCRYPTED'
  | 'NOT_PDF'
  | 'TOO_LARGE'
  | 'READ_FAILED';

export interface UploadFile {
  name: string;
  size: number;
  status: UploadFileStatus;
  pageCount?: number;
}

interface UploadFileCardProps {
  file: UploadFile;
  onPickFile: () => void;
  onDelete: () => void;
  onPasteText: () => void;
}

// 03c 실패 원인별 안내 문구 (정책서 기준)
const ERROR_MESSAGE: Partial<Record<UploadFileStatus, string>> = {
  SCANNED:
    '스캔한 PDF라서 글자를 읽지 못했어요. 글자를 선택할 수 있는 PDF로 다시 올리거나 텍스트를 붙여넣어 주세요.',
  ENCRYPTED: '암호가 걸려 있어서 열 수 없어요. 암호를 풀고 다시 올려 주세요.',
  NOT_PDF:
    'PDF 파일만 올릴 수 있어요. Word · 한글 문서는 PDF로 저장해서 올려 주세요.',
  TOO_LARGE: '50MB보다 작은 파일만 올릴 수 있어요.',
  READ_FAILED: '파일을 읽지 못했어요. 다시 골라 주세요.',
};

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)}MB`
    : `${Math.max(1, Math.round(bytes / 1024))}KB`;

const ACTION_CLASS = 'h-auto px-3.5 py-2';

// 03b 고른 파일 · 03c 실패
const UploadFileCard = ({
  file,
  onPickFile,
  onDelete,
  onPasteText,
}: UploadFileCardProps) => {
  const errorMessage = ERROR_MESSAGE[file.status];
  const isError = Boolean(errorMessage);

  const detail =
    file.status === 'CHECKING' || file.status === 'READING'
      ? `${formatSize(file.size)} · 글자 읽는 중…`
      : `${file.pageCount}쪽 · ${formatSize(file.size)} · 글자 읽기 완료`;

  return (
    <div
      className={cn(
        'flex w-full items-center gap-3.5 rounded-xl border px-5 py-4',
        isError ? 'border-danger bg-danger-soft' : 'border-line bg-surface',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex h-12 w-10 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold text-conflict',
          isError ? 'bg-surface' : 'bg-conflict-soft',
        )}
      >
        PDF
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate text-sm font-medium">{file.name}</p>
        <p
          role={isError ? 'alert' : 'status'}
          className={cn('text-[13px]', isError ? 'text-danger' : 'text-fg-sub')}
        >
          {errorMessage ?? detail}
        </p>
      </div>
      {isError ? (
        <>
          <Button
            variant="outline"
            size="sm"
            className={ACTION_CLASS}
            onClick={onPickFile}
          >
            다른 파일 고르기
          </Button>
          {file.status === 'SCANNED' && (
            <Button
              variant="outline"
              size="sm"
              className={ACTION_CLASS}
              onClick={onPasteText}
            >
              텍스트 붙여넣기
            </Button>
          )}
        </>
      ) : (
        <>
          <Button
            variant="outline"
            size="sm"
            className={ACTION_CLASS}
            onClick={onPickFile}
          >
            바꾸기
          </Button>
          <Button
            variant="outline"
            size="sm"
            className={ACTION_CLASS}
            onClick={onDelete}
          >
            삭제
          </Button>
        </>
      )}
    </div>
  );
};

export default UploadFileCard;
