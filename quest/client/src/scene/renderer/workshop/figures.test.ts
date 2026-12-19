// @vitest-environment node
// The room's figures (SceneMount.figures) after their logos: Brain Games'
// four tiles in the logo's colours, and Cloider's cloud ring as traced
// from its logo, its two halves mirror images either side of the cut.
import { describe, expect, test } from "vitest";
import { LOOK } from "../../../../test/scene";
import {
  LOGO,
  ringHalfGeometry,
  tileGeometry,
  tileIconGeometry,
} from "./figures";

const look = LOOK.light;

/** The geometry's points, in its own frame. */
function points(g: {
  getAttribute: (n: string) => { array: ArrayLike<number> };
}) {
  const a = Array.from(g.getAttribute("position").array);
  return Array.from({ length: a.length / 3 }, (_, i) => ({
    x: a[i * 3] ?? 0,
    y: a[i * 3 + 1] ?? 0,
  }));
}

describe("Brain Games' tile block", () => {
  test("four tiles, the moving icons on all but the blue (the cards stay on it)", () => {
    for (const tile of [0, 1, 2, 3]) {
      const g = tileGeometry(look, tile);
      expect(g.getAttribute("position").count).toBeGreaterThan(0);
      expect(g.getAttribute("color").count).toBe(
        g.getAttribute("position").count,
      );
      expect(tileIconGeometry(look, tile) === null).toBe(tile === 0);
    }
    expect(LOGO.tiles).toEqual(["#3a52e4", "#ffc52e", "#15b35a", "#ff4e2b"]);
  });
});

describe("Cloider's cloud ring", () => {
  test("its halves lie either side of the cut and mirror each other across it", () => {
    const left = points(ringHalfGeometry(look, -1, "#00aafb"));
    const right = points(ringHalfGeometry(look, 1, "#00aafb"));
    expect(Math.max(...left.map((p) => p.x))).toBeLessThan(0);
    expect(Math.min(...right.map((p) => p.x))).toBeGreaterThan(0);
    const span = (ps: { x: number; y: number }[]) => [
      Math.min(...ps.map((p) => p.x)),
      Math.max(...ps.map((p) => p.x)),
      Math.min(...ps.map((p) => p.y)),
      Math.max(...ps.map((p) => p.y)),
    ];
    const [l0 = 0, l1 = 0, ly0 = 0, ly1 = 0] = span(left);
    const [r0 = 0, r1 = 0, ry0 = 0, ry1 = 0] = span(right);
    // The figure's frame turns and scales the ring alike for both halves.
    expect(r1).toBeCloseTo(-l0, 1);
    expect(r0).toBeCloseTo(-l1, 1);
    expect(ry0).toBeCloseTo(ly0, 2);
    expect(ry1).toBeCloseTo(ly1, 2);
  });
});
