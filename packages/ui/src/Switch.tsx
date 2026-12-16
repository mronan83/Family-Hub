// [NFR-13][D-164] The switch (WP-132): an on or off setting that takes effect at once (Private, a
// grown-up's OK). A native checkbox with role="switch", drawn as a track and knob; its label is the
// whole row, so the row is the target.
import type { ChangeEvent, ReactNode } from 'react';

export interface SwitchProps {
  label: ReactNode;
  /** A line under the label. */
  hint?: ReactNode;
  name?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean, event: ChangeEvent<HTMLInputElement>) => void;
}

export function Switch({
  label,
  hint,
  name,
  checked,
  defaultChecked,
  disabled,
  onChange,
}: SwitchProps) {
  return (
    <label className="fw-toggle">
      <span className="fw-toggle__text">
        <span className="fw-toggle__label">{label}</span>
        {hint ? <span className="fw-toggle__hint">{hint}</span> : null}
      </span>
      <input
        className="fw-toggle__input fw-visually-hidden"
        type="checkbox"
        role="switch"
        name={name}
        disabled={disabled}
        {...(checked === undefined
          ? { defaultChecked }
          : { checked, onChange: (e) => onChange?.(e.target.checked, e) })}
      />
      <span className="fw-toggle__track" aria-hidden="true">
        <span className="fw-toggle__knob" />
      </span>
    </label>
  );
}
