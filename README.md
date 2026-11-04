# plint-frontend

> 기획서의 요구사항 충돌을 AI가 찾아 주고, 팀이 이슈로 논의·결정해 원문까지 고치는 기획 검토 서비스, `Plint`의 프론트엔드 레포지토리입니다.

🔗 **배포 링크** · https://plint.site

## 📚 컨벤션

작업 전에 아래 문서를 확인해주세요.

📝 [커밋 컨벤션](COMMIT_CONVENTION.md)<br>
🌿 [브랜치 컨벤션](BRANCH_CONVENTION.md)<br>
🔀 [PR 템플릿](.github/PULL_REQUEST_TEMPLATE.md)<br>
📌 [이슈 템플릿](.github/ISSUE_TEMPLATE.md)

---

## 📑 목차

<details>
<summary>목차 세부내용 확인하기</summary>

- [plint-frontend](#plint-frontend)
  - [📚 컨벤션](#-컨벤션)
  - [📑 목차](#-목차)
  - [✨ 주요 기능](#-주요-기능)
    - [👥 사용자 역할](#-사용자-역할)
  - [🛠 기술 스택](#-기술-스택)
  - [📁 폴더 구조](#-폴더-구조)
    - [📌 폴더 사용 기준](#-폴더-사용-기준)
  - [🌿 Git 브랜치 전략](#-git-브랜치-전략)
  - [📝 커밋 컨벤션](#-커밋-컨벤션)
  - [🔀 PR 규칙](#-pr-규칙)
  - [🧩 코드 컨벤션](#-코드-컨벤션)
    - [도메인 용어](#도메인-용어)
    - [네이밍 규칙](#네이밍-규칙)
    - [컴포넌트 작성 규칙](#컴포넌트-작성-규칙)
    - [import 순서](#import-순서)
    - [⚠️ 구현 시 유의사항](#-구현-시-유의사항)
    - [API 요청 · 서버 데이터](#api-요청--서버-데이터)
  - [⚙️ 개발환경 세팅](#-개발환경-세팅)
    - [요구 사항](#요구-사항)
    - [설치 및 실행](#설치-및-실행)
    - [스크립트](#스크립트)
    - [환경 변수](#환경-변수)
    - [배포](#배포)

</details>

---

## ✨ 주요 기능

| 기능                      | 설명                                                                                                       |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 기획서 올리기 · 추출 확인 | PDF 또는 텍스트 업로드, 표 · 2단처럼 옮기기 애매한 부분만 골라 확인                                        |
| 원문 검토                 | AI가 뽑은 요구사항(R-번호)을 원문에 밑줄로 표시, 충돌 이슈를 옆 패널에서 확인                              |
| 충돌 탐지                 | 상호 모순 · 수치 불일치 · 우선순위 충돌 · 모호한 표현 · 누락 · 실현 어려움 · 팀 규칙 위반 · 법·규제 리스크 |
| 버전 관리                 | 새 버전 확인(같은 문장 / 새 문장 매칭), 버전 비교                                                          |
| 요구사항                  | 분야 · 우선순위 관리, AI 추천 우선순위는 확정 전까지 회색                                                  |
| 이슈 · 결정               | 쟁점 → AI 참고 선택지 → 의견 요청 · 의견 → 수정안 → 승인 / 반려 / 보류, 승인 시 원문 반영                  |
| 태스크 · GitHub           | 요구사항 기반 AI 태스크 생성, 기획 변경 시 갱신안 제안, PR 연결 · 상태 확인                                |
| 일정                      | 팀 · 개인 일정, 기획서 버전 · 이슈 기한 · 태스크 함께 표시                                                 |
| 사용자 피드백             | 공개 폼 · 스토어 리뷰 자동 수집, AI 분류 · 주제 · 급증 감지, 피드백에서 이슈 올리기                        |
| 팀 규칙                   | 팀 규칙 · 법·규제 규칙 등록, 바뀌면 자동 재검사                                                            |
| 알림                      | 화면 알림 + 메일, 종류별 즉시 / 요약 / 끄기                                                                |
| 팀원 모집 · 팀 찾기       | 공고 · 지원 · 면접 시간 조율                                                                               |

### 👥 사용자 역할

권한은 **역할(관리자 여부)** 과 **직무** 두 축으로 정합니다. 둘은 서로 독립입니다.

| 역할        | 권한                                                                                                            |
| ----------- | --------------------------------------------------------------------------------------------------------------- |
| 대표 관리자 | 관리자 권한 + 초대 · 멤버 승인, 관리자 추가 · 해제 · 대표 위임, 팀 규칙 · 팀 설정 · 피드백 설정, 팀원 모집 공고 |
| 관리자      | 이슈 승인 / 반려 / 보류, 의견 요청, 담당자 · 결정 기한 변경 (여러 명 가능)                                      |
| 제안자      | 관리자가 아닌 멤버 전부. 이슈 올리기, 의견 요청 받은 이슈에 의견 쓰기 (화면에는 표시하지 않음)                  |

| 직무                   | 보이는 메뉴                                                    |
| ---------------------- | -------------------------------------------------------------- |
| 기획                   | 홈 · 기획서 · 요구사항 · 이슈 · 일정 · 피드백 · 팀 규칙 · 멤버 |
| 개발 (프론트 · 백엔드) | 홈 · 기획서 · 태스크 · 이슈 · 일정 · 피드백 · 팀 규칙 · 멤버   |
| 디자인 · QA            | 기획서 · 이슈                                                  |

- 직무는 한 사람이 여러 개 가질 수 있고, 메뉴는 **직무를 합쳐서** 보여줍니다
- 기획서 메뉴는 모든 직무에 보입니다. 기획이 아니면 "원문 검토"가 **"원문 확인"**으로 보이고, 읽기 · 요구사항 제안만 할 수 있습니다. 버전 비교는 **기획**만 봅니다
- 관리자여도 직무가 없으면 그 메뉴는 안 보입니다 (예: 관리자인 개발자는 요구사항 X)
- 기획서 올리기 · 원문 수정 · 요구사항 우선순위 확정 · 요구사항이 걸린 이슈 결정은 **관리자 + 기획**만
- 원문에서 요구사항 추가는 **기획**이면 가능 (관리자가 아니어도). 기획이 아니면 요구사항 문장에서 **요구사항 제안** → 이슈로 올라가고 관리자 + 기획이 결정

---

## 🛠 기술 스택

| 구분            | 사용 기술        |
| --------------- | ---------------- |
| Framework       | React `19`       |
| Build Tool      | Vite             |
| Language        | TypeScript       |
| Routing         | React Router 8   |
| Styling         | Tailwind CSS     |
| Server State    | TanStack Query   |
| Client State    | Zustand          |
| HTTP Client     | Axios            |
| Lint / Format   | ESLint, Prettier |
| Package Manager | pnpm             |

**선택 이유**

| 기술               | 이유                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| React + Vite (SPA) | 모든 화면이 로그인 뒤에 있고 외부 공유가 없어 SEO 불필요 — SSR 없이 SPA로 단순하게                                 |
| TanStack Query     | AI 작업이 `202 + jobId`로 끝나 상태 폴링이 많음 → `refetchInterval`로 처리, 결정 · 갱신안 적용 뒤 관련 목록 무효화 |
| Zustand            | 기획서 올리기 · 새 버전 확인 · 갱신안 적용처럼 여러 단계로 이어지는 입력 상태만 관리                               |
| Axios              | Access Token 헤더 주입 + 401 `AUTH_EXPIRED` 시 refresh 후 재요청을 인터셉터 한 곳에서 처리                         |

---

## 📁 폴더 구조

```
plint-frontend/
├── public/
├── src/
│   ├── main.tsx                  # 앱 진입점
│   ├── app/
│   │   ├── App.tsx               # Provider 등록 (QueryClient, Router)
│   │   ├── router.tsx            # 라우트 정의
│   │   └── guards/               # RequireAuth, RequireJob, RequireAdmin
│   │
│   ├── pages/                    # 라우트 단위 화면 — 조립만 담당
│   │   ├── auth/                 # 01 로그인 · 가입 · 초대
│   │   ├── home/                 # 02 홈
│   │   ├── document/             # 03 올리기 · 04 원문 검토 · 05 비교 · 06 새 버전
│   │   ├── requirement/          # 08 요구사항 (기획 전용)
│   │   ├── issue/                # 09 이슈 · 결정
│   │   ├── task/                 # 10 태스크 · 11 태스크 상세 (개발 전용)
│   │   ├── schedule/             # 12 일정
│   │   ├── feedback/             # 13 사용자 피드백
│   │   ├── team-rule/            # 14 팀 규칙
│   │   ├── member/               # 15 멤버 · 역할 · 팀 설정
│   │   ├── onboarding/           # 16 가입 후 선택 · 19 합류 첫 화면
│   │   ├── recruit/              # 17 팀원 모집
│   │   ├── find-team/            # 18 팀 찾기
│   │   └── NotFoundPage.tsx
│   │
│   ├── components/
│   │   ├── ui/                   # Button, Input, Select, Modal, Toast, Tabs, Pagination, StatusDot
│   │   └── layout/               # Sidebar, Header, PageLayout
│   │
│   ├── features/                 # 도메인 단위 모듈 (components / hooks / api)
│   │   ├── auth/
│   │   ├── team/
│   │   ├── document/
│   │   ├── requirement/
│   │   ├── issue/
│   │   ├── task/
│   │   ├── github/
│   │   ├── schedule/
│   │   ├── feedback/
│   │   ├── teamRule/
│   │   ├── notification/
│   │   ├── aiJob/                # AI 작업 상태 폴링
│   │   └── matching/
│   │
│   ├── lib/
│   │   ├── axios.ts              # axios 인스턴스 + 토큰 · refresh 인터셉터
│   │   ├── apiError.ts           # 서버 공통 에러 응답 → ApiError 변환
│   │   ├── queryClient.ts        # TanStack Query 클라이언트
│   │   └── permission.ts         # 역할 × 직무 권한 판단 함수
│   │
│   ├── store/                    # Zustand 전역 상태
│   │   ├── authStore.ts          # 로그인 사용자 · 현재 팀 · 역할 · 직무
│   │   └── uploadStore.ts        # 기획서 올리기 단계 상태
│   │
│   ├── styles/
│   │   └── globals.css           # Tailwind 진입점 + 폰트 · 색 토큰
│   │
│   └── types/
│       ├── api.ts                # ApiResponse, PageResponse
│       └── code.ts               # 서버 코드 값 (ISSUE_STATUS 등)
│
├── .env.example
├── eslint.config.js
├── vite.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

### 📌 폴더 사용 기준

| 폴더            | 기준                                                                       |
| --------------- | -------------------------------------------------------------------------- |
| `pages/`        | 라우트 · 화면 조립만 담당, 화면 로직은 `features/`에                       |
| `app/guards`    | 로그인 · 직무 · 관리자 확인은 라우트 가드에서 — 화면 안에서 따로 막지 않음 |
| `features/`     | 도메인 단위로 `components` / `hooks` / `api` 배치, 공유 시점에 승격        |
| `components/ui` | 도메인 지식 없는 순수 UI만, 특정 화면 전용은 `features/`에                 |
| `store/`        | 화면 간 유지되는 플로우 상태만, 서버 데이터는 TanStack Query               |
| `types/code.ts` | 서버 코드 값은 DB 설계서 6장과 같은 값으로 한 곳에서만 정의                |

---

## 🌿 Git 브랜치 전략

브랜치 이름은 `type/작업-요약` 형태로 짓습니다. 작업 요약은 **영문 소문자 + 하이픈(-)** 을 사용합니다.

```
feat/login-screen
fix/duplicate-notification
refactor/api-client
docs/readme-update
```

- **`main`**: 기본 브랜치. 직접 푸시하지 않고 **PR을 통해서만** 변경합니다 (브랜치 보호 규칙 적용 중)
- **작업 브랜치**: 항상 최신 `main`에서 분기해서 작업합니다
- 접두사 `type`은 **커밋 type과 동일한 기준**을 따릅니다 (`feat` `fix` `refactor` `style` `docs` `test` `chore` `ci`)

**작업 흐름**

1. 최신 `main`에서 작업 브랜치 생성 (`git switch main && git pull && git switch -c feat/login-screen`)
2. 작업 후 커밋 · 푸시 (커밋 컨벤션 준수)
3. PR 작성 (PR 템플릿에 맞춰)
4. 리뷰 · 승인 후 `main`에 머지
5. **머지된 브랜치는 삭제** (GitHub 머지 화면의 Delete branch 버튼)

- 하나의 브랜치에는 **하나의 작업**만 담습니다 (오래 살아있을수록 충돌이 커짐)
- 오래 유지해야 한다면 주기적으로 `main`을 머지해 최신 상태 유지

> 자세한 내용은 [브랜치 컨벤션](BRANCH_CONVENTION.md) 참고

---

## 📝 커밋 컨벤션

기본 형식은 `type: 작업 요약` 입니다.

- 제목은 **한글로 작성해도 됩니다** (팀 기본은 한글)
- 제목은 50자 이내로, 마침표 없이 끝냅니다
- "추가했음", "수정함" 같은 과거형보다 **"추가", "수정" 같은 명사형**으로 끝냅니다
- 제목만으로 부족하면 한 줄 비우고 본문 작성 — **무엇을**은 제목에, **왜**는 본문에

```
feat: 로그인 화면 구현
fix: 알림 중복 표시 수정
docs: PR 템플릿 추가
```

| type       | 사용 시점                                 |
| ---------- | ----------------------------------------- |
| `feat`     | 새로운 기능 추가                          |
| `fix`      | 버그 수정                                 |
| `refactor` | 기능 변화 없는 코드 구조 개선             |
| `style`    | 코드 포맷팅, 세미콜론 등 (동작 변화 없음) |
| `docs`     | 문서 추가/수정 (README, 템플릿 등)        |
| `test`     | 테스트 코드 추가/수정                     |
| `chore`    | 빌드 설정, 패키지 관리 등 잡무            |
| `ci`       | CI/CD 워크플로우 관련 변경                |

- 하나의 커밋에는 **하나의 목적**만 담습니다 (여러 type이 섞이면 커밋 분리)
- PR 제목도 커밋과 같은 `type: 작업 요약` 형식을 사용합니다

> 자세한 내용은 [커밋 컨벤션](COMMIT_CONVENTION.md) 참고

---

## 🔀 PR 규칙

- PR 제목은 커밋과 같은 `type: 작업 요약` 형식 (예: `feat: 로그인 화면 구현`)
- PR 생성 시 [PR 템플릿](.github/PULL_REQUEST_TEMPLATE.md)이 자동으로 불러와집니다. 아래 항목을 채워주세요.

| 섹션              | 작성 내용                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| 📋 작업 내용      | 이 PR에서 한 작업을 한두 문장으로 요약                                                            |
| 🔍 주요 변경 사항 | 주요 변경 사항을 목록으로                                                                         |
| 🎨 디자인         | 기준이 된 Figma 화면 링크 (화면 번호 포함, 예: `09b 이슈 상세`), 시안과 다르게 구현한 부분과 이유 |
| 🧪 테스트 방법    | 리뷰어가 변경을 확인하는 방법 (확인한 역할 · 직무 조합 포함)                                      |
| 🔗 관련 이슈      | 관련 이슈 연결 (예: `Closes #12`)                                                                 |
| 💬 리뷰어에게     | 집중 리뷰 요청·고민 지점 (없으면 삭제)                                                            |
| ✅ 체크리스트     | 커밋 컨벤션 · 로컬 동작 · UI 확인 · console.log 제거 · 불필요한 주석 정리 · 이슈 연결             |

- 리뷰 · 승인 후 `main`에 머지하고 **머지된 브랜치는 삭제**합니다

---

## 🧩 코드 컨벤션

### 도메인 용어

한글 개념과 코드 표기를 1:1로 고정합니다. 같은 대상을 다르게 부르면 API·타입·폴더명이 전부 어긋납니다.

| 개념             | 표기                         | 비고                                                |
| ---------------- | ---------------------------- | --------------------------------------------------- |
| 팀               | `team`                       | 권한 단위                                           |
| 팀 멤버          | `teamMember`                 | 계정(`user`)과 팀의 연결                            |
| 관리자           | `admin`                      | `isAdmin`. "결정자" 용어 사용 금지                  |
| 대표 관리자      | `owner`                      | `isOwner`                                           |
| 제안자           | —                            | 별도 표기 없음, `isAdmin === false`. 화면 표시 금지 |
| 직무             | `job`                        | `PLANNER` `FRONTEND` `BACKEND` `DESIGN` `QA`        |
| 분야             | `field`                      | `POLICY` `UX` `TECH`                                |
| 프로젝트         | `project`                    |                                                     |
| 기획서 버전      | `documentVersion`            | `v2.1` = `major` · `minor`                          |
| 요구사항         | `requirement`                | 화면 번호 `R-03`                                    |
| 이슈             | `issue`                      | 화면 번호 `I-05`, `conflict` 혼용 금지              |
| 결정             | `decision`                   | 이슈 번호를 그대로 씀                               |
| 의견 · 의견 요청 | `opinion` · `opinionRequest` |                                                     |
| AI 참고 선택지   | `issueOption`                |                                                     |
| 태스크           | `task`                       | 화면 번호 `T-08`, `T-08-1`                          |
| 태스크 갱신안    | `taskUpdate`                 |                                                     |
| 일정             | `event`                      | `schedule`은 메뉴 · 폴더명에만                      |
| 사용자 피드백    | `feedback`                   |                                                     |
| 팀 규칙          | `teamRule`                   |                                                     |
| 모집 공고 · 지원 | `jobPost` · `application`    |                                                     |
| AI 작업          | `aiJob`                      |                                                     |

### 네이밍 규칙

| 대상            | 규칙                                  | 예시                                     |
| --------------- | ------------------------------------- | ---------------------------------------- |
| 컴포넌트 파일   | PascalCase                            | `IssueRow.tsx`                           |
| 페이지 파일     | PascalCase + `Page`                   | `IssueDetailPage.tsx`                    |
| 훅 파일         | camelCase                             | `useIssueList.ts`                        |
| 유틸 파일       | camelCase                             | `formatDeadline.ts`                      |
| 타입/인터페이스 | PascalCase                            | `IssueItem`, `TeamMember`                |
| 변수/함수       | camelCase                             | `isDecided`, `fetchIssues`               |
| 불리언          | `is` / `has` / `can` 접두             | `isAdmin`, `hasRequirement`, `canDecide` |
| 상수            | UPPER_SNAKE_CASE                      | `MAX_FILE_SIZE_MB`                       |
| 서버 코드 값    | 서버와 동일한 UPPER_SNAKE_CASE 문자열 | `'DISCUSSION'`, `'PENDING_APPROVAL'`     |
| 라우트 폴더     | kebab-case                            | `pages/team-rule/`                       |
| CSS 클래스      | Tailwind 유틸 우선                    | —                                        |

### 컴포넌트 작성 규칙

- 함수형 컴포넌트 + 화살표 함수 사용
- `export default`는 파일 하단에
- Props 타입은 `interface`로 별도 선언
- 한 파일에 하나의 컴포넌트 원칙
- 권한 판단은 `lib/permission.ts` 함수로만 — 컴포넌트 안에서 `isAdmin && jobs.includes(...)`를 직접 조합하지 않음
- 도메인 전용 타입은 `features/` 내부, 공유 타입만 `types/`에

```tsx
// ✅ 올바른 예시
interface IssueRowProps {
  issueId: number;
  label: string; // 서버가 내려준 "I-05"
  title: string;
  status: IssueStatus;
  deadline?: string;
  onSelect: (id: number) => void;
}

const IssueRow = ({
  issueId,
  label,
  title,
  status,
  deadline,
  onSelect,
}: IssueRowProps) => {
  // 행 전체가 클릭 대상이면 button으로 감싸 키보드 접근 보장
  return (
    <button type="button" onClick={() => onSelect(issueId)}>
      <span>{label}</span>
      <h3>{title}</h3>
      <StatusDot status={status} />
      {deadline && <time dateTime={deadline}>{formatDeadline(deadline)}</time>}
    </button>
  );
};

export default IssueRow;
```

### import 순서

```tsx
// 1. React 관련
import { useState } from 'react';

// 2. 외부 라이브러리
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';

// 3. 내부 절대경로 (features, components, store, lib, ...)
import IssueRow from '@/features/issue/components/IssueRow';
import { fetchIssues } from '@/features/issue/api';
import Button from '@/components/ui/Button';
import { useAuthStore } from '@/store/authStore';
import { canDecideIssue } from '@/lib/permission';

// 4. 타입
import type { IssueItem } from '@/features/issue/types';
```

- 절대경로 별칭 `@/` 사용, 상위 폴더 접근(`../../`) 금지

### ⚠️ 구현 시 유의사항

기획 단계에서 확정된 제약입니다.

| 항목           | 제약                                                                                                |
| -------------- | --------------------------------------------------------------------------------------------------- |
| 메뉴 노출      | 직무 기준. 요구사항 = 기획만, 태스크 = 개발만, 기획서 = 모두(버전 비교는 기획만) (관리자여도 동일)  |
| 이슈 결정 버튼 | 요구사항이 걸린 이슈 = 관리자 + 기획, 안 걸린 이슈 = 관리자 누구나                                  |
| 용어           | 화면에 "결정자" · "제안자" 표시 금지. 코드에서도 "결정자" 금지, 제안자는 `isAdmin === false`로 판단 |
| 번호 표기      | `R-03` · `I-05` · `T-08-1`, PR만 `#38`. 서버가 준 `label`을 그대로 표시 (직접 조합 X)               |
| 이전 버전      | 최신 버전만 편집, 이전 버전은 읽기 전용                                                             |
| AI 추천        | 확정 전 우선순위 등 AI 추천값은 회색으로 구분                                                       |
| AI 작업        | `202 + jobId` 응답 → `/ai-jobs/{jobId}` 폴링, 실패 시 다시 시도 버튼                                |
| 갱신안 적용    | 적용 후 5초 동안 실행 취소 가능                                                                     |
| 파일 업로드    | PDF만, 50MB 이하. 스캔 · 암호 PDF는 서버 에러 코드로 안내                                           |
| 외부 공유      | 기획서 외부 공유 기능 없음 (회사 자산)                                                              |
| 시간           | 서버는 UTC, 화면 표시는 Asia/Seoul                                                                  |
| 디자인         | 파란색은 주요 버튼 · 링크만 (화면당 주요 버튼 1개), 상태는 점 + 글자, 폰트 IBM Plex Sans KR         |
| 화면 문구      | 화면 안에 동작 설명 문구 넣지 않음                                                                  |

### API 요청 · 서버 데이터

| 위치                 | 역할                                                                                          |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `lib/axios.ts`       | `http.get/post/...` — `/api/v1` · `Authorization` · 쿠키를 붙이고 공통 응답에서 `data`만 반환 |
| `lib/apiError.ts`    | 실패는 모두 `ApiError(status, code, message)`로 throw. 화면 문구는 `getErrorMessage`          |
| `lib/queryClient.ts` | TanStack Query 기본값 (4xx는 재시도 안 함, 창 포커스 때 다시 부르지 않음)                     |
| `store/authStore.ts` | Access Token (메모리에만). Refresh Token은 서버가 httpOnly 쿠키로 관리                        |

**토큰 재발급**

- 응답이 `AUTH_401_TOKEN_EXPIRED`면 `AUTH-07` 재발급 후 원래 요청을 한 번 다시 보냅니다
- 여러 요청이 동시에 만료돼도 재발급은 한 번만 보내고, 나머지는 그 결과를 기다립니다
- 재발급도 401이면(`AUTH_401_REFRESH_EXPIRED`) 토큰 · 캐시를 지우고 `/login`으로 이동합니다
- 새로고침 · Google 로그인 콜백처럼 토큰이 없을 때는 `refreshAccessToken()`을 직접 부릅니다

**목업 → API로 바꾸는 방법**

화면은 `src/mocks` 대신 `features/<도메인>`의 훅을 씁니다. 요청 함수와 훅을 나눠 둡니다.

```ts
// features/issue/api.ts — 요청 함수 (명세서 API ID를 주석으로)
export const issueApi = {
  // ISS-01 이슈 목록 조회
  getList: (projectId: number, params: IssueListParams) =>
    http.get<PageResponse<IssueSummary>>(`/projects/${projectId}/issues`, {
      params,
    }),
  // ISS-10 이슈 결정
  decide: (issueId: number, body: DecideRequest) =>
    http.post<void>(`/issues/${issueId}/decision`, body),
};

// features/issue/hooks.ts — 쿼리 키는 도메인마다 한 곳에서
export const issueKeys = {
  all: ['issue'] as const,
  list: (projectId: number, params: IssueListParams) =>
    [...issueKeys.all, 'list', projectId, params] as const,
};

export const useIssueList = (projectId: number, params: IssueListParams) =>
  useQuery({
    queryKey: issueKeys.list(projectId, params),
    queryFn: () => issueApi.getList(projectId, params),
  });

export const useDecideIssue = (issueId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: DecideRequest) => issueApi.decide(issueId, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: issueKeys.all }),
  });
};
```

- 에러 문구는 화면에서 코드별로 고릅니다: `getErrorMessage(error, { ISSUE_409_ALREADY_DECIDED: '이미 결정된 이슈예요.' })` — 없는 코드는 서버 `message`
- API로 바꾼 화면의 목업은 `src/mocks`에서 지웁니다 (다른 화면이 아직 쓰면 남김)
- 요청 · 응답 타입은 노션 API 명세서 필드 이름 그대로 `features/<도메인>/types.ts`에 둡니다

---

## ⚙️ 개발환경 세팅

### 요구 사항

| 항목    | 버전                               |
| ------- | ---------------------------------- |
| Node.js | `22.22` 이상 (React Router 8 요구) |
| pnpm    | 미설치 시 `corepack enable pnpm`   |

### 설치 및 실행

```bash
# 저장소 클론
git clone https://github.com/Plint-dev/plint-frontend.git
cd plint-frontend

# 의존성 설치
pnpm install

# 환경 변수 설정
cp .env.example .env.local

# 개발 서버 실행
pnpm dev
```

- 기본 접속 주소: `http://localhost:5173`
- 로그인 · API 확인에는 [plint-backend](https://github.com/Plint-dev/plint-backend) 서버가 필요합니다

### 스크립트

| 명령어              | 설명                                     |
| ------------------- | ---------------------------------------- |
| `pnpm dev`          | 개발 서버 실행                           |
| `pnpm build`        | 프로덕션 빌드                            |
| `pnpm preview`      | 빌드 결과물 미리보기 (`build` 선행 필요) |
| `pnpm lint`         | 린트 검사                                |
| `pnpm format`       | 코드 포맷팅 (Prettier)                   |
| `pnpm format:check` | 포맷 검사만 (CI에서 사용)                |

### 환경 변수

- `.env.example`을 복사해 `.env.local`로 사용
- **실제 값은 커밋 금지**
- `VITE_` 접두사 변수는 빌드 결과물에 포함되어 **브라우저에 노출** → 시크릿 키는 프론트에 두지 않음 (Google 로그인 · OpenAI 키는 백엔드에서 처리)

| 변수명                  | 필수 | 노출 범위 | 설명                                                                                          |
| ----------------------- | ---- | --------- | --------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`     |      | Client    | API 서버 주소 (`https://{host}`, `/api/v1`은 자동으로 붙음). 비우면 프론트와 같은 주소로 요청 |
| `VITE_API_PROXY_TARGET` |      | 개발 서버 | `pnpm dev`에서 `/api` 요청을 넘길 백엔드 주소 (기본 `http://localhost:8080`)                  |

- 백엔드에 CORS 설정이 없어 로컬에서는 `VITE_API_BASE_URL`을 비우고 Vite 프록시로 붙습니다 (Refresh 쿠키도 같은 주소로 받음)

### 배포

`main`에 push되면(PR 머지 포함) GitHub Actions(`.github/workflows/deploy.yml`)가 검사 · 빌드 후 `dist/` 안의 파일을 운영 서버에 올립니다.

| 항목      | 내용                                                                                                      |
| --------- | --------------------------------------------------------------------------------------------------------- |
| 서버      | EC2 한 대 · Docker compose (Nginx · Spring · PostgreSQL · Redis), 프론트와 API가 같은 도메인 `plint.site` |
| 올리는 곳 | 서버 `~/plint/frontend/` (Nginx가 바로 서빙, 재시작 불필요)                                               |
| 수동 실행 | Actions → Deploy → Run workflow                                                                           |
| 확인      | 배포 뒤 `https://plint.site/`가 새 JS 파일을 가리키는지, `/login`이 열리는지 자동 확인                    |

- 배포에는 **배포 전용 SSH 키**만 씁니다. 서버 접속 키(`plint-key.pem`)는 GitHub에 올리지 않습니다
- 배포 전용 키는 서버에서 `rrsync`로 `~/plint/frontend`에만 쓸 수 있게 제한돼 있어 셸 접속 · 다른 폴더 접근이 안 됩니다
- 비밀 키는 GitHub 시크릿에만 둡니다

| 시크릿               | 내용                                                            |
| -------------------- | --------------------------------------------------------------- |
| `DEPLOY_SSH_KEY`     | 배포 전용 비밀 키                                               |
| `DEPLOY_HOST`        | `plint.site`                                                    |
| `DEPLOY_KNOWN_HOSTS` | 서버 ED25519 호스트 키 줄 (`ssh-keyscan -t ed25519 plint.site`) |

- `DEPLOY_KNOWN_HOSTS`는 배포 서버를 확인하는 기준이라, 등록 전에 **지문을 따로 대조**합니다. `ssh-keyscan`은 서버를 인증하지 않아 이 단계를 건너뛰면 가짜 서버의 키가 등록될 수 있습니다
  1. 서버에 접속해서: `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`
  2. 로컬에서: `ssh-keyscan -t ed25519 plint.site | ssh-keygen -lf -`
  3. 두 `SHA256:` 지문이 같을 때만 2번의 `ssh-keyscan` 결과를 시크릿에 등록

**되돌리기**: 이전 커밋으로 되돌리는 PR을 머지하거나, Actions에서 이전 실행을 `Re-run`하면 그 시점 빌드가 다시 올라갑니다.
