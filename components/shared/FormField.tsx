import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";

/**
 * ARIA wiring for a control inside a <FormField>. Spread it onto the input so
 * a screen reader announces the hint and the error when the field is focused
 * — a red paragraph underneath is invisible to it otherwise.
 */
export const fieldA11y = (id: string, error?: string, hint?: string) => ({
  "aria-invalid": error ? (true as const) : undefined,
  "aria-describedby":
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") ||
    undefined,
});

/**
 * Label, optional character counter, the control, helper text and the error —
 * always in that order, so every field in the app reads the same way.
 */
const FormField = ({
  id,
  label,
  hint,
  error,
  optional = false,
  count,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  /** Current length and limit, for a live "12/100" counter. */
  count?: { value: number; max: number };
  children: ReactNode;
}) => (
  <div>
    <div className="mb-2 flex items-baseline justify-between gap-3">
      <label htmlFor={id} className="form-label">
        {label}
        {optional && <span className="form-optional"> (optional)</span>}
      </label>
      {count && (
        // Decorative for assistive tech: `maxLength` already enforces the
        // limit, and announcing every keystroke would be noise.
        <span className="form-counter" aria-hidden="true">
          {count.value}/{count.max}
        </span>
      )}
    </div>

    {children}

    {hint && (
      <p id={`${id}-hint`} className="form-hint">
        {hint}
      </p>
    )}
    {error && (
      <p id={`${id}-error`} className="form-error">
        {/* Icon as well as colour, so the error does not rely on red alone. */}
        <AlertCircle className="mt-px size-4 shrink-0" aria-hidden="true" />
        {error}
      </p>
    )}
  </div>
);

export default FormField;
