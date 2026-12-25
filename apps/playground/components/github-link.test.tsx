// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DocsFeedback } from "@/components/docs/docs-feedback";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  GITHUB_REPO_URL,
  GITHUB_REVALIDATE,
  formatStarsLong,
  formatStarsShort,
  getGitHubStars,
} from "@/lib/github";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

function stubFetch(response: () => Promise<Response>) {
  const fetchMock = vi.fn(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function json(body: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("getGitHubStars", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns the repository's star count and caches it for an hour", async () => {
    const fetchMock = stubFetch(() => json({ stargazers_count: 1234, forks_count: 5 }));
    await expect(getGitHubStars()).resolves.toBe(1234);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit & { next?: unknown },
    ];
    expect(url).toBe("https://api.github.com/repos/nghia2742/gridly");
    expect(init.next).toEqual({ revalidate: GITHUB_REVALIDATE });
    expect(GITHUB_REVALIDATE).toBe(3600);
  });

  it("returns null when GitHub rate limits or refuses the request", async () => {
    stubFetch(() => json({ message: "API rate limit exceeded" }, 403));
    await expect(getGitHubStars()).resolves.toBeNull();
  });

  it("returns null when the request fails or times out", async () => {
    stubFetch(() => Promise.reject(new DOMException("The operation timed out.", "TimeoutError")));
    await expect(getGitHubStars()).resolves.toBeNull();
  });

  it("returns null when the body is not what GitHub normally sends", async () => {
    for (const body of [null, {}, { stargazers_count: "12" }, { stargazers_count: -1 }]) {
      stubFetch(() => json(body));
      await expect(getGitHubStars(), JSON.stringify(body)).resolves.toBeNull();
    }
    stubFetch(() => Promise.resolve(new Response("<html>", { status: 200 })));
    await expect(getGitHubStars()).resolves.toBeNull();
  });
});

describe("star count formatting", () => {
  it("is short on screen and spelled out for screen readers", () => {
    expect(formatStarsShort(0)).toBe("0");
    expect(formatStarsShort(999)).toBe("999");
    expect(formatStarsShort(1234)).toBe("1.2K");
    expect(formatStarsLong(0)).toBe("0 stars");
    expect(formatStarsLong(1)).toBe("1 star");
    expect(formatStarsLong(1234)).toBe("1,234 stars");
  });
});

describe("GitHub links", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the repository and its star count in the header", () => {
    const { container } = render(<SiteHeader githubStars={1234} />);
    const link = screen.getByRole("link", { name: "Gridly on GitHub, 1,234 stars" });
    expect(link.getAttribute("href")).toBe(GITHUB_REPO_URL);
    expect(container.querySelector("[data-github-stars]")?.textContent).toContain("1.2K");
  });

  it("keeps the header link without a count when the fetch failed", () => {
    const { container } = render(<SiteHeader githubStars={null} />);
    const link = screen.getByRole("link", { name: "Gridly on GitHub" });
    expect(link.getAttribute("href")).toBe(GITHUB_REPO_URL);
    expect(container.querySelector("[data-github-stars]")).toBeNull();
    cleanup();

    // Without the prop, as in tests that render the header alone.
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "Gridly on GitHub" })).toBeTruthy();
  });

  it("shows the repository and its star count in the footer", () => {
    render(<SiteFooter githubStars={1} />);
    const link = screen.getByRole("link", { name: "Source on GitHub, 1 star" });
    expect(link.getAttribute("href")).toBe(GITHUB_REPO_URL);
  });

  it("keeps the footer link without a count when the fetch failed", () => {
    const { container } = render(<SiteFooter githubStars={null} />);
    const link = screen.getByRole("link", { name: "Source on GitHub" });
    expect(link.getAttribute("href")).toBe(GITHUB_REPO_URL);
    expect(container.querySelector("[data-github-stars]")).toBeNull();
  });

  it("links the footer and the docs pages to GitHub Discussions", () => {
    render(<SiteFooter />);
    render(<DocsFeedback />);
    const hrefOf = (name: string) => screen.getByRole("link", { name }).getAttribute("href");
    const discussions = "https://github.com/nghia2742/gridly/discussions";
    expect(hrefOf("Questions and ideas")).toBe(discussions);
    expect(hrefOf("Suggest a feature")).toBe(`${discussions}/categories/ideas`);
    expect(hrefOf("ask a question")).toBe(`${discussions}/categories/q-a`);
  });
});
