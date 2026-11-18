import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';

import editIcon from '@/assets/icons/edit.svg';

interface ProfileHeaderProps {
  name: string;
  email: string;
}

// 20a 마이페이지 머리: 프로필 사진(없으면 이름 첫 글자) · 이름 · 이메일
// 사진에 마우스를 올리면 수정 아이콘, 눌러서 이미지 고르기
const ProfileHeader = ({ name, email }: ProfileHeaderProps) => {
  // TODO: 프로필 이미지 업로드 API 연결 전까지 화면에서만 미리보기
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!imageUrl) return;
    return () => URL.revokeObjectURL(imageUrl);
  }, [imageUrl]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) setImageUrl(URL.createObjectURL(file));
    event.target.value = '';
  };

  return (
    <div className="flex items-center gap-4">
      <label className="group relative flex size-14 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-secondary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary">
        <input
          type="file"
          accept="image/*"
          aria-label="프로필 사진 바꾸기"
          onChange={handleChange}
          className="sr-only"
        />
        {imageUrl ? (
          <img src={imageUrl} alt="" className="size-full object-cover" />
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
