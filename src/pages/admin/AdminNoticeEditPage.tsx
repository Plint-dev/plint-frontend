import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';

import { formatDotDate } from '@/components/admin/adminNoticeLabels';
import {
  isNoticeNew,
  toPreviewNotices,
} from '@/components/admin/adminNoticePreview';
import NoticeEditor from '@/components/admin/NoticeEditor';
import useToast from '@/components/ui/useToast';
import { MOCK_ADMIN_NOTICES } from '@/mocks/admin';
import NotFoundPage from '@/pages/NotFoundPage';

// A4 공지 수정 (확인 창 없이 바로 수정)
// TODO: 운영자 공지 API 연결 후 상세 조회(GET /admin/notices/{id}) · 수정 요청으로
const AdminNoticeEditPage = () => {
  const { noticeId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [now] = useState(() => Date.now());
  const notice = MOCK_ADMIN_NOTICES.find(
    (item) => String(item.noticeId) === noticeId,
  );

  if (!notice) return <NotFoundPage />;

  // 등록 후 고친 적 없으면 '없음'
  const lastEdited =
    notice.updatedAt === notice.createdAt
      ? '없음'
      : formatDotDate(notice.updatedAt);

  return (
    <NoticeEditor
      // 다른 공지로 바로 옮겨 가면 폼을 새로 채움
      key={notice.noticeId}
      heading="공지 수정"
      meta={`등록 ${formatDotDate(notice.createdAt)} · 마지막 수정 ${lastEdited}`}
      initialValue={{
        kind: notice.kind,
        title: notice.title,
        content: notice.content,
      }}
      submitLabel="수정하기"
      otherNotices={toPreviewNotices(MOCK_ADMIN_NOTICES, now, notice.noticeId)}
      createdAt={notice.createdAt}
      isNew={isNoticeNew(notice.createdAt, now)}
      onSubmit={() => {
        showToast({ message: '공지를 수정했어요' });
        navigate('/admin/notices');
      }}
    />
  );
};

export default AdminNoticeEditPage;
