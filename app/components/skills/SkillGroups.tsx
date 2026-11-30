import SkillCard from "~/components/skills/SkillCard";
import type { SkillSection } from "~/lib/portfolio/main";

export default function SkillGroups({ sections }: { sections: SkillSection[] }) {
  return (
    <div className="space-y-10">
      {sections.map(section => (
        <div key={section.key}>
          <h3 className="mb-4 text-lg font-semibold md:text-xl">{section.label}</h3>
          <div className="grid gap-4 md:grid-cols-2">
            {section.groups.map((group, index) => (
              <div key={group.key} className={`min-w-0 rounded-xl border border-border p-5 md:p-6 ${section.key === "additional" ? "bg-background" : "bg-surface"} ${section.key === "core" && index === 0 ? "md:col-span-2" : ""}`}>
                <h4 className="text-base font-semibold md:text-lg">{group.label}</h4>
                <ul className="mt-4 flex flex-wrap gap-2">{group.skills.map(skill => <li key={skill.id} className="max-w-full"><SkillCard skill={skill} /></li>)}</ul>
                {group.description && <p className="mt-4 whitespace-pre-wrap text-[15px] leading-7 text-muted-foreground">{group.description}</p>}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
