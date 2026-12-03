import { useState } from 'react';

import { memberJobLabel } from '@/components/issue/issueLabels';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import Textarea from '@/components/ui/Textarea';
import { cn } from '@/lib/cn';

import type { Job } from '@/types/code';
import RefText from '@/components/common/RefText';

// 화면에 보여 줄 의견 한 개 (ISS-03 의견을 옮겨 담음)
export interface IssueOpinion {
  id: number;
  // 어느 의견 요청에 대한 답인지
  requestId: number;
  name: string;
  jobs: Job[];
  // M/D HH:mm (처음 보낸 시각)
  date: string;
  // 고친 시각 M/D HH:mm (고친 적 없으면 null)
  editedDate: string | null;
  body: string;
  // 내 의견이고 아직 결정 전이면 고칠 수 있음
  isMine: boolean;
}

interface OpinionListProps {
  opinions: IssueOpinion[];
  // 결정이 끝난 이슈면 내 의견도 고칠 수 없음
  canEdit: boolean;
  // 저장에 성공하면 편집을 닫음 (실패하면 고친 글을 그대로 둠)
  onEdit: (id: number, body: string) => Promise<unknown>;
  // 요청 아래 들여 쓴 답이면 줄마다 선 없이
  isNested?: boolean;
}

// 09b 의견 목록 (요청 아래 선으로 이어지는 기록) · 09i 내 의견 수정
const OpinionList = ({
  opinions,
  canEdit,
  onEdit,
  isNested = false,
}: OpinionListProps) => {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const startEdit = (opinion: IssueOpinion) => {
    setEditingId(opinion.id);
    setDraft(opinion.body);
    setError('');
  };

  // 고치기는 의견 수정(ISS-11). 이미 결정된 이슈면 409 → 오류 알림 후 편집 칸은 그대로
  const save = async (id: number) => {
    if (!draft.trim()) {
      setError('의견 내용을 입력해 주세요.');
      return;
    }
    setIsSaving(true);
    try {
      await onEdit(id, draft.trim());
      setEditingId(null);
    } catch {
      // 알림은 부르는 쪽에서
    } finally {
      setIsSaving(false);
    }
  };

  if (opinions.length === 0) {
    return (
      <p className="border-t border-line py-4 text-[13px] leading-normal text-fg-sub">
        아직 도착한 의견이 없어요.
      </p>
    );
  }

  return (
    <ul className="flex flex-col">
      {opinions.map((opinion) => (
        <li
          key={opinion.id}
          className={cn(
            'flex gap-3',
            isNested ? 'py-2.5' : 'border-b border-line py-3.5',
          )}
        >
          <Avatar name={opinion.name} />
          <div className="flex min-w-0 flex-1 flex-col gap-1 leading-normal">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[13px] font-semibold">{opinion.name}</span>
              <span
                className={cn(
                  'flex-1',
                  opinion.isMine ? 'font-semibold' : 'text-fg-muted',
                )}
              >
                {memberJobLabel(opinion)}
                {/* 고쳤으면 고친 시각을 보여 주고, 처음 보낸 시각은 올리면 보임 */}
                <span
                  className="ml-2"
                  title={
                    opinion.editedDate
                      ? `처음 보낸 시각 ${opinion.date}`
                      : undefined
                  }
                >
                  {opinion.editedDate ?? opinion.date}
                </span>
                {opinion.editedDate && (
                  <span className="ml-1.5 font-normal text-fg-muted">
                    (수정됨)
                  </span>
                )}
              </span>
              {opinion.isMine && canEdit && editingId !== opinion.id && (
                <button
                  type="button"
                  onClick={() => startEdit(opinion)}
                  className="cursor-pointer text-[13px] font-medium text-primary"
                >
                  수정
                </button>
              )}
            </div>
            {editingId === opinion.id ? (
              <div className="flex flex-col gap-2">
                <Textarea
                  variant="dialog"
                  aria-label="내 의견 수정"
                  value={draft}
                  error={error}
                  onChange={(event) => {
                    setDraft(event.target.value);
                    setError('');
                  }}
                />
                <div className="flex justify-end gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setEditingId(null)}
                  >
                    취소
                  </Button>
                  <Button
                    size="sm"
                    isLoading={isSaving}
                    onClick={() => void save(opinion.id)}
                  >
                    저장
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm whitespace-pre-line">
                <RefText text={opinion.body} />
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
};

export default OpinionList;
