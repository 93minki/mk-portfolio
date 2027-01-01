import { useId } from "react";
import type { Diagram, DiagramStep } from "~/lib/portfolio/parsers";

function Steps({ steps }: { steps: DiagramStep[] }) {
  // Long flows split into two even rows instead of leaving one orphan step on a row of its own.
  const columns = steps.length > 5 ? Math.ceil(steps.length / 2) : steps.length;
  return (
    <ol className="diagram-steps" style={{ "--diagram-columns": columns } as React.CSSProperties}>
      {steps.map((step, index) => {
        const row = Math.floor(index / columns);
        const column = index % columns;
        const rowEnd = column === columns - 1 && index < steps.length - 1;
        return <li key={index} style={{ "--r": row + 1, "--c": (row % 2 ? columns - 1 - column : column) + 1 } as React.CSSProperties}
          className={`diagram-step${row % 2 ? " diagram-step-reverse" : ""}${rowEnd ? " diagram-step-row-end" : ""}`}>
          <div className="min-w-0 flex-1 rounded-lg border border-border bg-surface p-3">
            <span className="text-xs text-secondary-foreground tabular-nums">{index + 1}</span>
            <p className="font-semibold text-foreground">{step.label}</p>
            {step.detail && <p className="mt-1 leading-relaxed text-muted-foreground">{step.detail}</p>}
          </div>
          {index < steps.length - 1
            ? <svg aria-hidden="true" className="diagram-arrow text-accent" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 12h16m-6-6 6 6-6 6" /></svg>
            : <span aria-hidden="true" className="diagram-arrow-placeholder" />}
        </li>;
      })}
    </ol>
  );
}

export default function TechnicalDiagram({ diagram }: { diagram: Diagram }) {
  const titleId = useId();
  return <figure aria-labelledby={titleId} className="technical-diagram my-8 min-w-0 rounded-xl border border-border bg-surface-subtle p-4 text-[13px] leading-relaxed md:p-5">
    <p id={titleId} className="mb-4 text-base font-semibold text-foreground">{diagram.title}</p>
    {diagram.kind === "compare" ? <div className="space-y-5">
      {diagram.columns.map((column, index) => <div key={index}>
        <p className="mb-2 font-semibold text-muted-foreground">{column.label}</p>
        <Steps steps={column.steps} />
      </div>)}
    </div> : <Steps steps={diagram.kind === "flow" ? diagram.steps : diagram.layers} />}
    <figcaption className="mt-4 border-t border-border pt-3 text-secondary-foreground">
      <span className="mb-1 block font-medium">일반화한 개념도</span>{diagram.caption}
    </figcaption>
  </figure>;
}
