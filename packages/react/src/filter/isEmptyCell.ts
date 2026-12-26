/** Whether a cell holds nothing. A multi-select without a choice holds `[]`. */
export function isEmptyCell(cell: unknown): boolean {
  return cell == null || cell === "" || (Array.isArray(cell) && cell.length === 0);
}
