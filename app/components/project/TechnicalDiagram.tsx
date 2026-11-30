import { useId } from "react";
import type { Diagram, DiagramStep } from "~/lib/portfolio/parsers";

function Steps({ steps }: { steps: DiagramStep[] }) {
  return (
    <ol className="diagram-steps">
      {steps.map((step, index) => <li key={index} className="diagram-step">
        <div className="min-w-0 flex-1 rounded-lg border border-border bg-surface p-3">
          <p className="font-semibold text-foreground">{step.label}</p>
          {step.detail && <p className="mt-1 leading-relaxed text-muted-foreground">{step.detail}</p>}
        </div>
        {index < steps.length - 1 && <span aria-hidden="true" className="diagram-arrow text-accent">→</span>}
      </li>)}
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
