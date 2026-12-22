import { Fragment } from "react";

const STEPS = [
  { code: "validate", text: "Returns a message, or null." },
  { code: "schema", text: "Zod. Its first message shows." },
  {
    code: "default",
    text: "String, number, option, empty or boolean.",
  },
];

/** Which rule checks a value: the first one the column has. */
export function OrderFlow() {
  // The wrapper keeps the list out of reach of the docs' styles for prose lists.
  return (
    <div className="@container my-1">
      <ol
        aria-label="Validation order"
        className="flex flex-col items-stretch gap-1 @[34rem]:flex-row"
      >
        {STEPS.map((step, index) => (
          <Fragment key={step.code}>
            {index > 0 ? (
              <li
                aria-hidden="true"
                className="flex items-center justify-center gap-1 text-xs text-muted-foreground @[34rem]:flex-col @[34rem]:gap-0"
              >
                none
                <svg
                  viewBox="0 0 24 16"
                  width="28"
                  height="19"
                  fill="none"
                  strokeWidth="2.5"
                  className="rotate-90 stroke-primary @[34rem]:rotate-0"
                >
                  <path d="M1 8h20M15 2l6 6-6 6" />
                </svg>
              </li>
            ) : null}
            <li className="flex-1 rounded-lg bg-secondary/60 p-3 text-sm leading-normal dark:bg-foreground/5">
              <strong className="block font-mono text-base">
                <span aria-hidden="true">{index + 1}. </span>
                {step.code}
              </strong>
              {step.text}
            </li>
          </Fragment>
        ))}
      </ol>
    </div>
  );
}
