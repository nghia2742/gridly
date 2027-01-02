import { describe, expect, it } from "vitest";
import { previewKind } from "./FilePreview.js";

const kind = (url: string, name = "", type?: string) =>
  previewKind({ url, name, ...(type === undefined ? {} : { type }) });

describe("previewKind", () => {
  it("reads the kind from the type, else from the name or the address", () => {
    expect(kind("/a.png")).toBe("image");
    expect(kind("blob:x", "a.mov", "video/quicktime")).toBe("video");
    expect(kind("/a.mp3?token=1")).toBe("audio");
    expect(kind("/a.pdf")).toBe("pdf");
    expect(kind("/a.csv")).toBe("text");
    expect(kind("/a.docx")).toBeUndefined();
  });

  it("frames nothing that does not say PDF in its address and type", () => {
    expect(kind("/account", "a.pdf")).toBeUndefined();
    expect(kind("/a.pdf", "a.pdf", "text/html")).toBeUndefined();
    expect(kind("blob:x", "a.pdf", "application/pdf")).toBe("pdf");
  });
});
