import type { IssueOptions } from '@/features/issue/types';

interface OptionTableProps {
  options: IssueOptions['items'];
}

const ROW_HEAD_CLASS =
  'w-[124px] px-4 py-3 text-left text-xs font-normal text-fg-sub';

// 09b AI 참고 선택지: 선택지를 나란히 놓고 좋아지는 점 · 감수할 점 비교
// '현재 기획 유지'는 선택지에 넣지 않음 (관리자가 결정에서 판단)
const OptionTable = ({ options }: OptionTableProps) => {
  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <table className="w-full table-fixed border-collapse text-[13px] leading-normal">
        <thead className="bg-subtle">
          <tr>
            <td className="w-[124px]" />
            {options.map((option) => (
              <th
                key={option.optionId}
                scope="col"
                className="px-4 py-3 text-left align-top"
              >
                <span className="block text-xs font-normal text-fg-muted">
                  선택지 {option.order}
                </span>
                <span className="mt-1 block text-sm font-semibold">
                  {option.title}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-line">
            <th scope="row" className={ROW_HEAD_CLASS}>
              좋아지는 점
            </th>
            {options.map((option) => (
              <td
                key={option.optionId}
                className="px-4 py-3 align-top text-success"
              >
                {option.pros.map((pro) => (
                  <p key={pro}>+ {pro}</p>
                ))}
              </td>
            ))}
          </tr>
          <tr className="border-t border-line">
            <th scope="row" className={ROW_HEAD_CLASS}>
              감수할 점
            </th>
            {options.map((option) => (
              <td
                key={option.optionId}
                className="px-4 py-3 align-top text-fg-sub"
              >
                {option.cons.map((con) => (
                  <p key={con}>− {con}</p>
                ))}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default OptionTable;
