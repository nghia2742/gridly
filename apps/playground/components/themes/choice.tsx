import { useId } from "react";

/** One of a few values, all in view. */
export function Choice<Value extends string>({
  label,
  value,
  options,
  format,
  onChange,
}: {
  label: string;
  value: Value;
  options: readonly Value[];
  format: (value: Value) => string;
  onChange: (value: Value) => void;
}) {
  const name = useId();
  return (
    <div className="flex min-h-13 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t py-1.5 text-sm">
      <span>{label}</span>
      <div role="radiogroup" aria-label={label} className="flex rounded-full bg-background p-[3px]">
        {options.map((option) => (
          <label
            key={option}
            className="relative flex h-10 min-w-10 cursor-pointer items-center justify-center rounded-full px-3 whitespace-nowrap text-muted-foreground has-checked:bg-primary has-checked:font-semibold has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring hover:not-has-checked:text-foreground sm:pointer-fine:h-8 sm:pointer-fine:min-w-8"
          >
            <input
              type="radio"
              name={name}
              className="absolute inset-0 cursor-[inherit] opacity-0"
              value={option}
              checked={option === value}
              onChange={() => onChange(option)}
            />
            {format(option)}
          </label>
        ))}
      </div>
    </div>
  );
}
