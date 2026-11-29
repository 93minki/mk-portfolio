# 프로젝트 규칙

- 스택: React Router 8(framework mode, SSR), Tailwind CSS 4, better-sqlite3. Tailwind는 `app/tailwind.css`에서 CSS로 설정하며 `tailwind.config.*`는 없다.
- 라우트 모듈의 라우터 타입은 `import type { Route } from "./+types/<route>"`만 쓴다. `LoaderFunctionArgs`, `ActionFunctionArgs`, 직접 가져온 `MetaFunction`, `useLoaderData`, `useActionData`, 손으로 쓴 `ActionData` 타입은 쓰지 않는다. 컴포넌트는 `Route.ComponentProps`로 `loaderData`, `actionData`를 받는다.
- `./+types/*`는 `react-router typegen`이 생성한다. 에디터에서 찾지 못하면 `npx react-router typegen`을 실행한다. 직접 만들거나 경로를 바꾸지 않는다.
- Tailwind 4 클래스 이름을 쓴다. 공식 에디터 확장 `bradlc.vscode-tailwindcss` 0.16 이상이 필요하다. 그 미만은 Tailwind 4.3에서 가짜 `cssConflict` 경고를 낸다.
- 작업 완료 전에 `npm run check`가 통과해야 한다.
