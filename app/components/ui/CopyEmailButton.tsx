import { useEffect, useRef, useState } from "react";

export default function CopyEmailButton({ email }: { email: string }) {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function copyEmail() {
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(email);
        copied = true;
      }
    } catch {
      // Fall back to a temporary textarea when clipboard access is denied.
    }
    if (!copied) {
      const previousFocus = document.activeElement;
      let textarea: HTMLTextAreaElement | undefined;
      try {
        textarea = document.createElement("textarea");
        textarea.value = email;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      } finally {
        textarea?.remove();
        if (previousFocus instanceof HTMLElement) previousFocus.focus();
      }
    }
    setMessage(copied ? "이메일 주소를 복사했습니다." : "복사하지 못했습니다. 주소를 직접 선택해 주세요.");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 3000);
  }

  return <>
    <button type="button" className="contact-button" onClick={copyEmail}>주소 복사</button>
    <span role="status" aria-live="polite" className="text-sm text-muted-foreground">{message}</span>
  </>;
}
