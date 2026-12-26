/** What a copy leaves beside its text: the numbers in it, by row and column of that text. */
type CopiedNumbers = readonly (readonly (number | undefined)[])[];

let last: { text: string; numbers: CopiedNumbers } | null = null;

/** The system clipboard gives line ends of its own. */
const normalized = (text: string) => text.replace(/\r\n?/g, "\n").replace(/\n$/, "");

function forget(): void {
  last = null;
  window.removeEventListener("blur", forget);
  document.removeEventListener("copy", forget, true);
  document.removeEventListener("cut", forget, true);
}

/**
 * Remembers the numbers of a copy. The text alone does not say which number "1,234" is: a column
 * in German and one in English read it differently. The clipboard can hold only text that every
 * program reads, so this stays in the page, and only as long as nothing else can have been
 * copied: until the window loses the focus or something else in it is copied.
 */
export function rememberCopied(text: string, numbers: CopiedNumbers): void {
  if (typeof window === "undefined") return;
  forget();
  if (!numbers.some((row) => row.some((value) => value !== undefined))) return;
  last = { text: normalized(text), numbers };
  window.addEventListener("blur", forget);
  document.addEventListener("copy", forget, true);
  document.addEventListener("cut", forget, true);
}

/** The numbers behind pasted text, when it is what a grid on this page copied last. */
export function copiedNumbers(text: string): CopiedNumbers | undefined {
  return last !== null && last.text === normalized(text) ? last.numbers : undefined;
}
