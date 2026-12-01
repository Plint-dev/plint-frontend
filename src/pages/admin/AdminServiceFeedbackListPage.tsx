import AdminSearchBar from '@/components/admin/AdminSearchBar';
import useAdminListParams from '@/components/admin/useAdminListParams';
import ServiceFeedbackKindChip from '@/components/mypage/ServiceFeedbackKindChip';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import { FILTER_CHIP_CLASS, filterChipClass } from '@/components/ui/filterChip';
import Pagination from '@/components/ui/Pagination';
import PageTop from '@/components/layout/PageTop';
import { useAdminServiceFeedbacks } from '@/features/serviceFeedback/hooks';
import { SERVICE_FEEDBACK_KIND_LABEL } from '@/features/serviceFeedback/labels';
import { getErrorMessage } from '@/lib/apiError';
import { formatMonthDay, toSeoulDate } from '@/lib/date';

import type {
  ServiceFeedbackKind,
  ServiceFeedbackSort,
} from '@/features/serviceFeedback/types';

const KINDS = Object.keys(SERVICE_FEEDBACK_KIND_LABEL) as ServiceFeedbackKind[];

const SORT_LABEL: Record<ServiceFeedbackSort, string> = {
  LATEST: '최신순',
  OLDEST: '오래된순',
};

const isKind = (value: string | null): value is ServiceFeedbackKind =>
  KINDS.includes(value as ServiceFeedbackKind);

// 운영 콘솔 · 마이페이지에서 받은 Plint 피드백 (20개씩, 최신순)
// 종류 · 정렬 · 작성자 이메일 · 보낸 날짜로 찾기, 조건은 주소에 남김
const AdminServiceFeedbackListPage = () => {
  const list = useAdminListParams();
  const { page, search } = list;
  // 종류 null = 전체
  const kindParam = list.get('kind');
  const kind = isKind(kindParam) ? kindParam : null;
  const sort: ServiceFeedbackSort =
    list.get('sort') === 'OLDEST' ? 'OLDEST' : 'LATEST';
  const feedbacksQuery = useAdminServiceFeedbacks(page, kind, sort, search);
  const isFiltered = list.hasSearch || kind !== null;

  const changeKind = (next: ServiceFeedbackKind | null) =>
    list.set('kind', next);
  const changeSort = (next: ServiceFeedbackSort) =>
    list.set('sort', next === 'LATEST' ? null : next);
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
        <div className="flex flex-col items-center gap-3 rounded-lg bg-subtle px-5 py-10 text-sm leading-normal text-fg-sub">
          <p>
            {isFiltered
              ? '조건에 맞는 피드백이 없어요'
              : '아직 받은 피드백이 없어요'}
          </p>
          {isFiltered && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => list.clear(['kind'])}
            >
              조건 지우기
            </Button>
          )}
        </div>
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
            <th scope="col" className="w-[240px] py-3 font-normal">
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
              <td className="truncate py-3 pr-4">{item.userEmail}</td>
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
        <h1 className="text-[22px] leading-normal font-bold">사용자 피드백</h1>
      </PageTop>

      <AdminSearchBar
        search={search}
        placeholder="작성자 이메일"
        onKeywordChange={list.setKeyword}
        onPeriodChange={list.setPeriod}
        filters={
          <>
            <Dropdown
              triggerLabel={`정렬, 현재 ${SORT_LABEL[sort]}`}
              triggerClassName={FILTER_CHIP_CLASS}
              trigger={
                <>
                  {SORT_LABEL[sort]}
                  <ArrowDownIcon size={12} />
                </>
              }
            >
              {(Object.keys(SORT_LABEL) as ServiceFeedbackSort[]).map(
                (value) => (
                  <DropdownItem
                    key={value}
                    isSelected={sort === value}
                    onClick={() => changeSort(value)}
                  >
                    {SORT_LABEL[value]}
                  </DropdownItem>
                ),
              )}
            </Dropdown>
            <Dropdown
              triggerLabel={`종류, 현재 ${kind ? SERVICE_FEEDBACK_KIND_LABEL[kind] : '전체'}`}
              triggerClassName={filterChipClass(kind !== null)}
              trigger={
                <>
                  {kind ? SERVICE_FEEDBACK_KIND_LABEL[kind] : '종류 전체'}
                  <ArrowDownIcon size={12} />
                </>
              }
            >
              <DropdownItem
                isSelected={kind === null}
                onClick={() => changeKind(null)}
              >
                전체
              </DropdownItem>
              {KINDS.map((value) => (
                <DropdownItem
                  key={value}
                  isSelected={kind === value}
                  onClick={() => changeKind(value)}
                >
                  {SERVICE_FEEDBACK_KIND_LABEL[value]}
                </DropdownItem>
              ))}
            </Dropdown>
          </>
        }
      />

      {renderBody()}

      {feedbacksQuery.data && (
        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={list.setPage}
        />
      )}
    </div>
  );
};

export default AdminServiceFeedbackListPage;
