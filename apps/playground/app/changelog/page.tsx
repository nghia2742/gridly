import type { Metadata } from "next";
import { Fragment, type ReactNode } from "react";
import { DemoVideo } from "@/components/home/demo-video";
import {
  formatReleaseDate,
  parseChangelog,
  type ChangelogBlock,
  type ChangelogGroup,
  type ChangelogInline,
  type ChangelogRelease,
} from "@/lib/changelog";
import { GITHUB_REPO_URL } from "@/lib/github";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Changelog",
  description: "What changed in each version of Gridly, and what to check when you upgrade.",
};

const linkClass =
  "rounded-sm font-medium text-(--link) underline underline-offset-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** The demo video of a release, by version. The files are in public/changelog/. */
const releaseVideos: Record<string, { src: string; duration: string }> = {
  "0.3.0": { src: "/changelog/gridly-0.3.0", duration: "2:50" },
  "0.2.0": { src: "/changelog/gridly-0.2.0", duration: "3:36" },
};

/** The version that the Unreleased section becomes. Its video shows there until it has its own. */
const nextVersion = "0.3.0";

/** Links in the file are relative to the repository, not to the site. */
function resolveHref(href: string): string {
  return /^(https?:|mailto:)/.test(href)
    ? href
    : `${GITHUB_REPO_URL}/blob/main/${href.replace(/^\.?\//, "")}`;
}

function Inline({ nodes }: { nodes: ChangelogInline[] }): ReactNode {
  return nodes.map((node, index) => {
    switch (node.type) {
      case "text":
        return <Fragment key={index}>{node.text}</Fragment>;
      case "code":
        return (
          <code
            key={index}
            className="rounded-sm bg-foreground/7 px-[5px] py-px font-mono text-[0.88em] [overflow-wrap:anywhere]"
          >
            {node.text}
          </code>
        );
      case "strong":
        return (
          <strong key={index} className="font-semibold text-foreground">
            <Inline nodes={node.children} />
          </strong>
        );
      case "link":
        return (
          <a key={index} href={resolveHref(node.href)} className={linkClass}>
            <Inline nodes={node.children} />
          </a>
        );
    }
  });
}

function Blocks({ blocks }: { blocks: ChangelogBlock[] }) {
  return blocks.map((block, index) =>
    block.type === "paragraph" ? (
      <p key={index}>
        <Inline nodes={block.content} />
      </p>
    ) : (
      <ul key={index} className="flex list-disc flex-col gap-3 pl-5 marker:text-muted-foreground">
        {block.items.map((item, itemIndex) => (
          <li key={itemIndex}>
            <Inline nodes={item} />
          </li>
        ))}
      </ul>
    ),
  );
}

function Group({ release, group }: { release: ChangelogRelease; group: ChangelogGroup }) {
  const upgrade = group.title.startsWith("Upgrading");
  const headingId = `${release.id}-${group.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "flex flex-col gap-3",
        upgrade && "rounded-xl bg-secondary p-5 ring-1 ring-border sm:p-6",
      )}
    >
      <h3 id={headingId} className="text-lg leading-tight font-semibold tracking-[-0.01em]">
        {group.title}
      </h3>
      <Blocks blocks={group.blocks} />
    </section>
  );
}

function Release({ release, version }: { release: ChangelogRelease; version: string }) {
  const video = releaseVideos[version];
  return (
    <section
      id={release.id}
      aria-labelledby={`${release.id}-title`}
      className="grid scroll-mt-6 gap-6 border-t border-border py-10 sm:py-12 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-12"
    >
      <div className="flex flex-col items-start gap-1.5 text-sm text-muted-foreground lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:self-start">
        <h2
          id={`${release.id}-title`}
          className="text-3xl leading-none font-bold tracking-[-0.03em] text-foreground"
        >
          <a
            href={`#${release.id}`}
            className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {release.version ?? "Unreleased"}
          </a>
        </h2>
        {release.date !== null ? (
          <time dateTime={release.date}>{formatReleaseDate(release.date)}</time>
        ) : (
          <p>Not on npm yet</p>
        )}
        {release.href !== null ? (
          <a href={release.href} className={linkClass}>
            {release.version === null ? "Commits on GitHub" : "Release on GitHub"}
          </a>
        ) : null}
      </div>
      <div className="flex max-w-[68ch] min-w-0 flex-col gap-8 leading-[1.65] text-muted-foreground [&_h3]:text-foreground">
        {video ? (
          <div className="overflow-hidden rounded-xl ring-1 ring-border">
            <DemoVideo {...video} label={`Gridly ${version} demo`} />
          </div>
        ) : null}
        <Blocks blocks={release.intro} />
        {release.groups.map((group) => (
          <Group key={group.title} release={release} group={group} />
        ))}
      </div>
    </section>
  );
}

export default function ChangelogPage() {
  // next.config.ts puts the text of CHANGELOG.md in the build.
  const releases = parseChangelog(process.env.GRIDLY_CHANGELOG ?? "");
  const upcoming = releases.some((release) => release.version === nextVersion) ? "" : nextVersion;
  return (
    <div className="px-4 pt-[calc(var(--header-height)+2rem)] pb-8 sm:px-8 sm:pt-[calc(var(--header-height)+3.5rem)]">
      <article className="page-sheet mx-auto max-w-[1064px]">
        <header className="flex flex-col gap-3 pb-10 sm:pb-12">
          <h1 className="text-[clamp(2.25rem,4vw,3rem)] leading-none font-bold tracking-[-0.04em]">
            Changelog
          </h1>
          <p className="max-w-[60ch] text-[1.0625rem] leading-[1.65] text-muted-foreground">
            What changed in each version. Until 1.0, a minor version (0.1 to 0.2) can change the
            API.
          </p>
        </header>
        {releases.map((release) => (
          <Release key={release.id} release={release} version={release.version ?? upcoming} />
        ))}
      </article>
    </div>
  );
}
