import Link from "next/link";
import { GitHubLink } from "@/components/github-link";
import { GITHUB_DISCUSSIONS_URL } from "@/lib/github";

/** The docs end their text column with this, so no footer pushes the menu. */
export function DocsFooter({ githubStars = null }: { githubStars?: number | null }) {
  return (
    <footer className="docs-foot">
      <p>Gridly is free and open source.</p>
      <GitHubLink stars={githubStars} variant="footer" />
      <a href={GITHUB_DISCUSSIONS_URL}>Questions and ideas</a>
      <Link href="/changelog">Changelog</Link>
      <Link href="/themes">Theme builder</Link>
    </footer>
  );
}
