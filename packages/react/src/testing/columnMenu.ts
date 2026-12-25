import { fireEvent, screen } from "@testing-library/react";

/** The button that opens the settings of a column. */
export function menuButton(column: string): HTMLElement {
  return screen.getByRole("button", { name: new RegExp(`^${column} column options`) });
}

/** The filter input of a column; opens the column menu when it is closed. */
export function filterInput(column = "Name"): HTMLInputElement {
  const label = `Filter ${column}`;
  if (screen.queryByLabelText(label) === null) fireEvent.click(menuButton(column));
  return screen.getByLabelText(label) as HTMLInputElement;
}

/** Swaps an open column menu to its list of columns. */
export function showAllColumns(): void {
  fireEvent.click(screen.getByRole("button", { name: /^All columns/ }));
}

/** Opens the menu of a column and clicks one of its items. */
export function chooseInMenu(column: string, item: string): void {
  fireEvent.click(menuButton(column));
  fireEvent.click(screen.getByRole("button", { name: item }));
}
