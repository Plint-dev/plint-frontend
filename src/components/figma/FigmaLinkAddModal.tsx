import { useEffect, useId, useState } from 'react';

import {
  FIGMA_KIND_LABEL,
  isFigmaFileUrl,
  SHARE_NOTICE,
} from '@/components/figma/figmaLabels';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import { useFigmaPreview } from '@/features/figma/hooks';
import { getErrorMessage } from '@/lib/apiError';

export const FIGMA_URL_ERROR =
  '피그마 파일 링크를 넣어 주세요 (디자인 / 프로토타입 / FigJam 가능)';

interface FigmaLinkAddModalProps {
  projectId: number | undefined;
  isSubmitting: boolean;
  // 서버가 링크를 거절했을 때 링크 칸 아래에 보여 줄 문구 (중복 · 형식)
  urlError: string;
  // 서버가 이름을 거절했을 때 이름 칸 아래에 보여 줄 문구 (같은 이름)
  nameError: string;
  onClose: () => void;
  onSubmit: (body: { url: string; name?: string }) => void;
}

// Figma 링크 추가 창 (시안 C). 링크를 붙여 넣으면 파일 이름 · 미리보기를 확인하고 이름을 채움
// 열 때마다 새로 그림 (부모가 열려 있을 때만 렌더)
const FigmaLinkAddModal = ({
  projectId,
  isSubmitting,
  urlError,
  nameError,
  onClose,
  onSubmit,
}: FigmaLinkAddModalProps) => {
  const titleId = useId();
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [isNameEdited, setIsNameEdited] = useState(false);
  // 붙여 넣기 · 입력이 멈추고 0.4초 뒤에 확인
  const [checkedUrl, setCheckedUrl] = useState('');
  // 서버 거절 문구는 보낸 링크 그대로일 때만 (링크를 고치면 지움)
  const [submittedUrl, setSubmittedUrl] = useState('');
  const [submittedName, setSubmittedName] = useState('');
  // 쓰던 중에 닫으려 하면 한 번 더 물음
  const [isLeaveOpen, setIsLeaveOpen] = useState(false);

  const trimmedUrl = url.trim();
  const isValidUrl = isFigmaFileUrl(trimmedUrl);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setCheckedUrl(isValidUrl ? trimmedUrl : ''),
      400,
    );
    return () => window.clearTimeout(timer);
  }, [trimmedUrl, isValidUrl]);

  const previewQuery = useFigmaPreview(projectId, checkedUrl);
  const preview =
    checkedUrl === trimmedUrl && previewQuery.isSuccess
      ? previewQuery.data
      : undefined;
  const fileName = preview?.fileName ?? '';
  // 이름을 직접 고치기 전까지는 피그마 파일 이름을 따라감
  const shownName = isNameEdited ? name : fileName;

  const formatError =
    trimmedUrl && !isValidUrl
      ? FIGMA_URL_ERROR
      : trimmedUrl === submittedUrl
        ? urlError
        : '';
  // 서버 거절 문구는 보낸 이름 그대로일 때만
  const shownNameError = shownName.trim() === submittedName ? nameError : '';
  const isDirty = url.trim() !== '' || name.trim() !== '';
  const requestClose = () => {
    if (isDirty) {
      setIsLeaveOpen(true);
      return;
    }
    onClose();
  };
  // 이름은 피그마 파일 이름으로 채워지거나 직접 써야 함 (서버도 둘 다 없으면 거절)
  const canSubmit = isValidUrl && shownName.trim() !== '';

  return (
    <>
      <Modal
        isOpen
        onClose={requestClose}
        labelledBy={titleId}
        className="flex w-[520px] flex-col"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!canSubmit) return;
            setSubmittedUrl(trimmedUrl);
            setSubmittedName(shownName.trim());
            onSubmit({
              url: trimmedUrl,
              name: shownName.trim() || undefined,
            });
          }}
          className="flex flex-col gap-5"
        >
          <div className="flex items-center justify-between">
            <h2 id={titleId} className="text-lg leading-normal font-semibold">
              Figma 링크 추가
            </h2>
            <button
              type="button"
              aria-label="닫기"
              onClick={requestClose}
              className="flex size-7 cursor-pointer items-center justify-center rounded-md text-lg text-fg-sub hover:bg-secondary"
            >
              ×
            </button>
          </div>

          <Input
            variant="dialog"
            label="이름"
            hint={
              !isNameEdited && fileName
                ? '링크에서 자동으로 채웠어요'
                : undefined
            }
            placeholder="목록에 보일 이름"
            maxLength={100}
            value={shownName}
            error={shownNameError}
            onChange={(event) => {
              setIsNameEdited(true);
              setName(event.target.value);
            }}
          />

          <div className="flex flex-col gap-2">
            <Input
              variant="dialog"
              label="피그마 링크"
              placeholder="https://www.figma.com/design/..."
              value={url}
              error={formatError}
              data-autofocus
              onChange={(event) => setUrl(event.target.value)}
            />
            {isValidUrl && (
              <PreviewResult
                isChecking={
                  checkedUrl !== trimmedUrl || previewQuery.isFetching
                }
                errorMessage={
                  previewQuery.isError
                    ? getErrorMessage(previewQuery.error, {
                        FIGMA_400_INVALID_URL: FIGMA_URL_ERROR,
                      })
                    : ''
                }
                kindLabel={preview ? FIGMA_KIND_LABEL[preview.kind] : ''}
                fileName={fileName}
                thumbnailUrl={preview?.thumbnailUrl ?? null}
                isPreviewable={preview?.previewable ?? false}
                onRetry={() => void previewQuery.refetch()}
              />
            )}
          </div>

          <p className="flex gap-2 rounded-lg bg-primary-soft px-3 py-2.5 text-[13px] leading-normal text-fg">
            <span aria-hidden className="text-primary">
              ⓘ
            </span>
            <span className="whitespace-pre-line">{SHARE_NOTICE}</span>
          </p>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={requestClose}>
              취소
            </Button>
            <Button
              type="submit"
              disabled={!canSubmit}
              isLoading={isSubmitting}
            >
              추가
            </Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        isOpen={isLeaveOpen}
        title="작성 중인 내용을 삭제할까요?"
        description="지금까지 작성한 내용은 저장되지 않아요."
        type="danger"
        confirmLabel="삭제"
        cancelLabel="계속 쓰기"
        onConfirm={onClose}
        onCancel={() => setIsLeaveOpen(false)}
      />
    </>
  );
};

