import type { Achievement } from "~/lib/portfolio/parsers";

export default function MetricTiles({ achievements }: { achievements: Achievement[] }) {
  if (!achievements.length) return null;
  return <dl className="mt-6 grid gap-4 md:grid-cols-2">
    {achievements.map((achievement, index) => <div key={index} className="rounded-xl bg-surface-subtle p-5 md:p-6">
      <dt className="text-sm font-medium text-muted-foreground">{achievement.label}</dt>
      <dd className="mt-2"><span className="block text-2xl leading-snug font-bold text-accent lg:text-[28px]">{achievement.value}</span><span className="mt-2 block text-[13px] leading-relaxed text-secondary-foreground">{achievement.evidence}</span></dd>
    </div>)}
  </dl>;
}
