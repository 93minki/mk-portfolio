# 🚀 Dev Portfolio

개인 포트폴리오 웹사이트 - React Router + Node.js로 구축된 개발자 포트폴리오

## ✨ 주요 기능

- 📱 **반응형 디자인** - 모바일부터 데스크톱까지 완벽 대응
- ⚡ **빠른 성능** - Vite와 서버 렌더링으로 빠른 로딩
- 🎨 **모던한 UI** - Tailwind CSS로 구현된 깔끔하고 세련된 디자인
- 🛠️ **관리자 페이지** - 실시간으로 포트폴리오 내용 수정 가능
- 📊 **SQLite 데이터베이스** - 로컬 파일로 데이터 관리
- 🔧 **TypeScript** - 타입 안전성으로 버그 최소화

## 🛠️ 기술 스택

### Frontend

- **Framework**: [React Router](https://reactrouter.com/) 8.5
- **Build Tool**: [Vite](https://vitejs.dev/) 8.3
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) 4.3
- **Language**: TypeScript 6.0
- **Icons**: [Simple Icons](https://simpleicons.org/)

### Backend & Infrastructure

- **Runtime**: Node.js 22.22 이상
- **Database**: SQLite (better-sqlite3)

### Development Tools

- **Linting**: ESLint
- **Type Checking**: TypeScript
- **Package Manager**: npm

## 🚀 빠른 시작

### 1. 프로젝트 클론

```bash
git clone https://github.com/93minki/mk-portfolio.git
cd mk-portfolio
```

### 2. 의존성 설치

```bash
npm install
```

### 3. 환경 변수 및 데이터 준비

```bash
cp .env.example .env
# .env에서 ADMIN_PASSWORD와 SESSION_SECRET 변경
npm run db:import -- app/db/seed.sql
npm run dev
```

http://localhost:5173 에서 확인 가능합니다. 운영 서버는 `npm run build && npm start`로 실행합니다.

## Docker로 실행

`.env.example`을 `.env`로 복사하고 `ADMIN_PASSWORD`와 `SESSION_SECRET`을 설정합니다.

```bash
docker compose up -d --build
```

http://localhost:3000 에서 확인합니다. SQL 데이터를 가져오려면 `backup` 폴더에 파일을 넣고 실행합니다.

```bash
docker compose stop app
docker compose run --rm -v "$PWD/backup:/backup:ro" app node scripts/db-import.mjs /backup/<파일>.sql
docker compose start app
```

Cloudflare 터널을 사용하려면 `.env`에 `TUNNEL_TOKEN`을 설정하고 실행합니다.

```bash
docker compose --profile tunnel up -d
```

## 🗃️ 데이터베이스

SQLite 파일은 기본적으로 `data/portfolio.sqlite`에 생성되며 `DATABASE_PATH`로 변경할 수 있습니다. Docker에서는 `portfolio-data` 볼륨의 `/data/portfolio.sqlite`를 사용합니다. 앱은 실행 시 테이블을 자동 생성합니다. 샘플 데이터나 기존 SQL 내보내기 파일은 `npm run db:import -- <파일 경로>`로 가져옵니다. 데이터가 있는 DB는 가져오기를 거부하며, `--force`는 기존 DB 파일을 삭제하고 교체합니다.

테이블: `personal_info`, `profile_image`, `experiences`, `projects`, `skills`. 프로필 이미지는 DB 파일 안에 저장되므로 DB 파일만 백업하면 됩니다.

### 포트폴리오 콘텐츠 반영 및 복구

앱 시작 시 기존 열과 데이터를 유지하며 스키마 버전을 올립니다. 개인 콘텐츠는 자동 반영하지 않습니다.
평소 콘텐츠는 관리자 화면에서 수정합니다. 여러 항목을 한 번에 반영해야 할 때만 콘텐츠 JSON을 준비해 아래 순서로 실행합니다.
재적용하면 관리자에서 수정한 값이 JSON 값으로 덮어써지므로 먼저 dry-run 결과를 확인합니다. 로컬에서는 동일한 옵션으로
`npm run db:backup -- ...`, `npm run portfolio:content -- ...`을 사용할 수 있습니다.
테스트는 Node.js 24의 TypeScript 타입 제거 기능을 사용하며 `npm run check`로 전체 검사를 실행합니다.

Docker 운영 예시(사용자 승인 후 직접 실행): 백업 이름은 실행마다 새 이름으로 바꾸고, 컨테이너와 저장소 밖에도 보관합니다.
백업은 SQLite backup API를 사용하며 기존 파일을 덮어쓰지 않습니다.

```bash
# 1. 일관성 있는 백업 (WAL 포함)
docker compose exec app node scripts/db-backup.mjs --db /data/portfolio.sqlite --out /data/before-renewal.sqlite
docker compose cp app:/data/before-renewal.sqlite ../before-renewal.sqlite

# 2. 스키마와 콘텐츠 변경 예정 내역 검토 (원본에 쓰지 않음; 기본 동작)
docker compose exec app node scripts/portfolio-content-update.mjs --db /data/portfolio.sqlite --content /data/content.json --dry-run

# 3. 승인한 콘텐츠 적용 (마이그레이션 포함, 전체 트랜잭션)
docker compose exec app node scripts/portfolio-content-update.mjs --db /data/portfolio.sqlite --content /data/content.json --apply
```

`--content <json>`은 필수입니다(예: `docker compose cp content.json app:/data/content.json`). 출력은 대상 인덱스·ID, created/updated(필드)/unchanged/skipped이며,
충돌은 conflict와 실패 종료 코드로 보고합니다. 기존 값·BLOB은 출력하지 않습니다. 미매칭 경력과 생성 허용이 없는 프로젝트는
건너뛰므로 결과를 확인합니다. `skill_groups`를 지정하면 미선정 기술의 그룹 연결만 해제하며 삭제하지 않습니다.
근거 없는 성과나 잘못된 구조는 반영을 거부합니다. 재실행은 기존 ID로 매칭하며 변경이 없으면 쓰지 않습니다.

복구가 필요하면 DB를 사용하는 앱을 먼저 중지합니다. 아래 명령은 현재 DB와 WAL/SHM을 고유 이름으로 보존한 뒤
백업을 원래 경로로 복원합니다. 다른 DB 접속 프로세스도 중지한 상태에서 실행합니다.

```bash
docker compose stop app
docker compose run --rm app node --input-type=module -e '
import { existsSync, renameSync } from "node:fs";
import { backupDatabase } from "./scripts/db-backup.mjs";
const db = "/data/portfolio.sqlite";
const restored = "/data/restore-" + Date.now() + ".sqlite";
await backupDatabase("/data/before-renewal.sqlite", restored);
for (const suffix of ["", "-wal", "-shm"]) {
  if (existsSync(db + suffix)) renameSync(db + suffix, restored + ".previous" + suffix);
}
renameSync(restored, db);
'
# 코드 롤백도 필요하면 기존 이미지 태그/Compose 설정으로 되돌린 후 실행
docker compose up -d app
```

마이그레이션 코드를 유지하면 재시작 시 스키마가 다시 갱신됩니다. 코드까지 복구할 때는 이전 이미지를 함께 사용합니다.
복구 후 공개 페이지·관리자·이미지를 확인합니다. 볼륨 삭제나 seed/import 전체 덮어쓰기는 복구 방법으로 사용하지 않습니다.

## 📁 프로젝트 구조

```
mk-portfolio/
├── app/
│   ├── components/          # 재사용 가능한 컴포넌트
│   │   ├── admin/          # 관리자 페이지 컴포넌트
│   │   ├── experience/     # 경력 관련 컴포넌트
│   │   ├── projects/       # 프로젝트 관련 컴포넌트
│   │   ├── skills/         # 스킬 관련 컴포넌트
│   │   └── ui/            # 기본 UI 컴포넌트
│   ├── db/                 # 데이터베이스 스키마 및 설정
│   ├── routes/             # React Router 라우트 파일
│   ├── hooks/              # 커스텀 React 훅
│   ├── types/              # TypeScript 타입 정의
│   └── utils/              # 유틸리티 함수
├── public/                 # 정적 파일
└── .env.example            # 환경 변수 예제
```

## 🎨 커스터마이징

### 스킬 아이콘 추가

1. [Simple Icons](https://simpleicons.org/)에서 원하는 아이콘 검색
2. 관리자 페이지에서 스킬 추가 시 아이콘 이름 입력
3. 자동으로 CDN에서 아이콘 로드

### 테마 및 색상

`tailwind.config.ts`에서 색상 팔레트 및 테마 커스터마이징 가능

## 🔧 환경 변수

`.env.example`을 `.env`로 복사하고 `ADMIN_PASSWORD`, `SESSION_SECRET`을 설정합니다. 선택 항목은 `CF_SITE_TAG`, `DATABASE_PATH`, `NODE_ENV`, `TUNNEL_TOKEN`입니다. 프로세스 환경 변수는 `.env`보다 우선합니다.

## 📊 성능 최적화

- **이미지 최적화**: 자동 WebP 변환 및 lazy loading
- **코드 분할**: React Router의 자동 코드 분할로 최적화된 번들 크기
- **Database**: SQLite 기반 쿼리
