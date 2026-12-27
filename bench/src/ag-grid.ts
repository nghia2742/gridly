import {
  ClientSideRowModelModule,
  ColumnApiModule,
  ModuleRegistry,
  NumberEditorModule,
  NumberFilterModule,
  RowApiModule,
  ScrollApiModule,
  TextEditorModule,
  TextFilterModule,
} from "ag-grid-community";

// Only what the benchmark uses: what a consumer who counts bytes would register.
ModuleRegistry.registerModules([
  ClientSideRowModelModule,
  ColumnApiModule,
  NumberEditorModule,
  NumberFilterModule,
  RowApiModule,
  ScrollApiModule,
  TextEditorModule,
  TextFilterModule,
]);

export { AgGridReact } from "ag-grid-react";
