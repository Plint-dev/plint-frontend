import { useState } from 'react';

import ServiceFeedbackKindChip from '@/components/mypage/ServiceFeedbackKindChip';
import Button from '@/components/ui/Button';
import Pagination from '@/components/ui/Pagination';
import PageTop from '@/components/layout/PageTop';
import { useAdminServiceFeedbacks } from '@/features/serviceFeedback/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { formatMonthDay, toSeoulDate } from '@/lib/date';

// 운영 콘솔 · 마이페이지에서 받은 Plint 피드백 (20개씩, 최신순)
const AdminServiceFeedbackListPage = () => {
  const [page, setPage] = useState(1);
  const feedbacksQuery = useAdminServiceFeedbacks(page);
  const totalPages = Math.max(1, feedbacksQuery.data?.totalPages ?? 1);

  const renderBody = () => {
    if (feedbacksQuery.isPending) return null;
    if (feedbacksQuery.isError) {
      return (
        <div className="flex flex-col items-center gap-3 rounded-lg bg-subtle px-5 py-10 text-sm leading-normal text-fg-sub">
          <p>{getErrorMessage(feedbacksQuery.error)}</p>
          <Button
            variant="outline"
            isLoading={feedbacksQuery.isRefetching}
            onClick={() => void feedbacksQuery.refetch()}
          >
            다시 시도
          </Button>
        </div>
      );
    }
    if (feedbacksQuery.data.items.length === 0) {
      return (
        <p className="rounded-lg bg-subtle px-5 py-10 text-center text-sm leading-normal text-fg-sub">
          아직 받은 피드백이 없어요
        </p>
      );
    }
    return (
      <table className="w-full table-fixed text-[13px] leading-normal">
        <thead>
          <tr className="border-b border-line text-left text-xs text-fg-sub">
            <th scope="col" className="w-[110px] px-4 py-3 font-normal">
              종류
            </th>
            <th scope="col" className="py-3 font-normal">
              내용
            </th>
            <th scope="col" className="w-[220px] py-3 font-normal">
              보낸 사람
            </th>
            <th scope="col" className="w-[80px] py-3 pr-4 font-normal">
              날짜
            </th>
          </tr>
        </thead>
        <tbody>
          {feedbacksQuery.data.items.map((item) => (
            <tr
              key={item.serviceFeedbackId}
              className="border-b border-line align-top"
            >
              <td className="px-4 py-3">
                <ServiceFeedbackKindChip kind={item.kind} />
              </td>
              <td className="py-3 pr-4 whitespace-pre-wrap">{item.content}</td>
              <td className="py-3 pr-4">
                <p className="truncate">{item.userName}</p>
                <p className="truncate text-xs text-fg-sub">{item.userEmail}</p>
              </td>
              <td className="py-3 pr-4 text-fg-sub">
                {formatMonthDay(toSeoulDate(item.createdAt))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  return (
    <div className="flex flex-col gap-6 px-8 py-10">
      <PageTop>
        <h1 className="text-[22px] leading-normal font-bold">
          사용자 피드백
          {feedbacksQuery.data && (
            <span className="ml-2 text-base font-medium text-fg-muted">
              {feedbacksQuery.data.totalElements}
            </span>
          )}
        </h1>
      </PageTop>

      {renderBody()}

      {feedbacksQuery.data && (
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      )}
    </div>
  );
};

export default AdminServiceFeedbackListPage;
