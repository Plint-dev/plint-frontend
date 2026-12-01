import { Link, useNavigate } from 'react-router';

import AdminSearchBar from '@/components/admin/AdminSearchBar';
import useAdminListParams from '@/components/admin/useAdminListParams';
import PageTop from '@/components/layout/PageTop';
import { POST_STATUS_LABEL } from '@/components/recruit/recruitLabels';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import { filterChipClass } from '@/components/ui/filterChip';
import Pagination from '@/components/ui/Pagination';
import { useAdminJobPostReports } from '@/features/matching/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { formatMonthDay, toSeoulDate } from '@/lib/date';

import type { AdminReportSort, PostStatus } from '@/features/matching/types';

// 임시 저장 공고는 남에게 안 보여 신고할 수 없어서 거르기에서 뺌
const STATUSES: PostStatus[] = ['OPEN', 'CLOSED'];

const SORT_LABEL: Record<AdminReportSort, string> = {
  LATEST: '최신순',
  MOST_REPORTED: '신고 많은순',
};

const isStatus = (value: string | null): value is PostStatus =>
  STATUSES.includes(value as PostStatus);

// 운영 콘솔 · 모집 공고 신고 (20개씩, 최신순)
// 공고 제목 · 팀 이름 · 신고자 이메일, 공고 상태, 신고 날짜로 찾기. 줄을 누르면 같은 탭에서 공고로
// (조건은 주소에 남아 뒤로 가기 하면 그대로)
const AdminJobPostReportListPage = () => {
  const navigate = useNavigate();
  const list = useAdminListParams();
  const { page, search } = list;
  const statusParam = list.get('status');
  const status = isStatus(statusParam) ? statusParam : null;
  const sort: AdminReportSort =
    list.get('sort') === 'MOST_REPORTED' ? 'MOST_REPORTED' : 'LATEST';
  const reportsQuery = useAdminJobPostReports(page, status, search, sort);
  const isFiltered = list.hasSearch || status !== null;
  const totalPages = Math.max(1, reportsQuery.data?.totalPages ?? 1);

  const renderBody = () => {
    if (reportsQuery.isPending) return null;
    if (reportsQuery.isError) {
      return (
        <div className="flex flex-col items-center gap-3 rounded-lg bg-subtle px-5 py-10 text-sm leading-normal text-fg-sub">
          <p>{getErrorMessage(reportsQuery.error)}</p>
          <Button
            variant="outline"
            isLoading={reportsQuery.isRefetching}
            onClick={() => void reportsQuery.refetch()}
          >
            다시 시도
          </Button>
        </div>
      );
    }
    if (reportsQuery.data.items.length === 0) {
      return (
        <p className="rounded-lg bg-subtle px-5 py-10 text-center text-sm leading-normal text-fg-sub">
          {isFiltered
            ? '조건에 맞는 신고가 없어요'
            : '아직 들어온 신고가 없어요'}
        </p>
      );
    }
    return (
      <table className="w-full table-fixed text-[13px] leading-normal">
        <thead>
          <tr className="border-b border-line text-left text-xs text-fg-sub">
            <th scope="col" className="w-[110px] px-4 py-3 font-normal">
              날짜
            </th>
            <th scope="col" className="w-[260px] py-3 pr-4 font-normal">
              공고
            </th>
            <th scope="col" className="w-[110px] py-3 font-normal">
              상태
            </th>
            <th scope="col" className="w-[100px] py-3 font-normal">
              신고 수
            </th>
            <th scope="col" className="py-3 font-normal">
              사유
            </th>
            <th scope="col" className="w-[220px] py-3 font-normal">
              신고한 사용자
            </th>
          </tr>
        </thead>
        <tbody>
          {reportsQuery.data.items.map((item) => (
            <tr
              key={item.reportId}
              onClick={() => navigate(`/admin/job-posts/${item.postId}`)}
              className="cursor-pointer border-b border-line align-top hover:bg-subtle"
            >
              <td className="px-4 py-3 text-fg-sub">
                {formatMonthDay(toSeoulDate(item.createdAt))}
              </td>
              <td className="py-3 pr-4">
                {/* 키보드로는 제목 링크로 엶 (줄 클릭과 같은 곳) */}
                <Link
                  to={`/admin/job-posts/${item.postId}`}
                  onClick={(event) => event.stopPropagation()}
                  className="block truncate font-medium hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {item.postTitle ?? '제목 없는 공고'}
                </Link>
                <span className="block truncate text-xs text-fg-sub">
                  {item.teamName}
                </span>
              </td>
              <td className="py-3 text-fg-sub">
                {POST_STATUS_LABEL[item.postStatus]}
              </td>
              <td className="py-3 tabular-nums">{item.reportCount}건</td>
              <td className="py-3 pr-4 whitespace-pre-wrap">
                {item.reason ?? (
                  <span className="text-fg-muted">사유 없음</span>
                )}
              </td>
              <td className="truncate py-3 pr-4">{item.reporterEmail}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  return (
    <div className="flex flex-col gap-6 px-8 py-10">
      <PageTop>
        <h1 className="text-[22px] leading-normal font-bold">공고 신고</h1>
      </PageTop>

      <AdminSearchBar
        search={search}
        label="공고 제목 · 팀 이름 · 신고자 이메일 검색"
        onKeywordChange={list.setKeyword}
        onPeriodChange={list.setPeriod}
        isFiltered={isFiltered || sort !== 'LATEST'}
        onReset={() => list.clear(['status', 'sort'])}
        filters={
          <>
            <Dropdown
              triggerLabel={`정렬, 현재 ${SORT_LABEL[sort]}`}
              triggerClassName={filterChipClass(false)}
              trigger={
                <>
                  {SORT_LABEL[sort]}
                  <ArrowDownIcon size={12} />
                </>
              }
            >
              {(Object.keys(SORT_LABEL) as AdminReportSort[]).map((value) => (
                <DropdownItem
                  key={value}
                  isSelected={sort === value}
                  onClick={() =>
                    list.set('sort', value === 'LATEST' ? null : value)
                  }
                >
                  {SORT_LABEL[value]}
                </DropdownItem>
              ))}
            </Dropdown>
            <Dropdown
              triggerLabel={`공고 상태, 현재 ${status ? POST_STATUS_LABEL[status] : '전체'}`}
              triggerClassName={filterChipClass(status !== null)}
              trigger={
                <>
                  {status ? POST_STATUS_LABEL[status] : '상태'}
                  <ArrowDownIcon size={12} />
                </>
              }
            >
              <DropdownItem
                isSelected={status === null}
                onClick={() => list.set('status', null)}
              >
                전체
              </DropdownItem>
              {STATUSES.map((value) => (
                <DropdownItem
                  key={value}
                  isSelected={status === value}
                  onClick={() => list.set('status', value)}
                >
                  {POST_STATUS_LABEL[value]}
                </DropdownItem>
              ))}
            </Dropdown>
          </>
        }
      />

      {renderBody()}

      {reportsQuery.data && (
        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={list.setPage}
        />
      )}
    </div>
  );
};

export default AdminJobPostReportListPage;
