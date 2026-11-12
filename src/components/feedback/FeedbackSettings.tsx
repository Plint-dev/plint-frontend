import Button from '@/components/ui/Button';
import Switch from '@/components/ui/Switch';
import useToast from '@/components/ui/useToast';

interface FeedbackSettingsProps {
  formUrl: string;
  isFormOpen: boolean;
  isAutoCollect: boolean;
  // 저장하는 동안 같은 스위치를 다시 누르지 않게
  isSaving?: boolean;
  onFormOpenChange: (value: boolean) => void;
  onAutoCollectChange: (value: boolean) => void;
}

// 수집 설정: 공개 피드백 폼 · 자동 수집 (대표 관리자만)
const FeedbackSettings = ({
  formUrl,
  isFormOpen,
  isAutoCollect,
  isSaving = false,
  onFormOpenChange,
  onAutoCollectChange,
}: FeedbackSettingsProps) => {
  const { showToast } = useToast();

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(formUrl);
      showToast({ message: '공개 폼 링크를 복사했어요' });
    } catch {
      showToast({
        type: 'error',
        message: '복사하지 못했어요. 링크를 직접 선택해 복사해 주세요.',
      });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3 rounded-xl bg-subtle py-3.5 pr-4 pl-4">
        <span className="shrink-0 text-[13px] leading-normal font-medium">
          공개 피드백 폼
        </span>
        <span className="min-w-0 flex-1 truncate font-mono text-[13px] leading-normal">
          {formUrl}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="border-transparent"
          onClick={copyUrl}
        >
          복사
        </Button>
        <span className="text-[13px] leading-normal text-fg-sub">
          {isFormOpen ? '받는 중' : '중단'}
        </span>
        <Switch
          label="공개 폼으로 피드백 받기"
          checked={isFormOpen}
          disabled={isSaving}
          onChange={onFormOpenChange}
        />
      </div>
      <div className="flex items-center gap-3 rounded-xl bg-subtle px-4 py-3">
        <span className="flex-1 text-[13px] leading-normal font-medium">
          자동 수집
        </span>
        <span className="text-[13px] leading-normal text-fg-sub">
          {isAutoCollect ? '켜짐' : '꺼짐'}
        </span>
        <Switch
          label="앱스토어 · 플레이스토어 리뷰 자동 수집"
          checked={isAutoCollect}
          disabled={isSaving}
          onChange={onAutoCollectChange}
        />
      </div>
    </div>
  );
};

export default FeedbackSettings;
