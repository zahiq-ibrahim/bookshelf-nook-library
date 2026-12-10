import { describe, expect, it } from "vitest";
import { savedToShelf, spineHeight, spineWidth, yearText, isLightColor } from "./books";

describe("book rules", () => {
  it("keeps saved book metadata available to the shelf and book details", () => {
    const s = savedToShelf({
      _id: "abc",
      title: "T",
      coverColor: "#123456",
      coverUrl: "https://example.com/cover.jpg",
      caption: "Read again",
      read: true,
    });
    expect(s).toMatchObject({
      id: "abc",
      color: "#123456",
      coverUrl: "https://example.com/cover.jpg",
      caption: "Read again",
      read: true,
    });
  });
  it("uses n.d. for missing year", () => expect(yearText(null)).toBe("n.d."));
  it("height is stable per id", () => expect(spineHeight("x1")).toBe(spineHeight("x1")));
  it("width stays in range", () => {
    expect(spineWidth(5)).toBe(26);
    expect(spineWidth(5000)).toBe(56);
  });
  it("picks dark text on light backgrounds", () => {
    expect(isLightColor("#f5f0e0")).toBe(true);
    expect(isLightColor("#1a1a1a")).toBe(false);
  });
});
