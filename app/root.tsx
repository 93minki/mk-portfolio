import type { Route } from "./+types/root";
import { env } from "~/lib/env.server";
import { themeInitScript } from "~/hooks/useDarkMode";
import { isRouteErrorResponse, Link, Links, Meta, Outlet, Scripts, ScrollRestoration, useRouteLoaderData } from "react-router";

import "./tailwind.css";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
];

export const loader = async () => {
  const analyticsToken = env.CF_SITE_TAG;
  return { analyticsToken };
};

export function Layout({ children }: { children: React.ReactNode }) {
  const analyticsToken = useRouteLoaderData<typeof loader>("root")?.analyticsToken;
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
        {analyticsToken && (
          <script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={`{"token": "${analyticsToken}"}`}
          />
        )}
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  const detail = error instanceof Error ? [error.message, error.stack].filter(Boolean).join("\n") : isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : String(error);
  return <main className="page-container py-24 text-center md:py-32">
    <h1 className="text-3xl font-bold text-foreground">{notFound ? "페이지를 찾을 수 없습니다" : "문제가 생겼습니다"}</h1>
    {!notFound && <p className="mt-4 text-muted-foreground">잠시 후 다시 시도해 주세요.</p>}
    <Link to="/" className="contact-button mt-6">홈으로</Link>
    {import.meta.env.DEV && <pre className="mt-8 overflow-auto whitespace-pre-wrap text-left text-sm text-muted-foreground">{detail}</pre>}
  </main>;
}
