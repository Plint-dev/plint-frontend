import { cn } from '@/lib/cn';

import type { IssueOptions } from '@/features/issue/types';
import RefText from '@/components/common/RefText';

interface OptionTableProps {
  options: IssueOptions['items'];
}

const ROW_HEAD_CLASS =
  'w-[96px] py-3 pr-3 text-left align-top text-xs font-semibold';

// 한 줄씩 앞에 + / − 표시. 표시는 색으로, 글은 기본색으로 읽기 쉽게
const Point = ({ sign, text }: { sign: '+' | '−'; text: string }) => (
  <p className="flex gap-2">
    <span
      aria-hidden="true"
      className={cn(
        'w-3 shrink-0 text-center font-semibold',
        sign === '+' ? 'text-success' : 'text-danger',
      )}
    >
      {sign}
    </span>
    <span>
      <RefText text={text} />
    </span>
  </p>
);

// 09b AI 참고 선택지: 선택지를 나란히 놓고 장점 · 단점 비교 (상자 없이 선으로만 나눔)
// '현재 기획 유지'는 선택지에 넣지 않음 (관리자가 결정에서 판단)
const OptionTable = ({ options }: OptionTableProps) => (
  <table className="w-full table-fixed border-collapse border-t border-fg text-[13px] leading-normal">
    <thead>
      <tr>
        <td className="w-[96px]" />
        {options.map((option) => (
          <th
            key={option.optionId}
            scope="col"
            className="px-3 py-3 text-left align-top"
          >
            <span className="block text-xs font-normal text-fg-muted">
              선택지 {option.order}
            </span>
            <span className="mt-0.5 block text-sm font-semibold">
              <RefText text={option.title} />
            </span>
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      <tr className="border-t border-line">
        <th scope="row" className={cn(ROW_HEAD_CLASS, 'text-success')}>
          장점
        </th>
        {options.map((option) => (
          <td
            key={option.optionId}
            className="space-y-1 bg-success-soft/40 px-3 py-3 align-top"
          >
            {option.pros.map((pro) => (
              <Point key={pro} sign="+" text={pro} />
            ))}
          </td>
        ))}
      </tr>
      <tr className="border-y border-line">
        <th scope="row" className={cn(ROW_HEAD_CLASS, 'text-danger')}>
          단점
        </th>
        {options.map((option) => (
          <td
            key={option.optionId}
            className="space-y-1 bg-danger-soft/40 px-3 py-3 align-top"
          >
            {option.cons.map((con) => (
              <Point key={con} sign="−" text={con} />
            ))}
          </td>
        ))}
      </tr>
    </tbody>
  </table>
);

export default OptionTable;
