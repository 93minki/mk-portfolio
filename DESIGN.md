---
name: 93minki.dev
description: 프론트엔드 개발자의 실무 경력과 기술 사례를 근거와 함께 기록한 웹 포트폴리오
colors:
  signal-blue: "#1d4ed8"
  signal-blue-dark: "#93b4ff"
  signal-fill: "#1d4ed8"
  signal-fill-text: "#ffffff"
  canvas: "#f8fafc"
  canvas-dark: "#111827"
  sheet: "#ffffff"
  sheet-dark: "#1c2635"
  sheet-subtle: "#f1f5f9"
  sheet-subtle-dark: "#182231"
  sheet-hover: "#e8eef6"
  sheet-hover-dark: "#263447"
  rule: "#d7dfe9"
  rule-dark: "#374151"
  ink: "#142033"
  ink-dark: "#f8fafc"
  ink-muted: "#475569"
  ink-muted-dark: "#cbd5e1"
  ink-quiet: "#526174"
  ink-quiet-dark: "#a8b4c5"
  status-neutral: "#e2e8f0"
  status-neutral-dark: "#263447"
  status-neutral-text: "#475569"
  status-neutral-text-dark: "#cbd5e1"
  status-positive: "#dcfce7"
  status-positive-dark: "#173b32"
  status-positive-text: "#166534"
  status-positive-text-dark: "#86efac"
typography:
  display:
    fontFamily: "Inter, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "56px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Inter, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  page-title:
    fontFamily: "Inter, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1.375
  title:
    fontFamily: "Inter, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.375
  metric:
    fontFamily: "Inter, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.375
  body:
    fontFamily: "Inter, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.75
  body-compact:
    fontFamily: "Inter, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.87
  prose:
    fontFamily: "Inter, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.8
  label:
    fontFamily: "Inter, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.5
  meta:
    fontFamily: "Inter, Pretendard, Apple SD Gothic Neo, Noto Sans KR, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.625
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  2xl: "16px"
  full: "9999px"
spacing:
  gutter-mobile: "16px"
  gutter-tablet: "24px"
  gutter-desktop: "32px"
  card-pad: "20px"
  card-pad-wide: "24px"
  card-pad-feature: "32px"
  section-gap: "64px"
  section-gap-wide: "96px"
  tap-target: "44px"
components:
  button-primary:
    backgroundColor: "{colors.signal-fill}"
    textColor: "{colors.signal-fill-text}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "8px 20px"
    height: "44px"
  button-outline:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "8px 20px"
    height: "44px"
  button-outline-hover:
    backgroundColor: "{colors.sheet-hover}"
  text-link:
    textColor: "{colors.signal-blue}"
    typography: "{typography.label}"
    height: "44px"
  tech-tag:
    backgroundColor: "{colors.sheet-subtle}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  card:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.2xl}"
    padding: "24px"
  metric-tile:
    backgroundColor: "{colors.sheet-subtle}"
    textColor: "{colors.signal-blue}"
    typography: "{typography.metric}"
    rounded: "{rounded.xl}"
    padding: "24px"
  badge-current:
    backgroundColor: "{colors.status-positive}"
    textColor: "{colors.status-positive-text}"
    rounded: "{rounded.md}"
    padding: "4px 8px"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
---

# Design System: 93minki.dev

## Overview

**Creative North Star: "The Engineer's Case File" (엔지니어의 사례 노트)**

이 사이트는 기술 사례를 차분히 기록한 문서처럼 읽혀야 한다. 면접관이 펼쳐 보는 것은 작품 전시가 아니라 사례 파일이다. 어떤 문제가 있었고, 어떤 제약에서 무엇을 골랐으며, 결과가 어땠는지가 정돈된 틀에 놓인다. 장식은 없고, 정보 위계와 근거 표기가 디자인의 전부다.

화면은 옅은 종이색 바탕(canvas) 위에 흰 시트(sheet)를 얹고 얇은 선(rule)으로 나눈다. 색은 거의 쓰지 않는다. Signal Blue 하나가 링크, 성과 수치, 이름 강조처럼 "여기를 보라"는 자리에서만 켜진다. 그림자로 띄우지 않고 면의 명도 차이와 테두리로 층을 만든다. 한국어 본문은 단어 단위로 줄을 바꾸고(`word-break: keep-all`) 넉넉한 행간으로 오래 읽어도 피곤하지 않게 한다.

거부하는 것: 네온 그라데이션·터미널 흉내·글래스모피즘 같은 흔한 개발자 포트폴리오 장식, 그림자로 띄우거나 hover 때 위로 뜨는 카드, 같은 비중으로 뿌린 Featured 배지와 카드마다 여러 개인 버튼, 한영 병기 제목이나 대문자 영어 eyebrow 같은 장식용 영어.

