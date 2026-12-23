"use client";

import { useEffect, useRef } from "react";

const pad = (n: number) => String(n).padStart(2, "0");
const toLocalInput = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

// A date-and-time input in the editor's own time zone. The time zone is only known in the
// browser, so the value is filled in after mounting and the offset is sent with the form.
export function LocalDateTime({
  name,
  iso,
  className,
}: {
  name: string;
  iso: string | null;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const offset = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (input.current && iso) input.current.value = toLocalInput(new Date(iso));
    if (offset.current)
      offset.current.value = String(new Date().getTimezoneOffset());
  }, [iso]);
  return (
    <>
      <input
        ref={input}
        type="datetime-local"
        name={name}
        className={className}
      />
      <input ref={offset} type="hidden" name="tz_offset" defaultValue="0" />
    </>
  );
}
