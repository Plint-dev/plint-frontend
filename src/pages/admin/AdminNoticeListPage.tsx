import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import AdminNoticeKindChip from '@/components/admin/AdminNoticeKindChip';
import AdminSearchBar from '@/components/admin/AdminSearchBar';
import useAdminListParams from '@/components/admin/useAdminListParams';
import { NOTICE_KIND } from '@/components/home/dashboard/noticeLabels';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import AdminNoticeTable from '@/components/admin/AdminNoticeTable';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import { filterChipClass } from '@/components/ui/filterChip';
import Pagination from '@/components/ui/Pagination';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import CreateButton from '@/components/ui/CreateButton';
import {
  ADMIN_NOTICE_ERRORS,
  useAdminNotices,
  useDeleteNotice,
  useUpdateNoticeHidden,
} from '@/features/admin/hooks';
import { getErrorMessage } from '@/lib/apiError';

import type {
  AdminNoticeFilter,
  AdminNoticeItem,
} from '@/features/admin/types';
import type { NoticeKind } from '@/features/home/types';

const KINDS = Object.keys(NOTICE_KIND) as NoticeKind[];

const isKind = (value: string | null): value is NoticeKind =>
  KINDS.includes(value as NoticeKind);

const VISIBILITY = [
  { value: 'false', label: '보이는 공지' },
  { value: 'true', label: '숨긴 공지' },
];

// A1 운영 콘솔 · 공지 목록 (10개씩). 제목 · 종류 · 숨김 · 올린 날짜로 찾기, 조건은 주소에 남김
const AdminNoticeListPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const list = useAdminListParams();
  const { page, search } = list;
  const setPage = list.setPage;
  const kindParam = list.get('kind');
  const hiddenParam = list.get('hidden');
  const filter: AdminNoticeFilter = {
    ...search,
    kind: isKind(kindParam) ? kindParam : null,
    hidden:
      hiddenParam === 'true' ? true : hiddenParam === 'false' ? false : null,
  };
  const isFiltered =
    list.hasSearch || filter.kind !== null || filter.hidden !== null;
  const [deleting, setDeleting] = useState<AdminNoticeItem | null>(null);
  const noticesQuery = useAdminNotices(page, filter);
  const updateHidden = useUpdateNoticeHidden();
  const deleteNotice = useDeleteNotice();

  const showError = (error: unknown) =>
    showToast({
      type: 'error',
      message: getErrorMessage(error, ADMIN_NOTICE_ERRORS),
    });

  // 지워서 마지막 쪽이 비면 앞 쪽으로. 공지가 없으면 서버가 0쪽이라 해도 1쪽 (page는 1 이상)
  const totalPages = Math.max(1, noticesQuery.data?.totalPages ?? 1);
  const isPastEnd = Boolean(noticesQuery.data) && page > totalPages;
  useEffect(() => {
    if (isPastEnd) setPage(totalPages);
  }, [isPastEnd, setPage, totalPages]);

  const toggleHidden = (target: AdminNoticeItem) => {
    updateHidden.mutate(
      { noticeId: target.noticeId, hidden: !target.hidden },
      {
        onSuccess: ({ hidden }) =>
          showToast({
            message: hidden ? '공지를 숨겼어요' : '공지 숨김을 해제했어요',
          }),
        onError: showError,
      },
    );
  };

  const confirmDelete = () => {
    if (!deleting) return;
    deleteNotice.mutate(deleting.noticeId, {
      onSuccess: () => {
        setDeleting(null);
        showToast({ message: '공지를 삭제했어요' });
      },
      onError: (error) => {
        setDeleting(null);
        showError(error);
      },
    });
  };

  const renderBody = () => {
    if (noticesQuery.isPending) return null;
    if (noticesQuery.isError) {
      return (
        <div className="flex flex-col items-center gap-3 rounded-lg bg-subtle px-5 py-10 text-sm leading-normal text-fg-sub">
          <p>{getErrorMessage(noticesQuery.error, ADMIN_NOTICE_ERRORS)}</p>
          <Button
            variant="outline"
            isLoading={noticesQuery.isRefetching}
            onClick={() => void noticesQuery.refetch()}
          >
            다시 시도
          </Button>
        </div>
      );
    }
    if (noticesQuery.data.items.length === 0) {
      return (
        <p className="rounded-lg bg-subtle px-5 py-10 text-center text-sm leading-normal text-fg-sub">
          {isFiltered ? '조건에 맞는 공지가 없어요' : '아직 올린 공지가 없어요'}
        </p>
      );
    }
    return (
      <AdminNoticeTable
        notices={noticesQuery.data.items}
        onEdit={(notice) => navigate(`/admin/notices/${notice.noticeId}/edit`)}
        onToggleHidden={toggleHidden}
        onDelete={setDeleting}
      />
    );
  };

  return (
    <div className="flex flex-col gap-6 px-8 py-10">
      <PageTop>
        <div className="flex items-center gap-4">
          <h1 className="flex-1 text-[22px] leading-normal font-bold">
            공지사항
          </h1>
          <CreateButton onClick={() => navigate('/admin/notices/new')}>
            공지 추가
          </CreateButton>
        </div>
      </PageTop>

      <AdminSearchBar
        search={search}
        label="공지 제목 검색"
        onKeywordChange={list.setKeyword}
        onPeriodChange={list.setPeriod}
        isFiltered={isFiltered}
        onReset={() => list.clear(['kind', 'hidden'])}
        filters={
          <>
            <Dropdown
              triggerLabel={`종류, 현재 ${filter.kind ? NOTICE_KIND[filter.kind].label : '전체'}`}
              triggerClassName={filterChipClass(filter.kind !== null)}
              trigger={
                <>
                  {filter.kind ? NOTICE_KIND[filter.kind].label : '종류'}
                  <ArrowDownIcon size={12} />
                </>
              }
            >
              <DropdownItem
                isSelected={filter.kind === null}
                onClick={() => list.set('kind', null)}
              >
                전체
              </DropdownItem>
              {KINDS.map((value) => (
                <DropdownItem
                  key={value}
                  isSelected={filter.kind === value}
                  onClick={() => list.set('kind', value)}
                >
                  {NOTICE_KIND[value].label}
                </DropdownItem>
              ))}
            </Dropdown>
            <Dropdown
              triggerLabel={`숨김, 현재 ${VISIBILITY.find((item) => item.value === hiddenParam)?.label ?? '전체'}`}
              triggerClassName={filterChipClass(filter.hidden !== null)}
              trigger={
                <>
                  {VISIBILITY.find((item) => item.value === hiddenParam)
                    ?.label ?? '숨김'}
                  <ArrowDownIcon size={12} />
                </>
              }
            >
              <DropdownItem
                isSelected={filter.hidden === null}
                onClick={() => list.set('hidden', null)}
              >
                전체
              </DropdownItem>
              {VISIBILITY.map((item) => (
                <DropdownItem
                  key={item.value}
                  isSelected={hiddenParam === item.value}
                  onClick={() => list.set('hidden', item.value)}
                >
                  {item.label}
                </DropdownItem>
              ))}
            </Dropdown>
          </>
        }
      />

      {renderBody()}

      {noticesQuery.data && (
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      )}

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
        isConfirmDisabled={deleteNotice.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

export default AdminNoticeListPage;
