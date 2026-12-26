import type { ReactNode, Ref } from "react";
import { Icon, type IconName } from "./icons.js";

/** One setting: its icon and name, and its controls at the right end. */
export function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: IconName;
  children: ReactNode;
}) {
  return (
    <div role="group" aria-label={title} className="gridly-column-menu-section">
      <Icon name={icon} />
      <span aria-hidden="true">{title}</span>
      <div className="gridly-column-menu-controls">{children}</div>
    </div>
  );
}

export function Item({
  label,
  title,
  pressed,
  disabled = false,
  buttonRef,
  onClick,
  children,
}: {
  /** Accessible name, when the visible text is shorter. */
  label?: string;
  title?: string | undefined;
  pressed?: boolean;
  disabled?: boolean;
  // `Ref` and not `RefObject`: the types of React 18 and 19 disagree on the latter.
  buttonRef?: Ref<HTMLButtonElement>;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className="gridly-column-menu-item"
      aria-label={label}
      title={title}
      aria-pressed={pressed}
      // Not `disabled`: that would drop the focus when the last step is taken.
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}
    >
      {children}
    </button>
  );
}
