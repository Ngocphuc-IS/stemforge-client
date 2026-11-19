import { useEffect, useId, useRef } from "react";

// A modal dialog on the native <dialog>: the browser keeps focus inside, makes the page behind inert and
// restores focus on close. Escape and a click on the backdrop close it, except while `busy`
// (a request is running and its answer must not be lost).
export default function Modal({ title, onClose, busy = false, children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement; // the button that opened the dialog
    if (!dialog.open) dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      if (dialog.open) dialog.close();
      // The dialog element is already gone when React cleans up, so the browser cannot give focus back: do it here.
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(ev) => {
        ev.preventDefault(); // we decide: Escape does nothing while a request is running
        if (!busy) onClose();
      }}
      onClick={(ev) => {
        if (ev.target === ref.current && !busy) onClose(); // the backdrop is the dialog element itself
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-md border border-line bg-paper p-0 text-ink shadow-xl backdrop:bg-black/50"
    >
      <div className="p-5 sm:p-6">
        <h2 id={titleId} className="mb-4 text-lg font-bold">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
