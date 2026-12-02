"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * Used by the intercepted route in @modal/(.)tasks. Closing the dialog goes back in history,
 * which removes the modal and leaves the page underneath untouched.
 */
export function Modal({ children, title }: { children: ReactNode; title: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [openedAt] = useState(pathname);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    // showModal() gives us focus trapping, Escape to close and a backdrop for free.
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
  }, []);

  // The URL moved somewhere else without closing the dialog (e.g. deleting the task
  // redirects to the board): get out of the way.
  if (pathname !== openedAt) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onClose={() => router.back()}
      // Clicking the backdrop (the dialog element itself, outside the panel) closes it.
      onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
      className="m-auto w-full max-w-3xl rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-zinc-900/40 backdrop:backdrop-blur-sm"
    >
      <div className="max-h-[85vh] overflow-y-auto p-6">
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="rounded-md px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100"
          >
            Close <span aria-hidden>✕</span>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