interface PreviewResultProps {
  isChecking: boolean;
  errorMessage: string;
  kindLabel: string;
  fileName: string;
  thumbnailUrl: string | null;
  isPreviewable: boolean;
  onRetry: () => void;
}

// 링크 칸 아래 확인 결과: 작은 미리보기 · 파일 이름 · 종류. 비공개 · 실패면 다시 확인
const PreviewResult = ({
  isChecking,
  errorMessage,
  kindLabel,
  fileName,
  thumbnailUrl,
  isPreviewable,
  onRetry,
}: PreviewResultProps) => (
  <div
    aria-live="polite"
    className="flex items-center gap-3 rounded-lg bg-subtle min-h-[68px] p-2.5 pl-3 leading-normal"
  >
    {/* 작은 미리보기는 받아 온 썸네일이 있을 때만 */}
    {!isChecking && thumbnailUrl && (
      <div className="h-12 w-[72px] shrink-0 overflow-hidden rounded-md bg-secondary">
        <img
          src={thumbnailUrl}
          alt=""
          className="size-full object-cover object-top"
        />
      </div>
    )}
    {isChecking ? (
      <p className="flex flex-1 items-center gap-2 text-[13px] text-fg-sub">
        <span
          aria-hidden
          className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
        링크를 확인하고 있어요
      </p>
    ) : errorMessage ? (
      <>
        <p className="flex-1 text-[13px] text-danger">{errorMessage}</p>
        <RetryButton onClick={onRetry} />
      </>
    ) : isPreviewable ? (
      <>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="truncate text-sm font-semibold">{fileName}</p>
          <KindBadge label={kindLabel} />
        </div>
        <p className="shrink-0 text-xs font-medium text-success">✓ 확인됨</p>
      </>
    ) : (
      // 피그마가 파일 정보를 주지 않음 = 공유가 막힌 파일. 공유로 바꾼 뒤 다시 확인
      <>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-sm font-semibold">비공개 파일</p>
          <p className="flex items-center gap-1.5 text-xs text-fg-sub">
            <KindBadge label={kindLabel} />
            공유로 바꾼 뒤 다시 확인해 주세요
          </p>
        </div>
        <RetryButton onClick={onRetry} />
      </>
    )}
  </div>
);

// 종류(디자인 · 프로토타입 · FigJam) 라벨. 목록 카드와 같은 모양
const KindBadge = ({ label }: { label: string }) => (
  <span className="w-fit shrink-0 rounded-md border border-line bg-surface px-1.5 text-[11px] leading-[18px] font-medium text-fg">
    {label}
  </span>
);

const RetryButton = ({ onClick }: { onClick: () => void }) => (
  <Button variant="outline" size="xs" className="shrink-0" onClick={onClick}>
    다시 확인
  </Button>
);

export default FigmaLinkAddModal;
