import { useState } from 'react';

import {
  InfoList,
  InfoRow,
  MySection,
  RowButton,
} from '@/components/mypage/MySection';
import ServiceFeedbackKindChip from '@/components/mypage/ServiceFeedbackKindChip';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import {
  useMyServiceFeedbacks,
  useSendServiceFeedback,
} from '@/features/serviceFeedback/hooks';
import { SERVICE_FEEDBACK_KIND_LABEL } from '@/features/serviceFeedback/labels';
import { cn } from '@/lib/cn';
import { formatMonthDay, toSeoulDate } from '@/lib/date';

import type { ServiceFeedbackKind } from '@/features/serviceFeedback/types';

const KIND_OPTIONS = (
  Object.keys(SERVICE_FEEDBACK_KIND_LABEL) as ServiceFeedbackKind[]
).map((value) => ({ value, label: SERVICE_FEEDBACK_KIND_LABEL[value] }));

const CONTENT_MAX = 2000;

// 고른 종류에 맞춰 무엇을 쓰면 되는지 안내
const PLACEHOLDER: Record<ServiceFeedbackKind, string> = {
  INCONVENIENT: '불편한 점을 작성해 주세요.',
  BUG: '오류가 생기는 부분을 작성해 주세요.',
  SUGGESTION: '원하는 기능을 작성해 주세요.',
  ETC: '자유롭게 작성해 주세요.',
};

// 마이페이지 · 피드백 (Plint 운영팀에 보내기 + 보낸 피드백)
const FeedbackTab = () => {
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const myQuery = useMyServiceFeedbacks();
  const send = useSendServiceFeedback();
  const [kind, setKind] = useState<ServiceFeedbackKind>('INCONVENIENT');
  const [content, setContent] = useState('');
  const canSend = content.trim().length > 0 && !send.isPending;

  const handleSend = () => {
    if (!canSend) return;
    send.mutate(
      { kind, content: content.trim() },
      {
        onSuccess: () => {
          setContent('');
          showToast({ message: '피드백을 보냈어요' });
        },
        onError: showApiError,
      },
    );
  };

  const mine = myQuery.data ?? [];

  return (
    <div className="flex flex-col gap-9">
      <MySection title="피드백 보내기">
        <InfoList>
          <InfoRow label="종류">
            <div
              role="radiogroup"
              aria-label="피드백 종류"
              className="flex gap-5"
            >
              {KIND_OPTIONS.map((option) => {
                const isSelected = kind === option.value;
                return (
                  <label
                    key={option.value}
                    className="flex cursor-pointer items-center gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary"
                  >
                    <input
                      type="radio"
                      name="service-feedback-kind"
                      value={option.value}
                      checked={isSelected}
                      onChange={() => setKind(option.value)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        'size-4 shrink-0 rounded-full bg-surface',
                        isSelected
                          ? 'border-[5px] border-primary'
                          : 'border-[1.5px] border-frame-line',
                      )}
                    />
                    {option.label}
                  </label>
                );
              })}
            </div>
          </InfoRow>
          <InfoRow
            label="내용"
            className="items-start"
            action={
              <RowButton disabled={!canSend} onClick={handleSend}>
                보내기
              </RowButton>
            }
          >
            <div className="flex w-full flex-col gap-1">
              <textarea
                aria-label="피드백 내용"
                placeholder={PLACEHOLDER[kind]}
                value={content}
                maxLength={CONTENT_MAX}
                onChange={(event) => setContent(event.target.value)}
                className="h-28 w-full resize-none rounded-lg border border-frame-line bg-surface p-3 text-sm leading-normal outline-none placeholder:text-fg-muted focus:border-primary"
              />
              <span className="text-right text-xs text-fg-sub">
                {content.length}/{CONTENT_MAX}
              </span>
            </div>
          </InfoRow>
        </InfoList>
      </MySection>

      <MySection title="보낸 피드백">
        <InfoList>
          {mine.length === 0 ? (
            <p className="px-5 py-3.5 text-sm leading-normal text-fg-sub">
              {myQuery.isPending ? '불러오는 중' : '보낸 피드백이 없어요'}
            </p>
          ) : (
            mine.map((item) => (
              <InfoRow
                key={item.serviceFeedbackId}
                label={formatMonthDay(toSeoulDate(item.createdAt))}
                className="items-start"
              >
                {/* 여러 줄이어도 라벨은 첫 줄에 맞춤 */}
                <div className="flex min-w-0 flex-1 items-start gap-2">
                  <ServiceFeedbackKindChip kind={item.kind} />
                  <p className="min-w-0 flex-1 whitespace-pre-wrap">
                    {item.content}
                  </p>
                </div>
              </InfoRow>
            ))
          )}
        </InfoList>
      </MySection>
    </div>
  );
};

export default FeedbackTab;
