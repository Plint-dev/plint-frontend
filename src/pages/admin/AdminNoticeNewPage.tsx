import { useState } from 'react';
import { useNavigate } from 'react-router';

import { toPreviewNotices } from '@/components/admin/adminNoticePreview';
import NoticeEditor from '@/components/admin/NoticeEditor';
import NoticePostConfirmDialog from '@/components/admin/NoticePostConfirmDialog';
import useToast from '@/components/ui/useToast';
import { MOCK_ADMIN_NOTICES } from '@/mocks/admin';

import type { AdminNoticeForm } from '@/features/admin/types';

// A2 공지 올리기 → A3 올리기 확인
// TODO: 운영자 공지 API 연결 후 올리기 요청으로 (지금은 목록으로만 돌아감)
const AdminNoticeNewPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [now] = useState(() => new Date());
  const [otherNotices] = useState(() =>
    toPreviewNotices(MOCK_ADMIN_NOTICES, now.getTime()),
  );
  const [pending, setPending] = useState<AdminNoticeForm | null>(null);

  const post = () => {
    setPending(null);
    showToast({ message: '공지를 올렸어요' });
    navigate('/admin/notices');
  };

  return (
    <>
      <NoticeEditor
        heading="공지 올리기"
        submitLabel="올리기"
        otherNotices={otherNotices}
        createdAt={now.toISOString()}
        isNew
        onSubmit={setPending}
      />
      <NoticePostConfirmDialog
        isOpen={pending !== null}
        notice={pending ?? { kind: 'NOTICE', title: '', content: '' }}
        createdAt={now.toISOString()}
        onCancel={() => setPending(null)}
        onConfirm={post}
      />
    </>
  );
};

export default AdminNoticeNewPage;
