// [NFR-13][D-164] The segmented control (WP-132): two to four choices in one track, the chosen one
// raised. Native radios, so it works in a form before the page hydrates and by the keyboard (arrows
// move the choice).
import type { ChangeEvent } from 'react';

export interface SegmentedProps {
  /** The question it answers; read out, shown only to screen readers. */
  label: string;
  name: string;
  options: { value: string; label: string }[];
  /** Controlled: the chosen value, with onChange. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, event: ChangeEvent<HTMLInputElement>) => void;
}

export function Segmented({ label, name, options, value, defaultValue, onChange }: SegmentedProps) {
  if (options.length < 2 || options.length > 4) {
    throw new Error('A segmented control holds two to four choices (D-164)');
  }
  return (
    <fieldset className="fw-segmented">
      <legend className="fw-visually-hidden">{label}</legend>
      {options.map((o) => (
        <label key={o.value} className="fw-segmented__opt fw-press">
          <input
            className="fw-visually-hidden"
            type="radio"
            name={name}
            value={o.value}
            {...(value === undefined
              ? { defaultChecked: o.value === (defaultValue ?? options[0]!.value) }
              : { checked: o.value === value, onChange: (e) => onChange?.(o.value, e) })}
          />
          <span>{o.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
