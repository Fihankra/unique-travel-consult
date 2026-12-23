"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import { X } from "lucide-react";

const ModalContext = createContext<{ close: () => void } | null>(null);
export const useModal = () => useContext(ModalContext);

// A button that opens a dialog. The content is mounted fresh each time it opens, so forms start
// clean; an <ActionForm closeOnSuccess> inside closes it after saving.
export function Modal({
  trigger,
  triggerClassName = "",
  triggerLabel,
  title,
  description,
  children,
  wide = false,
}: {
  trigger: React.ReactNode;
  triggerClassName?: string;
  triggerLabel?: string;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [openCount, setOpenCount] = useState(0);
  const close = useCallback(() => ref.current?.close(), []);

  return (
    <>
      <button
        type="button"
        aria-label={triggerLabel}
        className={triggerClassName}
        onClick={() => {
          setOpenCount((n) => n + 1);
          ref.current?.showModal();
        }}
      >
        {trigger}
      </button>
      <dialog
        ref={ref}
        aria-label={title}
        onClick={(e) => e.target === ref.current && close()}
        className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] overflow-y-auto rounded-card border border-line bg-white p-0 text-left text-body shadow-2xl backdrop:bg-ink/50 backdrop:backdrop-blur-[2px] ${
          wide ? "max-w-2xl" : "max-w-lg"
        }`}
      >
        {openCount > 0 && (
          <div key={openCount} className="p-6">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
                {description && <div className="mt-1 text-sm">{description}</div>}
              </div>
              <button type="button" onClick={close} className="-m-1 rounded-full p-1.5 text-body hover:bg-surface hover:text-ink" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <ModalContext.Provider value={{ close }}>{children}</ModalContext.Provider>
          </div>
        )}
      </dialog>
    </>
  );
}
