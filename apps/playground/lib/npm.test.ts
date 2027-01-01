import { afterEach, describe, expect, it, vi } from "vitest";
import { getNpmDownloads } from "./npm.js";

const ranges: string[] = [];
function answer(body: unknown, status = 200) {
  ranges.length = 0;
  vi.stubGlobal("fetch", (url: string) => {
    ranges.push(url.split("/range/")[1]!);
    return Promise.resolve(Response.json(body, { status }));
  });
}

describe("npm downloads", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("adds up the days, asking for a year at a time", async () => {
    answer({ downloads: [{ downloads: 2 }, { downloads: 3 }] });
    expect(await getNpmDownloads(Date.UTC(2028, 0, 2))).toBe(10);
    expect(ranges).toEqual([
      "2026-12-21:2027-12-20/@niano/gridly",
      "2027-12-21:2028-01-02/@niano/gridly",
    ]);
  });

  it("is null when npm refuses or answers with something else", async () => {
    answer({}, 429);
    expect(await getNpmDownloads()).toBeNull();
    answer({ error: "no" });
    expect(await getNpmDownloads()).toBeNull();
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
    expect(await getNpmDownloads()).toBeNull();
  });
});
