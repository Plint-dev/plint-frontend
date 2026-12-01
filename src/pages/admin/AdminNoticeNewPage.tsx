import { useState } from 'react';
import { useNavigate } from 'react-router';

import { toPreviewNotices } from '@/components/admin/adminNoticePreview';
import NoticeEditor from '@/components/admin/NoticeEditor';
import NoticePostConfirmDialog from '@/components/admin/NoticePostConfirmDialog';
import useToast from '@/components/ui/useToast';
import {
  ADMIN_NOTICE_ERRORS,
  useAdminNotices,
  useCreateNotice,
} from '@/features/admin/hooks';
import { NO_NOTICE_FILTER } from '@/features/admin/types';
import { getErrorMessage } from '@/lib/apiError';

import type { AdminNoticeForm } from '@/features/admin/types';

// A2 공지 올리기 → A3 올리기 확인
const AdminNoticeNewPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [now] = useState(() => new Date());
  // 미리보기에 함께 보일 최근 공지 (첫 쪽)
  const recentQuery = useAdminNotices(1, NO_NOTICE_FILTER);
  const createNotice = useCreateNotice();
  const [pending, setPending] = useState<AdminNoticeForm | null>(null);

  const post = () => {
    if (!pending) return;
    createNotice.mutate(pending, {
      onSuccess: () => {
        setPending(null);
        showToast({ message: '공지를 올렸어요' });
        navigate('/admin/notices');
      },
      onError: (error) => {
        setPending(null);
        showToast({
          type: 'error',
          message: getErrorMessage(error, ADMIN_NOTICE_ERRORS),
        });
      },
    });
  };

  return (
    <>
      <NoticeEditor
        heading="공지 올리기"
        submitLabel="올리기"
        otherNotices={toPreviewNotices(
          recentQuery.data?.items ?? [],
          now.getTime(),
        )}
        createdAt={now.toISOString()}
        isNew
        onSubmit={setPending}
      />
      <NoticePostConfirmDialog
        isOpen={pending !== null}
        notice={pending ?? { kind: 'NOTICE', title: '', content: '' }}
        createdAt={now.toISOString()}
        isSubmitting={createNotice.isPending}
        onCancel={() => setPending(null)}
        onConfirm={post}
      />
    </>
  );
};

export default AdminNoticeNewPage;
