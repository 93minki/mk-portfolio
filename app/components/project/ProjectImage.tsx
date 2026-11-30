import { useState } from "react";

export default function ProjectImage({ src, alt, className = "", loading = "lazy" }: {
  src?: string; alt: string; className?: string; loading?: "eager" | "lazy";
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <span role="img" aria-label={`${alt}: 이미지를 불러올 수 없습니다`} className="block rounded-lg bg-surface-subtle p-6 text-sm text-muted-foreground">이미지를 불러올 수 없습니다. {alt}</span>;
  return <img src={src} alt={alt} loading={loading} decoding="async" className={className} onError={() => setFailed(true)} />;
}
