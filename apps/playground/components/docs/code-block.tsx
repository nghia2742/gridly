export function CodeBlock({ code, title }: { code: string; title?: string }) {
  return (
    <figure className="my-5 overflow-hidden rounded-lg bg-foreground text-background">
      {title ? (
        <figcaption className="bg-[#17181c] px-4 py-2 text-[13px] font-medium text-background/75">
          {title}
        </figcaption>
      ) : null}
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed">
        <code>{code}</code>
      </pre>
    </figure>
  );
}
