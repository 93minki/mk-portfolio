export default function ExperienceDescription({ text, className = "" }: { text: string; className?: string }) {
  return <p className={`text-base leading-7 whitespace-pre-wrap wrap-anywhere ${className}`}>{text}</p>;
}
