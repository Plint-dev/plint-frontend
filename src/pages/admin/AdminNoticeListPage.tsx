import { useState } from 'react';
import { useNavigate } from 'react-router';

import AdminNoticeKindChip from '@/components/admin/AdminNoticeKindChip';
import AdminNoticeTable from '@/components/admin/AdminNoticeTable';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Pagination from '@/components/ui/Pagination';
import useToast from '@/components/ui/useToast';
import {
  ADMIN_NOTICE_PAGE_SIZE,
  getMockAdminNoticePage,
  MOCK_ADMIN_NOTICES,
} from '@/mocks/admin';

import type { AdminNoticeItem } from '@/features/admin/types';

// A1 운영 콘솔 · 공지 목록 (10개씩)
// TODO: 운영자 공지 API 연결 후 목 데이터 대신 조회 · 숨기기 · 삭제 요청으로
const AdminNoticeListPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [notices, setNotices] = useState(MOCK_ADMIN_NOTICES);
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<AdminNoticeItem | null>(null);

  // 지워서 마지막 쪽이 비면 앞 쪽으로
  const lastPage = Math.max(
    1,
    Math.ceil(notices.length / ADMIN_NOTICE_PAGE_SIZE),
  );
  const currentPage = Math.min(page, lastPage);
  const current = getMockAdminNoticePage(notices, currentPage);

  const toggleHidden = (target: AdminNoticeItem) => {
    setNotices((prev) =>
      prev.map((notice) =>
        notice.noticeId === target.noticeId
          ? { ...notice, hidden: !notice.hidden }
          : notice,
      ),
    );
    showToast({
      message: target.hidden ? '공지 숨김을 해제했어요' : '공지를 숨겼어요',
    });
  };

  const confirmDelete = () => {
    if (!deleting) return;
    setNotices((prev) =>
      prev.filter((notice) => notice.noticeId !== deleting.noticeId),
    );
    setDeleting(null);
    showToast({ message: '공지를 삭제했어요' });
  };

  return (
    <div className="flex flex-col gap-6 px-8 py-10">
      <div className="flex items-center gap-4">
        <h1 className="flex-1 text-[22px] leading-normal font-bold">
          공지사항
        </h1>
        <Button onClick={() => navigate('/admin/notices/new')}>
          + 공지 올리기
        </Button>
      </div>

      {current.items.length === 0 ? (
        <p className="rounded-lg bg-subtle px-5 py-10 text-center text-sm leading-normal text-fg-sub">
          올린 공지가 없어요
        </p>
      ) : (
        <AdminNoticeTable
          notices={current.items}
          onEdit={(notice) =>
            navigate(`/admin/notices/${notice.noticeId}/edit`)
          }
          onToggleHidden={toggleHidden}
          onDelete={setDeleting}
        />
      )}

      <Pagination
        page={currentPage}
        totalPages={current.totalPages}
        onChange={setPage}
      />

      {/* A5 삭제 확인 */}
      <ConfirmDialog
        isOpen={deleting !== null}
        type="danger"
        title="공지를 삭제할까요?"
        description="삭제하면 사용자 홈과 관리자 목록에서 모두 사라지고 되돌릴 수 없어요. 잠시 안 보이게만 하려면 숨기기를 써 주세요."
        target={
          deleting && (
            <span className="flex items-center gap-3">
              <AdminNoticeKindChip kind={deleting.kind} />
              <span className="min-w-0 truncate font-medium">
                {deleting.title}
              </span>
            </span>
          )
        }
        confirmLabel="삭제"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

export default AdminNoticeListPage;
