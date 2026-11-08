import { useId, useState } from "react";

// One labelled input with its error. Password fields get a show/hide button.
export default function TextField({ label, error, hint, type = "text", ...input }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const isPassword = type === "password";
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs tracking-wide text-graphite">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && shown ? "text" : type}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          className={`w-full rounded-sm border bg-white px-3 py-2.5 text-sm text-ink placeholder:text-graphite/70 focus:border-ink disabled:opacity-60 ${
            error ? "border-drums" : "border-line"
          } ${isPassword ? "pr-16" : ""}`}
          {...input}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShown((v) => !v)}
            aria-pressed={shown}
            className="absolute inset-y-0 right-0 px-3 text-xs tracking-wide text-graphite hover:text-ink"
          >
            {shown ? "Hide" : "Show"}
            <span className="sr-only"> password</span>
          </button>
        )}
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-graphite">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="mt-1 text-xs text-drums">
          {error}
        </p>
      )}
    </div>
  );
}
