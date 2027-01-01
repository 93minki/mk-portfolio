import type { ProjectImage as ImageData } from "~/lib/portfolio/parsers";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import ProjectImage from "./ProjectImage";

export default function ProjectGallery({ images, title }: { images: ImageData[]; title: string }) {
  const [index, setIndex] = useState(0);
  const [ratios, setRatios] = useState<number[]>([]);
  const [open, setOpen] = useState(false);
  const [originalSize, setOriginalSize] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    const preloaded = images.map(image => {
      const img = new Image();
      img.onload = () => {
        if (active && img.naturalWidth && img.naturalHeight) {
          setRatios(current => [...current, img.naturalWidth / img.naturalHeight]);
        }
      };
      if (image.src) img.src = image.src;
      return img;
    });
    return () => { active = false; preloaded.forEach(img => { img.onload = null; }); };
  }, [images]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [open]);

  if (!images.length) return null;
  const move = (delta: number) => setIndex(current => (current + delta + images.length) % images.length);
  const handleKeys = (event: KeyboardEvent) => {
    if (images.length < 2 || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      event.stopPropagation();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  };
  const controls = images.length > 1 && <div className="mt-3 flex items-center justify-center gap-4">
    <button type="button" aria-label="이전 이미지" onClick={() => move(-1)} onKeyDown={handleKeys} className="contact-button">←</button>
    <p aria-live="polite" aria-atomic="true" className="min-w-16 text-center text-sm text-secondary-foreground"><span className="sr-only">이미지 </span>{index + 1} / {images.length}</p>
    <button type="button" aria-label="다음 이미지" onClick={() => move(1)} onKeyDown={handleKeys} className="contact-button">→</button>
  </div>;
  const imageLabel = `${title} 이미지 ${index + 1}`;
  const alt = images[index].alt || imageLabel;

  return <section aria-label="프로젝트 이미지" className="my-10 min-w-0">
    <figure>
      <button ref={trigger} type="button" aria-label={`${imageLabel} 확대 보기`} aria-haspopup="dialog" onKeyDown={handleKeys}
        onClick={() => { setOriginalSize(false); dialog.current?.showModal(); setOpen(true); closeButton.current?.focus(); }}
        style={{ aspectRatio: ratios.length ? Math.min(...ratios) : 16 / 10, maxHeight: "min(70dvh, 640px)" }}
        className="flex w-full cursor-zoom-in items-center justify-center overflow-hidden rounded-xl border border-border bg-surface-subtle">
        <ProjectImage key={images[index].src} src={images[index].src} alt={alt} loading={index === 0 ? "eager" : "lazy"} className="h-full w-full object-contain" />
      </button>
      <figcaption className="mt-2 text-center text-[13px] text-secondary-foreground">{images[index].alt && <span className="mb-1 block">{images[index].alt}</span>}이미지를 선택하면 크게 볼 수 있습니다.</figcaption>
    </figure>
    {controls}
    {images.length > 1 && <div className="mt-3 flex flex-wrap justify-center gap-2">
      {images.map((image, imageIndex) => <button key={`${image.src}-${imageIndex}`} type="button" aria-label={`${title} 이미지 ${imageIndex + 1}${image.alt ? `: ${image.alt}` : ""} 보기`} aria-current={index === imageIndex ? "true" : undefined} onClick={() => setIndex(imageIndex)} className={`aspect-[16/10] min-h-11 min-w-16 w-20 overflow-hidden rounded-md border ${index === imageIndex ? "border-2 border-accent" : "border-border"}`}>
        <ProjectImage src={image.src} alt="" loading="lazy" className="h-full w-full object-cover" />
      </button>)}
    </div>}
    {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Native dialog backdrop clicks target the dialog itself. */}
    <dialog ref={dialog} aria-label={`${title} 이미지 확대 보기`} onKeyDown={handleKeys}
      onClose={() => { setOpen(false); trigger.current?.focus({ preventScroll: true }); }}
      onClick={event => { if (event.target === event.currentTarget) { const rect = event.currentTarget.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.currentTarget.close(); } }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[min(96vw,1440px)] max-w-none overflow-y-auto rounded-xl border border-border bg-surface p-0 text-foreground backdrop:bg-black/75">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-border bg-surface p-3">
        <p className="min-w-0 text-sm wrap-anywhere">{alt}</p>
        <div className="flex flex-wrap justify-end gap-2"><button type="button" className="contact-button" aria-pressed={originalSize} onClick={() => setOriginalSize(value => !value)}>{originalSize ? "화면에 맞춰 보기" : "원본 크기로 보기"}</button>
        <button ref={closeButton} type="button" onClick={() => dialog.current?.close()} className="contact-button shrink-0">닫기 <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M6 6l12 12M18 6 6 18" /></svg></button></div>
      </div>
      {open && <div className="overflow-auto p-3 md:p-5">
        <ProjectImage key={images[index].src} src={images[index].src} alt={alt} loading="eager" className={originalSize ? "mx-auto h-auto max-w-none" : "mx-auto h-auto max-h-[85dvh] max-w-full object-contain"} />
        {controls}
      </div>}
    </dialog>
  </section>;
}
