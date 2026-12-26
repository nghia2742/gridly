import { Grid } from "gridly-prev";
import "gridly-themes-prev/styles.css";
import type { Grid as CurrentGrid } from "@niano/gridly";
import { gridlyAdapter } from "./gridly.js";
import type { Setup } from "./types.js";

// The props used here are the same in both versions; only their type names differ.
export default (setup: Setup) => gridlyAdapter(Grid as unknown as typeof CurrentGrid, setup);
