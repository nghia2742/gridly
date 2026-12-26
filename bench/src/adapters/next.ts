import { Grid } from "@niano/gridly";
import "@niano/gridly-themes/styles.css";
import { gridlyAdapter } from "./gridly.js";
import type { Setup } from "./types.js";

export default (setup: Setup) => gridlyAdapter(Grid, setup);
