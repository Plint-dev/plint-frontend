import { useId, useState } from 'react';

import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';

import type { GithubConnectRequest } from '@/features/task/types';

interface GithubConnectDialogProps {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (request: GithubConnectRequest) => void;
}

// 'owner/name' 또는 저장소 주소(https://github.com/owner/name)
const parseRepo = (value: string) => {
  const match = value
    .trim()
    .replace(/\.git$/, '')
    .match(/(?:github\.com\/)?([\w.-]+)\/([\w.-]+)\/?$/);
  return match ? { owner: match[1], name: match[2] } : null;
};

// 11e GitHub 저장소 연결 (Figma 시안 없음, 기존 확인 창 모양). 토큰은 서버가 암호화해 저장
const GithubConnectDialog = ({
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}: GithubConnectDialogProps) => {
  const titleId = useId();
  const [repo, setRepo] = useState('');
  const [token, setToken] = useState('');
  const parsed = parseRepo(repo);
  const repoError =
    repo.trim() && !parsed ? 'owner/저장소 이름 모양으로 적어 주세요' : '';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy={titleId}
      className="flex w-[440px] flex-col gap-4"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (parsed && token.trim())
            onSubmit({ ...parsed, accessToken: token.trim() });
        }}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-2 leading-normal">
          <h2 id={titleId} className="text-lg font-semibold">
            GitHub 저장소 연결
          </h2>
          <p className="text-sm text-fg-sub">
            PR · 리뷰 · 빌드 결과를 태스크에 자동으로 묶어요. 프로젝트마다
            저장소 하나를 연결할 수 있어요.
          </p>
        </div>
        <Input
          variant="dialog"
          label="저장소"
          placeholder="Plint-dev/plint-frontend"
          value={repo}
          error={repoError}
          onChange={(event) => setRepo(event.target.value)}
        />
        <Input
          variant="dialog"
          type="password"
          autoComplete="off"
          label="액세스 토큰"
          placeholder="ghp_..."
          hint="저장소 읽기 · 웹훅 관리 권한이 있는 토큰"
          value={token}
          onChange={(event) => setToken(event.target.value)}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button
            type="submit"
            disabled={!parsed || !token.trim()}
            isLoading={isSubmitting}
          >
            연결
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default GithubConnectDialog;
