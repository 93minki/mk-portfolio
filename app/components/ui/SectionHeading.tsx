export default function SectionHeading({ id, title, subtitle }: { id: string; title: string; subtitle?: string | null }) {
  return (
    <div className="mb-8 md:mb-10">
      <h2 id={id} className="text-[28px] leading-tight font-bold tracking-tight md:text-4xl">{title}</h2>
      {subtitle && <p className="mt-3 max-w-3xl text-base leading-relaxed text-muted-foreground">{subtitle}</p>}
    </div>
  );
}
