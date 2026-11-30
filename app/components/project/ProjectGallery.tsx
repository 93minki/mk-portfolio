import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import ProjectImage from "./ProjectImage";

export default function ProjectGallery({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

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
  const alt = `${title} 이미지 ${index + 1}`;

  return <section aria-label="프로젝트 이미지" className="my-10 min-w-0">
    <figure>
      <button ref={trigger} type="button" aria-label={`${alt} 확대 보기`} aria-haspopup="dialog" onKeyDown={handleKeys}
        onClick={() => { dialog.current?.showModal(); setOpen(true); closeButton.current?.focus(); }}
        className="block w-full cursor-zoom-in overflow-hidden rounded-xl border border-border bg-surface-subtle">
        <ProjectImage key={images[index]} src={images[index]} alt={alt} loading={index === 0 ? "eager" : "lazy"} className="mx-auto h-auto max-h-[min(70vh,640px)] max-w-full object-contain" />
      </button>
      <figcaption className="mt-2 text-center text-[13px] text-secondary-foreground">이미지를 선택하면 크게 볼 수 있습니다.</figcaption>
    </figure>
    {controls}
    <dialog ref={dialog} aria-label={`${title} 이미지 확대 보기`} onKeyDown={handleKeys}
      onClose={() => { setOpen(false); trigger.current?.focus({ preventScroll: true }); }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[min(96vw,1440px)] max-w-none overflow-y-auto rounded-xl border border-border bg-surface p-0 text-foreground backdrop:bg-black/75">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-border bg-surface p-3">
        <p className="min-w-0 text-sm wrap-anywhere">{alt}</p>
        <button ref={closeButton} type="button" onClick={() => dialog.current?.close()} className="contact-button shrink-0">닫기 <span aria-hidden="true">×</span></button>
      </div>
      {open && <div className="p-3 md:p-5">
        <ProjectImage key={images[index]} src={images[index]} alt={alt} loading="eager" className="mx-auto h-auto max-w-full object-contain" />
        {controls}
      </div>}
    </dialog>
  </section>;
}
