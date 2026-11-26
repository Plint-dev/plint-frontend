import { useState } from 'react';

import PageTop from '@/components/layout/PageTop';
import { POST_STATUS_LABEL } from '@/components/recruit/recruitLabels';
import Button from '@/components/ui/Button';
import Pagination from '@/components/ui/Pagination';
import { useAdminJobPostReports } from '@/features/matching/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { formatMonthDay, toSeoulDate } from '@/lib/date';

// 운영 콘솔 · 모집 공고 신고 (20개씩, 최신순). 공고를 눌러 새 탭에서 확인
const AdminJobPostReportListPage = () => {
  const [page, setPage] = useState(1);
  const reportsQuery = useAdminJobPostReports(page);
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
          아직 들어온 신고가 없어요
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
            <tr key={item.reportId} className="border-b border-line align-top">
              <td className="px-4 py-3 text-fg-sub">
                {formatMonthDay(toSeoulDate(item.createdAt))}
              </td>
              <td className="py-3 pr-4">
                <a
                  href={`/find-team/posts/${item.postId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="block truncate font-medium hover:underline"
                >
                  {item.postTitle ?? '제목 없는 공고'}
                </a>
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

      {renderBody()}

      {reportsQuery.data && (
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      )}
    </div>
  );
};

export default AdminJobPostReportListPage;
