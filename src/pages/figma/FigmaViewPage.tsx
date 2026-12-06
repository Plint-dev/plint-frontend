import { useId, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import {
  DUPLICATED_NAME_ERROR,
  FIGMA_KIND_LABEL,
  SHARE_NOTICE,
} from '@/components/figma/figmaLabels';
import PageTop from '@/components/layout/PageTop';
import BackLink from '@/components/ui/BackLink';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import { useFigmaLink, useFigmaMutations } from '@/features/figma/hooks';
import { useCurrentProject } from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { formatMonthDay, toSeoulDate } from '@/lib/date';

import type { FigmaLink } from '@/features/figma/types';

// Figma 보기 (시안 B). 피그마 embed를 iframe으로 바로 띄움 (페이지 고르기 · 확대는 embed 기본 기능)
// 이름 변경 · 삭제는 시안에 없어 더보기(⋯) 메뉴로, 추가한 사람 · 관리자에게만
const FigmaViewPage = () => {
  const navigate = useNavigate();
  const { figmaLinkId: idParam } = useParams();
  const figmaLinkId = Number(idParam);
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const { project } = useCurrentProject();
  const linkQuery = useFigmaLink(figmaLinkId);
  const { renameLink, deleteLink } = useFigmaMutations(project?.projectId);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [renameError, setRenameError] = useState('');
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  if (linkQuery.isPending) return null;
  if (linkQuery.isError) {
    const isNotFound = isApiError(linkQuery.error, 'FIGMA_404_LINK_NOT_FOUND');
    return (
      <div className="flex flex-col items-start gap-3 py-16 leading-normal">
        <p className="text-sm font-semibold">
          {isNotFound
            ? 'Figma 링크를 찾을 수 없어요'
            : getErrorMessage(linkQuery.error)}
        </p>
        {isNotFound ? (
          <Link to="/figma" className="text-[13px] font-medium text-primary">
            Figma 목록으로
          </Link>
        ) : (
          <Button variant="outline" onClick={() => void linkQuery.refetch()}>
            다시 시도
          </Button>
        )}
      </div>
    );
  }

  const link = linkQuery.data;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link.url);
      showToast({ message: '링크를 복사했어요' });
    } catch {
      showToast({ type: 'error', message: '링크를 복사하지 못했어요' });
    }
  };

  const handleRename = async (name: string) => {
    try {
      setRenameError('');
      await renameLink.mutateAsync({ figmaLinkId: link.figmaLinkId, name });
      setIsRenameOpen(false);
      showToast({ message: '이름을 변경했어요' });
    } catch (error) {
      if (isApiError(error, 'FIGMA_409_DUPLICATED_NAME')) {
        setRenameError(DUPLICATED_NAME_ERROR);
      } else {
        showApiError(error);
      }
    }
  };

  const handleDelete = async () => {
    try {
      await deleteLink.mutateAsync(link.figmaLinkId);
      showToast({ message: '링크를 삭제했어요' });
      void navigate('/figma');
    } catch (error) {
      showApiError(error);
      setIsDeleteOpen(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageTop gap={6}>
        <BackLink to="/figma">Figma</BackLink>
        <div className="flex items-end justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-2 leading-normal">
            <h1 className="truncate text-[26px] font-semibold tracking-[-0.02em]">
              {link.name}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-fg-sub">
              <span className="rounded-md border border-line px-2 py-0.5 text-xs font-medium text-fg">
                {FIGMA_KIND_LABEL[link.kind]}
              </span>
              {link.fileName && link.fileName !== link.name && (
                <>
                  <span>{link.fileName}</span>
                  <span aria-hidden>·</span>
                </>
              )}
              <span>{formatMonthDay(toSeoulDate(link.createdAt))} 등록</span>
              {link.figmaEditedAt && (
                <>
                  <span aria-hidden>·</span>
                  <span>
                    {formatMonthDay(toSeoulDate(link.figmaEditedAt))} 마지막
                    편집
                  </span>
                </>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="outline" onClick={() => void copyLink()}>
              링크 복사
            </Button>
            <a
              href={link.url}
              target="_blank"
              rel="noreferrer"
              className="flex h-[41px] items-center rounded-lg border border-outline bg-surface px-4 text-sm font-medium text-fg hover:bg-secondary"
            >
              피그마에서 열기 ↗
            </a>
            {link.editable && (
              <Dropdown
                triggerLabel="더보기"
                triggerClassName="flex size-[41px] cursor-pointer items-center justify-center rounded-lg border border-outline bg-surface text-fg hover:bg-secondary"
                align="right"
                trigger={<span aria-hidden>⋯</span>}
              >
                <DropdownItem
                  onClick={() => {
                    setRenameError('');
                    setIsRenameOpen(true);
                  }}
                >
                  이름 변경
                </DropdownItem>
                <DropdownItem
                  tone="danger"
                  onClick={() => setIsDeleteOpen(true)}
                >
                  삭제
                </DropdownItem>
              </Dropdown>
            )}
          </div>
        </div>
      </PageTop>

      <FigmaEmbed link={link} />

      {isRenameOpen && (
        <RenameModal
          name={link.name}
          isSaving={renameLink.isPending}
          error={renameError}
          onClose={() => setIsRenameOpen(false)}
          onSubmit={(name) => void handleRename(name)}
        />
      )}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        type="danger"
        title="링크를 삭제할까요?"
        description="목록에서만 빠지고, 피그마 파일은 Figma에서 지워지지 않아요."
        confirmLabel="삭제"
        isConfirmDisabled={deleteLink.isPending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setIsDeleteOpen(false)}
      />
    </div>
  );
};

// 공유가 막힌 파일은 iframe도 비어 보이므로 안내 + 피그마로 가는 링크
const FigmaEmbed = ({ link }: { link: FigmaLink }) => {
  if (!link.previewable) {
    return (
      <div className="flex h-[560px] flex-col items-center justify-center gap-3 rounded-xl border border-line bg-subtle px-6 text-center leading-normal">
        <p className="text-sm font-semibold">비공개 파일</p>
        <p className="max-w-[480px] text-[13px] whitespace-pre-line text-fg-sub">
          {SHARE_NOTICE}
        </p>
        <a
          href={link.url}
          target="_blank"
          rel="noreferrer"
          className="text-[13px] font-medium text-primary"
        >
          피그마에서 열기 ↗
        </a>
      </div>
    );
  }
  return (
    <iframe
      title={`${link.name} 피그마 보기`}
      src={link.embedUrl}
      allowFullScreen
      className="h-[calc(100dvh-3.5rem-var(--page-top-height,10rem)-1.5rem-2.5rem)] min-h-[480px] w-full rounded-xl border border-line bg-subtle"
    />
  );
};

interface RenameModalProps {
  name: string;
  isSaving: boolean;
  // 서버가 거절한 문구 (같은 이름). 보낸 이름 그대로일 때만 보여 줌
  error: string;
  onClose: () => void;
  onSubmit: (name: string) => void;
}

const RenameModal = ({
  name,
  isSaving,
  error,
  onClose,
  onSubmit,
}: RenameModalProps) => {
  const titleId = useId();
  const [value, setValue] = useState(name);
  const [submitted, setSubmitted] = useState('');
  // 바꾸던 중에 닫으려 하면 한 번 더 물음
  const [isLeaveOpen, setIsLeaveOpen] = useState(false);
  const trimmed = value.trim();
  const isDirty = trimmed !== name;
  const requestClose = () => {
    if (isDirty) {
      setIsLeaveOpen(true);
      return;
    }
    onClose();
  };

  return (
    <>
      <Modal
        isOpen
        onClose={requestClose}
        labelledBy={titleId}
        className="flex w-[440px] flex-col"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!trimmed) return;
            setSubmitted(trimmed);
            onSubmit(trimmed);
          }}
          className="flex flex-col gap-4"
        >
          <h2 id={titleId} className="text-lg leading-normal font-semibold">
            이름 변경
          </h2>
          <Input
            variant="dialog"
            label="이름"
            maxLength={100}
            value={value}
            error={trimmed === submitted ? error : ''}
            data-autofocus
            onChange={(event) => setValue(event.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={requestClose}>
              취소
            </Button>
            <Button
              type="submit"
              disabled={!trimmed || trimmed === name}
              isLoading={isSaving}
            >
              저장
            </Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        isOpen={isLeaveOpen}
        title="변경 중인 이름을 버릴까요?"
        description="지금까지 바꾼 이름은 저장되지 않아요."
        type="danger"
        confirmLabel="버리기"
        cancelLabel="계속 쓰기"
        onConfirm={onClose}
        onCancel={() => setIsLeaveOpen(false)}
      />
    </>
  );
};

export default FigmaViewPage;
