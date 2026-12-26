import { docsGroups } from "@/components/docs/docs-pages";

/** Address of the production site. Canonical links and the sitemap use it on every deployment. */
export const siteUrl = "https://gridly-beta.vercel.app";

/** Every page search engines should list. A test compares this with the pages in `app/`. */
export const sitePaths: string[] = [
  "/",
  "/playground",
  "/themes",
  "/changelog",
  ...docsGroups.flatMap((group) => group.pages.map((page) => page.href)),
];
