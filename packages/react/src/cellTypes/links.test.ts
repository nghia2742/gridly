import { describe, expect, it } from "vitest";
import { emailHref, linkHref } from "./links.js";

describe("linkHref", () => {
  it("opens web addresses, with https when they name no scheme", () => {
    expect(linkHref("https://example.com/a?b=c#d")).toBe("https://example.com/a?b=c#d");
    expect(linkHref("HTTP://example.com")).toBe("http://example.com/");
    expect(linkHref("http://localhost:3000/x")).toBe("http://localhost:3000/x");
    expect(linkHref("example.com/page")).toBe("https://example.com/page");
    expect(linkHref("sub.example.co.uk:8080")).toBe("https://sub.example.co.uk:8080/");
  });

  it("never gives another scheme an href", () => {
    for (const value of [
      "javascript:alert(1)",
      "JaVaScRiPt:alert(1)",
      " javascript:alert(1)",
      "java\nscript:alert(1)",
      "\u0001javascript:alert(1)",
      "javascript://example.com/%0Aalert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "blob:https://example.com/x",
      "file:///etc/passwd",
      "//example.com",
    ]) {
      expect(linkHref(value)).toBeUndefined();
    }
  });

  it("rejects text that is not an address", () => {
    for (const value of ["", "hello", "3.14", "https://", "a b.com", "https://a b.com", null, 5]) {
      expect(linkHref(value)).toBeUndefined();
    }
  });
});

describe("emailHref", () => {
  it("encodes the name, so it cannot add headers", () => {
    expect(emailHref("ann.lee+x@example.com")).toBe("mailto:ann.lee%2Bx@example.com");
    expect(emailHref("a?cc=b&x@example.com")).toBe("mailto:a%3Fcc%3Db%26x@example.com");
  });

  it("rejects anything but one address", () => {
    for (const value of [
      "ann",
      "ann@example",
      "ann@example.com?cc=x",
      "a@b.com,c@d.com",
      "Ann <ann@example.com>",
      "javascript:alert(1)@example.com",
      "",
      undefined,
    ]) {
      expect(emailHref(value)).toBeUndefined();
    }
  });
});
