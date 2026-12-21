# Core engine rules

Read this when working on data, row/column identity, state ownership, transactions, history, selection calculations, or `@niano/gridly-core`.

## State ownership

Keep these concepts distinct:

- Source data: owned by the Gridly data layer or controlled by the consumer.
- Table model: owned by the selected TanStack Table integration.
- Selection: use the table library's supported selection feature if it meets requirements; otherwise use a Gridly selection module.
- Focus / active cell: Gridly interaction layer.
- Editing session: React integration, with RHF limited to the active editor.
- History: Gridly transaction/history layer.
- Virtualization: TanStack Virtual integration.

Do not maintain two writable copies of the same state. If a consumer controls a state value, Gridly must treat the consumer's value as authoritative.

## Data and identity rules

- Every row must have a stable row ID supplied by `getRowId` or a documented default.
- Every column must have a stable column ID.
- Identify a cell by `{ rowId, columnId }`, not by a persistent row index.
- Sorting and filtering may change visual row positions; they must not change row identity.
- All source-data mutations must pass through a documented update/transaction boundary.
- Support batched updates. A multi-cell paste should be one history transaction.
- Avoid mutating consumer-owned input data.
