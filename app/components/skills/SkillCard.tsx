import type { SkillChip } from "~/lib/portfolio/main";

export default function SkillCard({ skill }: { skill: SkillChip }) {
  const iconUrl = skill.icon_name ? `https://cdn.simpleicons.org/${encodeURIComponent(skill.icon_name)}` : null;
  return (
    <span className="tech-tag">
      {iconUrl && <img src={iconUrl} alt="" width="18" height="18" loading="lazy" className="size-[18px] shrink-0" onError={event => { event.currentTarget.style.display = "none"; }} />}
      <span>{skill.name}</span>
    </span>
  );
}
