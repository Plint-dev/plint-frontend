import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';

import editIcon from '@/assets/icons/edit.svg';
import useToast from '@/components/ui/useToast';
import { useProfileImage } from '@/features/account/hooks';

interface ProfileHeaderProps {
  name: string;
  email: string;
  // 서버에 저장된 프로필 이미지 (없으면 null → 글자 아바타)
  imageUrl: string | null;
}

// 20a 마이페이지 머리: 프로필 사진(없으면 이름 첫 글자) · 이름 · 이메일
// 사진에 마우스를 올리면 수정 아이콘, 눌러서 이미지 고르기 (AUTH-14)
const ProfileHeader = ({ name, email, imageUrl }: ProfileHeaderProps) => {
  const { showToast } = useToast();
  const { upload } = useProfileImage();
  // 막 고른 사진을 서버 응답 전까지 미리 보여 줌
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const localUrl = URL.createObjectURL(file);
    setPreview(localUrl);
    upload.mutate(file, {
      onError: () => {
        setPreview(null);
        showToast({
          type: 'error',
          message: 'PNG · JPG · WEBP 이미지(5MB 이하)만 올릴 수 있어요.',
        });
      },
      // 성공하면 Me의 profileImageUrl이 바뀌어 imageUrl로 내려오므로 미리보기를 거둠
      onSuccess: () => setPreview(null),
    });
  };

  const shown = preview ?? imageUrl;

  return (
    <div className="flex items-center gap-4">
      <label className="group relative flex size-14 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-secondary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary">
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label="프로필 사진 바꾸기"
          onChange={handleChange}
          disabled={upload.isPending}
          className="sr-only"
        />
        {shown ? (
          <img src={shown} alt="" className="size-full object-cover" />
        ) : (
          <span
            aria-hidden="true"
            className="text-xl leading-normal font-semibold text-fg-sub"
          >
            {name.slice(0, 1)}
          </span>
        )}
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100"
        >
          <img src={editIcon} alt="" width={16} height={16} />
        </span>
      </label>
      <div className="flex min-w-0 flex-col gap-0.5 leading-normal">
        <h1 className="truncate text-[22px] font-bold">{name}</h1>
        <p className="truncate text-[13px] text-fg-sub">{email}</p>
      </div>
    </div>
  );
};

export default ProfileHeader;
