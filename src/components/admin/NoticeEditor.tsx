import { useId, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';

import AdminNoticeKindChip from '@/components/admin/AdminNoticeKindChip';
import {
  NOTICE_CONTENT_MAX,
  NOTICE_KIND_ORDER,
  NOTICE_TITLE_MAX,
} from '@/components/admin/adminNoticeLabels';
import NoticePreviewDialog from '@/components/admin/NoticePreviewDialog';
import Button from '@/components/ui/Button';
import PageTop from '@/components/layout/PageTop';
import { cn } from '@/lib/cn';

import type { NoticeListViewItem } from '@/components/home/dashboard/NoticeView';
import type { AdminNoticeForm } from '@/features/admin/types';

// 홈 공지 칸에 보이는 줄 수 (시안 기준)
const PREVIEW_SIZE = 4;

interface NoticeEditorProps {
  heading: string;
  // 제목 아래 한 줄 (수정: 등록 · 마지막 수정)
  meta?: ReactNode;
  initialValue?: AdminNoticeForm;
  submitLabel: string;
  // 미리보기에 함께 보일 다른 공지 (숨긴 공지 제외, 최신순)
  otherNotices: NoticeListViewItem[];
  // 이 공지가 홈에 보일 날짜와 N 표시. 새 공지는 지금 · N
  createdAt: string;
  isNew: boolean;
  // 보내는 중 (올리기 · 수정하기 버튼 로딩)
  isSubmitting?: boolean;
  onSubmit: (value: AdminNoticeForm) => void;
}

const LABEL_CLASS = 'flex gap-1 text-[13px] leading-normal font-medium';
const BOX_CLASS =
  'rounded-lg border border-frame-line bg-surface focus-within:border-primary focus-within:ring-[0.5px] focus-within:ring-primary';

const RequiredMark = () => (
  <span aria-hidden="true" className="text-danger">
    *
  </span>
);

// A2 공지 올리기 · A4 공지 수정 공통 폼
const NoticeEditor = ({
  heading,
  meta,
  initialValue = { kind: 'NOTICE', title: '', content: '' },
  submitLabel,
  otherNotices,
  createdAt,
  isNew,
  isSubmitting = false,
  onSubmit,
}: NoticeEditorProps) => {
  const navigate = useNavigate();
  const [value, setValue] = useState(initialValue);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const titleId = useId();
  const contentId = useId();

  const canSubmit =
    value.title.trim().length > 0 && value.content.trim().length > 0;
  const trimmed: AdminNoticeForm = {
    kind: value.kind,
    title: value.title.trim(),
    content: value.content.trim(),
  };

  // 이 공지를 날짜 순서대로 끼워 넣음 (새 공지는 맨 위)
  const previewItems = [
    ...otherNotices,
    {
      noticeId: 0,
      kind: trimmed.kind,
      title: trimmed.title,
      createdAt,
      isNew,
    },
  ]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, PREVIEW_SIZE);

  const submit = () => {
    if (!canSubmit || isSubmitting) return;
    setIsPreviewOpen(false);
    onSubmit(trimmed);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit();
  };

  return (
    <div className="flex flex-col gap-5 p-8 [--page-top:2rem]">
      <PageTop>
        <div className="flex flex-col gap-1 leading-normal">
          <Link
            to="/admin/notices"
            className="self-start text-[13px] font-medium text-fg-sub hover:underline"
          >
            ← 공지 목록
          </Link>
          <h1 className="text-[22px] font-bold">{heading}</h1>
          {meta && <p className="text-[13px] text-fg-sub">{meta}</p>}
        </div>
      </PageTop>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-2">
          <legend className={cn(LABEL_CLASS, 'mb-2')}>
            종류 <RequiredMark />
          </legend>
          <div className="flex gap-2">
            {NOTICE_KIND_ORDER.map((kind) => {
              const isSelected = value.kind === kind;
              return (
                <label
                  key={kind}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-lg bg-surface px-3.5 py-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
                    isSelected
                      ? 'border-[1.5px] border-primary'
                      : 'border border-frame-line',
                  )}
                >
                  <input
                    type="radio"
                    name="notice-kind"
                    value={kind}
                    checked={isSelected}
                    onChange={() => setValue((prev) => ({ ...prev, kind }))}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      'size-4 shrink-0 rounded-full bg-surface',
                      isSelected
                        ? 'border-[5px] border-primary'
                        : 'border-[1.5px] border-frame-line',
                    )}
                  />
                  <AdminNoticeKindChip kind={kind} />
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor={titleId} className={LABEL_CLASS}>
            제목 <RequiredMark />
          </label>
          <div className={cn(BOX_CLASS, 'flex items-center gap-2 px-3.5')}>
            <input
              id={titleId}
              required
              value={value.title}
              maxLength={NOTICE_TITLE_MAX}
              aria-describedby={`${titleId}-count`}
              onChange={(event) =>
                setValue((prev) => ({ ...prev, title: event.target.value }))
              }
              className="h-11 min-w-0 flex-1 text-sm leading-normal outline-none placeholder:text-fg-muted"
              placeholder="공지 제목"
            />
            <span
              id={`${titleId}-count`}
              className="shrink-0 text-xs leading-normal text-fg-sub"
            >
              {value.title.length}/{NOTICE_TITLE_MAX}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor={contentId} className={LABEL_CLASS}>
            내용 <RequiredMark />
          </label>
          <div className={cn(BOX_CLASS, 'flex flex-col gap-2 px-3.5 py-3')}>
            <textarea
              id={contentId}
              required
              value={value.content}
              maxLength={NOTICE_CONTENT_MAX}
              aria-describedby={`${contentId}-count`}
              onChange={(event) =>
                setValue((prev) => ({ ...prev, content: event.target.value }))
              }
              className="h-56 w-full resize-none text-sm leading-normal outline-none placeholder:text-fg-muted"
              placeholder="사용자에게 알릴 내용을 적어 주세요. 줄바꿈은 그대로 보여요."
            />
            <span
              id={`${contentId}-count`}
              className="text-right text-xs leading-normal text-fg-sub"
            >
              {value.content.length}/{NOTICE_CONTENT_MAX}
            </span>
          </div>
        </div>

        <div className="flex items-start justify-between gap-2">
          <Button
            variant="outline"
            disabled={!canSubmit}
            onClick={() => setIsPreviewOpen(true)}
          >
            미리보기
          </Button>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => navigate('/admin/notices')}
            >
              취소
            </Button>
            <Button
              type="submit"
              disabled={!canSubmit}
              isLoading={isSubmitting}
            >
              {submitLabel}
            </Button>
          </div>
        </div>
      </form>

      <NoticePreviewDialog
        isOpen={isPreviewOpen}
        items={previewItems}
        submitLabel={submitLabel}
        onClose={() => setIsPreviewOpen(false)}
        onSubmit={submit}
      />
    </div>
  );
};

export default NoticeEditor;
