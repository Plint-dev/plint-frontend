import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';

import { formatDotDate } from '@/components/admin/adminNoticeLabels';
import {
  isNoticeNew,
  toPreviewNotices,
} from '@/components/admin/adminNoticePreview';
import NoticeEditor from '@/components/admin/NoticeEditor';
import useToast from '@/components/ui/useToast';
import {
  ADMIN_NOTICE_ERRORS,
  useAdminNotice,
  useAdminNotices,
  useUpdateNotice,
} from '@/features/admin/hooks';
import { NO_NOTICE_FILTER } from '@/features/admin/types';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import NotFoundPage from '@/pages/NotFoundPage';

// A4 공지 수정 (확인 창 없이 바로 수정)
const AdminNoticeEditPage = () => {
  const { noticeId: noticeIdParam } = useParams();
  const noticeId = Number(noticeIdParam);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [now] = useState(() => Date.now());
  const noticeQuery = useAdminNotice(noticeId);
  // 미리보기에 함께 보일 최근 공지 (첫 쪽)
  const recentQuery = useAdminNotices(1, NO_NOTICE_FILTER);
  const updateNotice = useUpdateNotice();
  const isValidId = Number.isInteger(noticeId) && noticeId > 0;

  // 불러오지 못하면(없는 공지 · 운영자 아님 등) 알리고 목록으로
  const loadError = noticeQuery.error;
  useEffect(() => {
    if (!loadError) return;
    showToast({
      type: 'error',
      message: getErrorMessage(loadError, ADMIN_NOTICE_ERRORS),
    });
    navigate('/admin/notices', { replace: true });
  }, [loadError, navigate, showToast]);

  if (!isValidId) return <NotFoundPage />;
  const notice = noticeQuery.data;
  if (!notice) return null;

  return (
    <NoticeEditor
      // 다른 공지로 바로 옮겨 가면 폼을 새로 채움
      key={notice.noticeId}
      heading="공지 수정"
      meta={`등록 ${formatDotDate(notice.createdAt)} · 마지막 수정 ${
        // 등록 후 고친 적 없으면 '없음'
        notice.updatedAt ? formatDotDate(notice.updatedAt) : '없음'
      }`}
      initialValue={{
        kind: notice.kind,
        title: notice.title,
        content: notice.content,
      }}
      submitLabel="수정하기"
      otherNotices={toPreviewNotices(
        recentQuery.data?.items ?? [],
        now,
        notice.noticeId,
      )}
      createdAt={notice.createdAt}
      isNew={isNoticeNew(notice.createdAt, now)}
      isSubmitting={updateNotice.isPending}
      onSubmit={(body) =>
        updateNotice.mutate(
          { noticeId: notice.noticeId, body },
          {
            onSuccess: () => {
              showToast({ message: '공지를 수정했어요' });
              navigate('/admin/notices');
            },
            onError: (error) => {
              showToast({
                type: 'error',
                message: getErrorMessage(error, ADMIN_NOTICE_ERRORS),
              });
              // 그새 지워졌으면 목록으로
              if (isApiError(error, 'NOTICE_404_NOT_FOUND')) {
                navigate('/admin/notices');
              }
            },
          },
        )
      }
    />
  );
};

export default AdminNoticeEditPage;