**Key Characteristics:**
- 강조색 하나(Signal Blue), 나머지는 차가운 회청색 중립
- 평면 구조: 층은 면 명도와 1px 선으로만
- 근거가 수치 바로 옆에 붙는 성과 타일
- 한국어 가독성 우선: keep-all 줄바꿈, 1.75~1.8 행간, 800px 본문 폭
- 라이트/다크 두 테마가 같은 역할 이름을 공유

## Colors

차가운 회청색 중립 위에 파랑 하나만 켜지는 절제된 팔레트다. 모든 색은 `app/tailwind.css`의 CSS 변수(`:root`, `.dark`)가 원본이고, Tailwind에서 `bg-surface`, `text-accent`처럼 역할 이름으로 쓴다.

### Primary
- **Signal Blue** (#1d4ed8, 다크 #93b4ff, 변수 `--accent`): 텍스트 링크, Hero 이름 강조, 성과 수치, 인용 왼쪽 선, 포커스 링(`--focus-ring`). 다크에서는 어두운 바탕에서 대비를 맞추려고 밝은 파랑으로 바뀐다.
- **Signal Fill** (#1d4ed8 / 흰 글자, 변수 `--primary`, `--primary-foreground`): 채워진 주요 버튼 한 곳(Hero의 첫 연락 버튼, 관리자 저장 버튼)에만 쓴다. 다크에서도 같은 값을 유지한다.

### Neutral
- **Canvas** (#f8fafc / 다크 #111827, `--background`): 페이지 바탕과 sticky 헤더.
- **Sheet** (#ffffff / 다크 #1c2635, `--surface`): 카드, 목록, 입력 필드.
- **Sheet Subtle** (#f1f5f9 / 다크 #182231, `--surface-subtle`): 기술 태그, 성과 타일, 이미지 자리, 코드·표 머리.
- **Sheet Hover** (#e8eef6 / 다크 #263447, `--surface-hover`): 버튼과 목록 행의 hover.
- **Rule** (#d7dfe9 / 다크 #374151, `--border`): 카드 테두리, 구분선.
- **Ink** (#142033 / 다크 #f8fafc, `--foreground`): 제목과 본문 강조.
- **Ink Muted** (#475569 / 다크 #cbd5e1, `--muted-foreground`): 본문 문단, 설명.
- **Ink Quiet** (#526174 / 다크 #a8b4c5, `--secondary-foreground`): 기간, 분류, 날짜 같은 메타 정보.

### Status
- **Status Positive** (배경 #dcfce7, 글자 #166534 / 다크 #173b32, #86efac): "재직 중", 배포·운영 중 상태.
- **Status Neutral** (배경 #e2e8f0, 글자 #475569 / 다크 #263447, #cbd5e1): 중단·미배포 등 나머지 상태.

### Named Rules
**The One Signal Rule.** 강조색은 Signal Blue 하나뿐이다. 새 색을 더하지 않고, 파랑은 링크·수치·포커스처럼 시선을 보내야 할 자리에만 켠다. 한 화면에서 채워진 파란 버튼은 하나다.

**The Role Name Rule.** 공개 화면에서는 `blue-600`, `gray-50` 같은 Tailwind 기본 팔레트를 직접 쓰지 않고 역할 토큰(`bg-surface`, `text-muted-foreground`)만 쓴다. 그래야 두 테마가 함께 맞는다.

## Typography

**Sans:** Inter(Google Fonts, 가변 굵기)에 한국어는 Pretendard → Apple SD Gothic Neo → Noto Sans KR 순으로 폴백한다. 글꼴 하나로 모든 위계를 굵기와 크기로 만든다. 세리프나 모노스페이스 표시 글꼴은 없다(코드 블록만 브라우저 기본 모노).

### Hierarchy
- **Display** (700, 34px → md 48px → lg 56px, 행간 1.25, 자간 -0.025em): Hero 타이틀 한 곳. 둘째 줄이나 이름은 Signal Blue.
- **Page Title** (700, 30px → md 40px, 행간 1.375): 프로젝트 상세 제목.
- **Headline** (700, 28px → md 36px, 행간 1.25, 자간 -0.025em): 섹션 제목(실무 경력, 기술 역량, 주요 프로젝트, 블로그).
- **Title** (700, 20px, 행간 1.375): 프로젝트 카드 제목. 경력 카드의 회사명은 22px → md 24px. 그룹 소제목은 600, 18px → md 20px.
- **Metric** (700, 24px → lg 28px, Signal Blue): 성과 타일의 수치.
- **Body** (400, 16px, 행간 1.75, Ink Muted): Hero 소개, 섹션 설명, 경력 요약. 문단 최대 폭 700~768px.
- **Body Compact** (400, 15px, 행간 28px): 카드 설명, 경력 업무 목록.
- **Prose** (400, 16px, 행간 1.8, 최대 800px): 프로젝트 상세 Markdown 본문. 본문 안 h2는 22~28px(clamp), h3 20px, h4 18px, 모두 700.
- **Label** (500, 14px): 버튼, 메뉴, 텍스트 링크, 기술 태그(12px 500).
- **Meta** (400, 13px, Ink Quiet): 기간, 분류·상태 줄, 날짜, 성과 근거.

### Named Rules
**The Keep-All Rule.** 공개 본문 컨테이너(`.portfolio-main`, `.project-detail`)에는 `word-break: keep-all`과 `overflow-wrap: anywhere`를 둔다. 한국어 단어가 줄 끝에서 쪼개지지 않게 한다.

## Layout

- **컨테이너:** 메인 `.page-container` 최대 1200px, 좌우 여백 16px → md 24px → lg 32px. 프로젝트 상세 최대 1120px, 본문·머리말·갤러리 800px.
- **상세 그리드:** lg 이상에서 본문 800px + 목차 200px(xl 224px) 두 열, 간격 32~40px. 그 아래에서는 한 열.
- **섹션 리듬:** Hero 위아래 48 → 64 → 80px, 섹션 사이 64 → 80 → 96px, 섹션 제목 아래 32 → 40px.
- **카드 그리드:** 실무 프로젝트 md 2열, 개인 프로젝트 md 2열 → lg 3열, 블로그 md 2열 → lg 3열, 간격 20px. 연구·기타 프로젝트는 카드 대신 구분선 있는 목록.
- **카드 내부:** 패딩 20px → md 24px(경력 카드 md 32px). 카드 안 마지막 링크 줄은 `mt-auto`로 바닥에 붙인다.
- **브레이크포인트:** Tailwind 기본값(sm 640, md 768, lg 1024, xl 1280). 기술 다이어그램만 컨테이너 쿼리(540px)로 세로 → 가로 전환.
- **고정 영역:** 헤더는 sticky, 최소 높이 72px. 섹션 앵커는 `scroll-margin-top` 96px(상세 112px).

## Elevation & Depth

공개 화면은 완전히 평면이다. 그림자를 쓰지 않는다. 깊이는 세 층의 명도로 만든다: Canvas(바닥) → Sheet(카드) → Sheet Subtle(카드 안 타일·태그). 경계는 1px Rule 선.

**Shadow Vocabulary:** 없음. 관리자 헤더에 남아 있는 `shadow-xs`는 이전 스타일의 흔적이다.

### Named Rules
**The Flat Sheet Rule.** 카드는 그림자로 띄우지 않고, hover 때 위로 움직이지 않는다. hover 반응은 테두리가 Signal Blue 50%로 바뀌거나(`hover:border-accent/50`) 배경이 Sheet Hover로 바뀌는 것뿐이다.

## Shapes

부드럽지만 둥글둥글하지 않은 모서리. 크기가 클수록 반경이 크다.
- 큰 카드(경력, 프로젝트): 16px
- 중간 면(블로그 카드, 성과 타일, 목록 묶음): 12px
- 버튼, 이미지, 코드 블록, 표 틀: 8px
- 기술 태그, 상태 배지, 입력 필드: 6px
- 인라인 링크 포커스 영역: 4px
- 프로필 이미지: 원형

테두리는 항상 1px Rule. 인용(blockquote)만 왼쪽 3px Signal Blue 선.

## Components

### Buttons
차분한 행동 표지. 크기보다 문구가 일을 한다.
- **Primary** (Signal Fill 배경, 흰 글자, 8px 반경, 최소 높이 44px, 패딩 8px 20px, 14px 500): hover는 배경 90% 불투명. 화면에 하나.
- **Outline / contact-button** (Sheet 배경, 1px Rule 테두리, Ink 글자, 나머지 같음): hover는 Sheet Hover. 보조 연락처, 상세 페이지의 외부 링크.
- **관리자 버튼** (6px 반경, 최소 높이 44px): 중립(테두리), 수정(파랑 틴트), 추가(초록 틴트), 삭제(빨강 틴트), 저장(Primary). 비활성은 50% 불투명과 `not-allowed` 커서, 저장 중에는 "저장 중…" 문구.

### Text Link
가장 많이 쓰는 행동 요소(`.text-link`). Signal Blue, 14px 500, 최소 높이 44px. hover 때 밑줄(오프셋 4px). "자세히 보기", "읽어보기", "← 목록으로".

### Tech Tag
`.tech-tag`: Sheet Subtle 배경, Ink Muted 12px 500, 6px 반경, 패딩 6px 12px. 기술 역량에서는 18px Simple Icons 아이콘이 앞에 붙는다(불러오지 못하면 숨김). 카드에는 4개까지, 나머지는 "+N".

### Cards
- **Project Card:** Sheet, 1px Rule, 16px 반경. 16:9 이미지(`object-contain`, Sheet Subtle 바탕) → 분류·상태 메타 줄 → 제목 → 부제 → 4줄로 자른 설명 → 태그 → 기간 → 위쪽 선으로 나눈 링크 줄.
- **Experience Card:** 회사·직무(왼쪽)와 기간·재직 중 배지·지역(md에서 오른쪽 정렬) → 요약 → 성과 타일 2열 → 업무 그룹(제목이 프로젝트 상세로 연결) → 위쪽 선 아래 사용 기술 태그.
- **Project List Item:** 연구·기타 프로젝트용 목록 행. 제목·한 줄 설명·메타, 오른쪽에 44px 화살표 링크. hover 배경 Sheet Hover.
- **Blog Card:** Sheet, 12px 반경, 제목·3줄 설명·날짜·"읽어보기".

### Metric Tile (Signature)
이 시스템의 얼굴. Sheet Subtle, 12px 반경, 패딩 20 → 24px. 라벨(14px 500 Ink Muted) → 수치(Metric, Signal Blue) → 근거(13px Ink Quiet). 근거 줄은 생략하지 않는다.

### Status Line & Badge
분류와 상태는 배지 대신 13px 메타 줄에 가운뎃점으로 잇고, 상태 글자색만 Positive/Neutral로 바꾼다. 채워진 배지는 "재직 중" 하나(Status Positive, 6px 반경).

### Navigation
- **Site Header:** sticky, Canvas 배경, 아래 1px Rule. 왼쪽 이름(18px 700), 오른쪽 메뉴(14px 500 Ink Muted, hover 때 Sheet Hover 배경과 Ink 글자), 테마 토글. md 미만은 44px 메뉴 버튼과 2열 펼침 메뉴(Escape로 닫고 포커스 복귀). 첫 요소는 "본문으로 건너뛰기".
- **Table of Contents:** 상세 페이지 lg 이상에서 본문 옆 열.

### Inputs (관리자)
Sheet 배경, 1px Rule, 6px 반경, 패딩 8px 12px. 포커스 시 2px Signal Blue 외곽선. 라벨은 위(14px 500), 힌트와 오류는 아래(14px), `aria-describedby`로 연결. 오류 글자는 빨강. 묶음은 위쪽 선과 legend가 있는 fieldset.

### Focus
모든 포커스는 `:focus-visible`에 2px Signal Blue 외곽선, 오프셋 4px.

## Do's and Don'ts

### Do:
- **Do** 색은 역할 토큰(`bg-surface`, `border-border`, `text-muted-foreground`, `text-accent`)으로만 지정한다.
- **Do** 성과 수치 바로 아래에 근거를 13px Ink Quiet로 붙인다.
- **Do** 클릭할 수 있는 요소는 최소 44px 높이를 지킨다.
- **Do** 한국어 본문 컨테이너에 `word-break: keep-all`을 두고 본문 폭을 800px 안으로 둔다.
- **Do** 카드의 층은 Canvas → Sheet → Sheet Subtle 명도와 1px Rule로 만든다.
- **Do** 새 UI는 라이트와 다크를 함께 확인한다.
- **Do** 동작은 짧은 한국어 문구로 쓴다("자세히 보기", "목록으로", "서비스 보기").

### Don't:
- **Don't** 네온 그라데이션, 터미널 흉내, 글래스모피즘 같은 흔한 개발자 포트폴리오 장식을 쓰지 않는다.
- **Don't** 카드에 그림자를 주거나 hover 때 위로 띄우지 않는다(미사용 `app/components/ui/Button.tsx`의 `shadow-lg`, `hover:-translate-y-1` 스타일을 되살리지 않는다).
- **Don't** Featured 배지를 모든 카드에 같은 비중으로 달거나 카드마다 버튼을 여러 개 두지 않는다. 카드 행동은 텍스트 링크 줄로.
- **Don't** 한영 병기 제목, 대문자 영어 eyebrow 같은 장식용 영어를 쓰지 않는다.
- **Don't** Signal Blue 외의 강조색을 더하지 않는다. 초록·회색은 상태 표시에만.
- **Don't** 공개 화면에 `blue-600`, `gray-*` 같은 Tailwind 기본 색을 직접 쓰지 않는다(관리자 레이아웃에 남은 `gray-*`는 정리 대상).
- **Don't** 상태나 오류를 색만으로 전하지 않는다. 항상 글자로도 적는다.
