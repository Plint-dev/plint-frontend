import { useState } from 'react';

import { memberJobLabel } from '@/components/issue/issueLabels';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import Textarea from '@/components/ui/Textarea';
import { cn } from '@/lib/cn';

import type { Job } from '@/types/code';

// 화면에 보여 줄 의견 한 개 (ISS-03 의견을 옮겨 담음)
export interface IssueOpinion {
  id: number;
  // 어느 의견 요청에 대한 답인지
  requestId: number;
  name: string;
  jobs: Job[];
  // M/D
  date: string;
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
}

// 09b 의견 목록 · 09i 내 의견 수정
const OpinionList = ({ opinions, canEdit, onEdit }: OpinionListProps) => {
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
      <p className="text-[13px] leading-normal text-fg-sub">
        아직 도착한 의견이 없어요.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {opinions.map((opinion) => (
        <li key={opinion.id} className="flex gap-2.5">
          <Avatar name={opinion.name} />
          <div className="flex min-w-0 flex-1 flex-col gap-1 leading-normal">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-semibold">{opinion.name}</span>
              <span
                className={cn(
                  'flex-1',
                  opinion.isMine ? 'font-semibold' : 'text-fg-muted',
                )}
              >
                {memberJobLabel(opinion)} · {opinion.date}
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
              <p className="text-[13px] whitespace-pre-line">{opinion.body}</p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
};

export default OpinionList;
