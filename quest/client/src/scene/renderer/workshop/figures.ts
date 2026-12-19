// The room's two funny figures (SceneMount.figures), built in code like the
// room and baked under its light (./bake.ts), each after its product's logo.
// `brain` is Brain Games' four-tile block come alive: blue, yellow, green
// and red tiles with thick ink outlines and drop shadows, holding the
// logo's cards, eye, bolt and diamond, on cartoon legs, pressing a barbell
// on the radio at the workbench's back-left. `cloud` is Cloider's cloud
// ring, traced from its logo, a light and a dark half, a grinning face in
// shades inside it, its rocket idling over the sill of the back wall's
// left window, framed by the sky. Each sits where the room keeps such a
// thing and clear of Welcome's card and the places' labels on a wide page,
// a laptop's included; a narrow page keeps both in view. Still parts are merged per
// part that moves; ./RoomFigures.tsx poses them. Plain Three.js geometry,
// with no renderer, so a test can build it.
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Matrix4,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import type { SceneFigureKind, SceneLook } from "../../../mount/types";
import { baked, merged, mix } from "./bake";
import { paintOf, type Paint, type V3 } from "./room";

/** Where each figure stands (the tiles' feet on the radio's top) or floats (the cloud's middle, its rocket's nozzle just over the window's sill, y 1.71), its turn toward the camera, and its size. */
export const FIGURE_AT: Readonly<
  Record<
    SceneFigureKind,
    { x: number; y: number; z: number; turn: number; size: number }
  >
> = {
  brain: { x: -0.95, y: 1.24, z: -0.35, turn: 0.3, size: 1.25 },
  cloud: { x: -1.0, y: 2.36, z: -4.78, turn: 0.05, size: 1.3 },
};

const above = (kind: SceneFigureKind, up: number, forward = 0): V3 => {
  const { x, y, z, size } = FIGURE_AT[kind];
  return [x, y + up * size, z + forward * size];
};

/** Where each figure's link hangs from (over its head) and where its reach ends (its foot). */
export const FIGURE_ANCHORS: Readonly<
  Record<SceneFigureKind, { top: V3; foot: V3 }>
> = {
  brain: { top: above("brain", 0.95), foot: above("brain", 0, 0.1) },
  cloud: { top: above("cloud", 0.3), foot: above("cloud", -0.55) },
};

/** The logos' own colours: Brain Games' tiles and ink, Cloider's dark blue (its light blue is the mount's colour). */
export const LOGO = {
  tiles: ["#3a52e4", "#ffc52e", "#15b35a", "#ff4e2b"],
  ink: "#141414",
  white: "#fffdf8",
  dark: "#014fbb",
  cheek: "#ff9eb1",
} as const;

/** The tile block's measures: a tile's side, the gap between tiles, its depth, its ink rim and drop, and the block's middle over the feet. */
export const TILE = {
  side: 0.19,
  gap: 0.05,
  depth: 0.06,
  rim: 0.016,
  drop: 0.028,
  middle: 0.37,
} as const;

const HALF = (TILE.side + TILE.gap) / 2;

/** Each tile's middle in the figure, as the logo lays them: blue, yellow; green, red. */
export const TILE_AT: readonly V3[] = [
  [-HALF, TILE.middle + HALF, 0],
  [HALF, TILE.middle + HALF, 0],
  [-HALF, TILE.middle - HALF, 0],
  [HALF, TILE.middle - HALF, 0],
];

/** The front of a tile's face, where its icon sits. */
export const TILE_FRONT = TILE.depth / 2;

/** The tile block's own measures: where the barbell rests and how high a press lifts it, the shoulders the arms leave from, the hands' spread. */
export const BRAIN = {
  barRest: 0.66,
  barLift: 0.15,
  shoulder: { x: 0.245, y: 0.42, z: 0 },
  hand: 0.2,
} as const;

/** The cloud's rocket: where its nozzle ends under the cloud, so the flame starts there. */
export const ROCKET = { nozzle: -0.47 } as const;

/** The figure's place in the room, its turn and size included. */
export function figurePlace(kind: SceneFigureKind): Matrix4 {
  const { x, y, z, turn, size } = FIGURE_AT[kind];
  return new Matrix4()
    .makeRotationY(turn)
    .scale(new Vector3(size, size, size))
    .setPosition(x, y, z);
}

/** How much of a logo colour keeps its own brightness under the room's light, so the brand reads in either theme. */
const OWN = 0.5;

/**
 * `g`, built in a frame `at` places in the room, baked where it stands (so
 * the lamps light it there) and given back in that frame.
 */
function bakedAt(
  paint: Paint,
  at: Matrix4,
  g: BufferGeometry,
  colour: string | Color,
  own = 0,
): BufferGeometry {
  g.applyMatrix4(at);
  const out = baked(g, paint.light, colour, true, own);
  out.applyMatrix4(at.clone().invert());
  return out;
}

/** The figure's place moved on to a part's own frame. */
const partAt = (kind: SceneFigureKind, [x, y, z]: V3): Matrix4 =>
  figurePlace(kind).multiply(new Matrix4().makeTranslation(x, y, z));

/** A rounded rectangle `w` by `h`, its corners `r` round, centred. */
function rounded(w: number, h: number, r: number): Shape {
  const x = -w / 2;
  const y = -h / 2;
  const s = new Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** `shape` given depth, softly bevelled, its middle at z 0. */
function slab(shape: Shape, depth: number, bevel = 0.006): BufferGeometry {
  const g = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 5,
  });
  return g.translate(0, 0, -depth / 2);
}

/** `shape` as an icon standing out of a tile's face: `colour` (white) over an ink copy grown by `grow`. */
function inked(
  paint: Paint,
  at: Matrix4,
  shape: () => Shape,
  grow: number,
  colour: string | Color = LOGO.white,
  local: Matrix4 = new Matrix4(),
): BufferGeometry[] {
  const ink = slab(shape(), 0.012, 0.003);
  ink.applyMatrix4(new Matrix4().makeScale(grow, grow, 1));
  return [
    bakedAt(
      paint,
      at,
      ink.translate(0, 0, TILE_FRONT + 0.008).applyMatrix4(local),
      LOGO.ink,
    ),
    bakedAt(
      paint,
      at,
      slab(shape(), 0.012, 0.003)
        .translate(0, 0, TILE_FRONT + 0.016)
        .applyMatrix4(local),
      colour,
      OWN,
    ),
  ];
}

/** A lightning bolt, about 0.12 tall, centred. */
function bolt(): Shape {
  const s = new Shape();
  s.moveTo(0.018, 0.062);
  s.lineTo(-0.038, -0.006);
  s.lineTo(-0.004, -0.006);
  s.lineTo(-0.02, -0.062);
  s.lineTo(0.038, 0.01);
  s.lineTo(0.004, 0.01);
  s.closePath();
  return s;
}

/** An almond eye, `w` wide and `h` tall, centred. */
function almond(w: number, h: number): Shape {
  const s = new Shape();
  s.moveTo(-w / 2, 0);
  s.quadraticCurveTo(0, h, w / 2, 0);
  s.quadraticCurveTo(0, -h, -w / 2, 0);
  return s;
}

/** A diamond: a square on its point, `d` across. */
function diamond(d: number): Shape {
  const s = new Shape();
  s.moveTo(0, d / 2);
  s.lineTo(d / 2, 0);
  s.lineTo(0, -d / 2);
  s.lineTo(-d / 2, 0);
  s.closePath();
  return s;
}

/**
 * One tile of the block, in its own frame: its face in the logo's colour
 * over an ink rim and drop shadow, and what of its icon stays still (the
 * blue tile's two cards). The eye, bolt and diamond move, so they are
 * their own (tileIconGeometry).
 */
export function tileGeometry(look: SceneLook, tile: number): BufferGeometry {
  const paint = paintOf(look);
  const at = partAt("brain", TILE_AT[tile] ?? [0, 0, 0]);
  const { side, depth, rim, drop } = TILE;
  const outer = () => rounded(side + 2 * rim, side + 2 * rim, 0.03);
  const parts = [
    bakedAt(
      paint,
      at,
      slab(rounded(side, side, 0.022), depth - 0.012),
      LOGO.tiles[tile] ?? LOGO.white,
      OWN,
    ),
    bakedAt(
      paint,
      at,
      slab(outer(), depth - 0.02, 0.004).translate(0, 0, -0.008),
      LOGO.ink,
    ),
    bakedAt(
      paint,
      at,
      slab(outer(), depth - 0.03, 0).translate(-drop, -drop, -0.02),
      LOGO.ink,
    ),
  ];
  if (tile === 0) {
    // Two cards, fanned: the yellow behind, the white before it.
    const card = () => rounded(0.06, 0.084, 0.01);
    const fan = (a: number, x: number, y: number, z: number) =>
      new Matrix4()
        .makeTranslation(x, y, z)
        .multiply(new Matrix4().makeRotationZ(a));
    parts.push(
      ...inked(
        paint,
        at,
        card,
        1.24,
        LOGO.tiles[1],
        fan(0.2, -0.026, 0.012, 0),
      ),
      ...inked(
        paint,
        at,
        card,
        1.24,
        LOGO.white,
        fan(-0.12, 0.026, -0.01, 0.016),
      ),
    );
  }
  return merged(parts);
}

/** A tile's moving icon, in the tile's frame: the yellow tile's eye white, the green tile's bolt, the red tile's diamond; none for the blue. */
export function tileIconGeometry(
  look: SceneLook,
  tile: number,
): BufferGeometry | null {
  const paint = paintOf(look);
  const at = partAt("brain", TILE_AT[tile] ?? [0, 0, 0]);
  switch (tile) {
    case 1:
      return merged(inked(paint, at, () => almond(0.13, 0.1), 1.2));
    case 2:
      return merged(inked(paint, at, bolt, 1.3));
    case 3:
      return merged(inked(paint, at, () => diamond(0.1), 1.3));
    default:
      return null;
  }
}

/** The eye's pupil, in the yellow tile's frame: an ink disc with a glint. */
export function pupilGeometry(look: SceneLook): BufferGeometry {
  const paint = paintOf(look);
  const at = partAt("brain", TILE_AT[1] ?? [0, 0, 0]);
  const z = TILE_FRONT + 0.028;
  const disc = new CylinderGeometry(0.024, 0.024, 0.008, 16).rotateX(
    Math.PI / 2,
  );
  const glint = new CylinderGeometry(0.007, 0.007, 0.006, 10).rotateX(
    Math.PI / 2,
  );
  return merged([
    bakedAt(paint, at, disc.translate(0, 0, z), LOGO.ink),
    bakedAt(paint, at, glint.translate(0.008, 0.009, z + 0.006), LOGO.white, 1),
  ]);
}

/** The block's legs and sneakers: ink legs, white sneakers on ink soles. */
export function legsGeometry(look: SceneLook): BufferGeometry {
  const paint = paintOf(look);
  const at = figurePlace("brain");
  return merged(
    [-0.075, 0.075].flatMap((x) => [
      bakedAt(
        paint,
        at,
        new CylinderGeometry(0.02, 0.02, 0.15, 10).translate(x, 0.1, 0),
        LOGO.ink,
      ),
      bakedAt(
        paint,
        at,
        slab(rounded(0.07, 0.034, 0.014), 0.09, 0.008).translate(
          x,
          0.026,
          0.016,
        ),
        LOGO.white,
        OWN,
      ),
      bakedAt(
        paint,
        at,
        new BoxGeometry(0.084, 0.01, 0.108).translate(x, 0.005, 0.016),
        LOGO.ink,
      ),
    ]),
  );
}

/** The barbell, its bar's middle at the origin, with white cartoon gloves gripping it: a steel bar and two ink plates a side. */
export function barbellGeometry(look: SceneLook): BufferGeometry {
  const paint = paintOf(look);
  const at = partAt("brain", [0, BRAIN.barRest, 0]);
  const across = (g: BufferGeometry) => g.rotateZ(Math.PI / 2);
  return merged([
    bakedAt(
      paint,
      at,
      across(new CylinderGeometry(0.01, 0.01, 0.66, 10)),
      paint.metal,
    ),
    ...[-1, 1].flatMap((side) => [
      bakedAt(
        paint,
        at,
        across(new CylinderGeometry(0.08, 0.08, 0.034, 20)).translate(
          side * 0.27,
          0,
          0,
        ),
        LOGO.ink,
      ),
      bakedAt(
        paint,
        at,
        across(new CylinderGeometry(0.064, 0.064, 0.03, 20)).translate(
          side * 0.305,
          0,
          0,
        ),
        mix(LOGO.ink, "#ffffff", 0.12),
      ),
      bakedAt(
        paint,
        at,
        new SphereGeometry(0.03, 14, 10).translate(side * BRAIN.hand, 0, 0.004),
        LOGO.white,
        OWN,
      ),
    ]),
  ]);
}

/** One arm: an ink cylinder one unit long from its foot at the origin up +y, posed and stretched from shoulder to hand each frame. */
export function armGeometry(look: SceneLook): BufferGeometry {
  const paint = paintOf(look);
  return merged([
    bakedAt(
      paint,
      figurePlace("brain"),
      new CylinderGeometry(0.017, 0.017, 1, 8).translate(0, 0.5, 0),
      LOGO.ink,
    ),
  ]);
}

/**
 * Cloider's cloud ring as its logo draws it: from the ring's middle, the
 * inner and the outer edge's distance on rays every 3.75 degrees
 * counter-clockwise from the right, traced from the logo at 0.0042 units
 * a pixel.
 */
const RING_IN = [
  0.277, 0.27, 0.263, 0.249, 0.236, 0.218, 0.201, 0.176, 0.156, 0.162, 0.17,
  0.179, 0.185, 0.192, 0.199, 0.204, 0.21, 0.218, 0.22, 0.224, 0.228, 0.229,
  0.231, 0.23, 0.229, 0.23, 0.231, 0.229, 0.228, 0.223, 0.22, 0.213, 0.21,
  0.204, 0.199, 0.192, 0.185, 0.174, 0.17, 0.162, 0.156, 0.176, 0.201, 0.216,
  0.236, 0.249, 0.259, 0.27, 0.273, 0.278, 0.28, 0.283, 0.279, 0.276, 0.269,
  0.261, 0.248, 0.238, 0.218, 0.201, 0.187, 0.176, 0.167, 0.16, 0.153, 0.148,
  0.144, 0.14, 0.138, 0.135, 0.134, 0.133, 0.133, 0.133, 0.134, 0.135, 0.138,
  0.14, 0.144, 0.148, 0.153, 0.16, 0.167, 0.176, 0.187, 0.201, 0.218, 0.239,
  0.248, 0.261, 0.27, 0.276, 0.279, 0.283, 0.284, 0.278,
];
const RING_OUT = [
  0.352, 0.349, 0.343, 0.334, 0.326, 0.314, 0.302, 0.289, 0.272, 0.26, 0.259,
  0.264, 0.273, 0.28, 0.283, 0.29, 0.293, 0.302, 0.307, 0.307, 0.311, 0.31,
  0.311, 0.313, 0.312, 0.313, 0.311, 0.31, 0.311, 0.307, 0.302, 0.297, 0.293,
  0.29, 0.283, 0.276, 0.27, 0.262, 0.254, 0.26, 0.272, 0.289, 0.302, 0.314,
  0.326, 0.334, 0.343, 0.349, 0.352, 0.357, 0.359, 0.36, 0.356, 0.354, 0.349,
  0.341, 0.334, 0.328, 0.318, 0.307, 0.294, 0.281, 0.267, 0.254, 0.244, 0.236,
  0.229, 0.223, 0.219, 0.216, 0.213, 0.213, 0.212, 0.213, 0.213, 0.216, 0.219,
  0.223, 0.229, 0.236, 0.244, 0.254, 0.267, 0.281, 0.294, 0.307, 0.318, 0.328,
  0.334, 0.346, 0.349, 0.354, 0.356, 0.36, 0.359, 0.357,
];
const RAYS = RING_IN.length;
/** The traced centre sits above the ring's own middle by this much. */
const RING_DROP = 0.05;
/** The split between the halves, as the logo leaves it once each bevel (0.012) has grown into it, and the ring's depth. */
const RING = { gap: 0.036, depth: 0.085 } as const;

const ray = (radii: readonly number[], k: number): [number, number] => {
  const a = (2 * Math.PI * k) / RAYS;
  const r = radii[((k % RAYS) + RAYS) % RAYS] ?? 0;
  return [Math.cos(a) * r, Math.sin(a) * r - RING_DROP];
};

/** One half of the ring: down the middle's cut, round its side along the outer edge, and back along the inner. */
function ringHalf(side: -1 | 1): Shape {
  const from = side < 0 ? RAYS / 4 : (3 * RAYS) / 4;
  const ks = Array.from({ length: RAYS / 2 + 1 }, (_, i) => from + i);
  const inside = ks.slice(1, -1);
  const shift = (side * RING.gap) / 2;
  const first = ks[0] ?? 0;
  const last = ks[ks.length - 1] ?? 0;
  const s = new Shape();
  s.moveTo(shift, ray(RING_OUT, first)[1]);
  for (const k of inside) {
    const [x, y] = ray(RING_OUT, k);
    s.lineTo(x + shift, y);
  }
  s.lineTo(shift, ray(RING_OUT, last)[1]);
  s.lineTo(shift, ray(RING_IN, last)[1]);
  for (const k of inside.reverse()) {
    const [x, y] = ray(RING_IN, k);
    s.lineTo(x + shift, y);
  }
  s.lineTo(shift, ray(RING_IN, first)[1]);
  s.closePath();
  return s;
}

/** One half of Cloider's ring, in the cloud's frame: the light half (the mount's colour) on the left, the dark on the right. */
export function ringHalfGeometry(
  look: SceneLook,
  side: -1 | 1,
  colour: string,
): BufferGeometry {
  const paint = paintOf(look);
  return merged([
    bakedAt(
      paint,
      figurePlace("cloud"),
      slab(ringHalf(side), RING.depth, 0.012),
      side < 0 ? colour : LOGO.dark,
      OWN,
    ),
  ]);
}

/** The cloud's face and its rocket, in the cloud's frame: a white panel filling the ring, shades with a glint, a wide grin and rosy cheeks; under it a white rocket with a porthole, a dark band, fins in the logo's blues and a nozzle. */
export function cloudFaceGeometry(
  look: SceneLook,
  colour: string,
): BufferGeometry {
  const paint = paintOf(look);
  const at = figurePlace("cloud");
  const panel = new Shape();
  for (let k = 0; k < RAYS; k++) {
    const [x, y] = ray(RING_IN, k);
    const grown = (v: number, from: number) => from + (v - from) * 1.02;
    if (k === 0) panel.moveTo(grown(x, 0), grown(y, -RING_DROP));
    else panel.lineTo(grown(x, 0), grown(y, -RING_DROP));
  }
  panel.closePath();
  const lens = () => rounded(0.1, 0.062, 0.024);
  const part = (g: BufferGeometry, c: string | Color, own = 0) =>
    bakedAt(paint, at, g, c, own);
  const face = -0.035;
  return merged([
    part(slab(panel, 0.02, 0).translate(0, 0, -0.024), LOGO.white, 0.65),
    // The shades: two lenses, a bridge, a glint on each.
    ...[-0.062, 0.062].flatMap((x) => [
      part(slab(lens(), 0.016, 0.004).translate(x, face + 0.035, 0), LOGO.ink),
      part(
        new BoxGeometry(0.03, 0.007, 0.004)
          .rotateZ(0.6)
          .translate(x - 0.018, face + 0.047, 0.014),
        LOGO.white,
        1,
      ),
    ]),
    part(
      new BoxGeometry(0.04, 0.012, 0.012).translate(0, face + 0.05, 0),
      LOGO.ink,
    ),
    // A wide grin, and rosy cheeks.
    part(
      new TorusGeometry(0.055, 0.011, 8, 20, Math.PI)
        .rotateZ(Math.PI)
        .translate(0, face - 0.03, 0),
      LOGO.ink,
    ),
    ...[-0.125, 0.125].map((x) =>
      part(
        new SphereGeometry(0.026, 14, 10)
          .scale(1.3, 0.75, 0.3)
          .translate(x, face - 0.022, -0.004),
        LOGO.cheek,
        OWN,
      ),
    ),
    // The rocket.
    part(
      new CylinderGeometry(0.056, 0.064, 0.2, 16).translate(0, -0.33, 0),
      LOGO.white,
      OWN,
    ),
    part(
      new CylinderGeometry(0.066, 0.066, 0.032, 16).translate(0, -0.4, 0),
      LOGO.dark,
      OWN,
    ),
    part(
      new CylinderGeometry(0.024, 0.024, 0.012, 14)
        .rotateX(Math.PI / 2)
        .translate(0, -0.315, 0.06),
      colour,
      0.8,
    ),
    part(
      new TorusGeometry(0.026, 0.006, 6, 16).translate(0, -0.315, 0.062),
      LOGO.ink,
    ),
    ...[0, 1, 2].map((k) => {
      const fin = new BoxGeometry(0.012, 0.1, 0.07).translate(0, 0, 0.085);
      fin.rotateY(Math.PI / 6 + (k * 2 * Math.PI) / 3);
      return part(fin.translate(0, -0.4, 0), k === 1 ? colour : LOGO.dark, OWN);
    }),
    part(
      new CylinderGeometry(0.038, 0.054, 0.05, 14).translate(
        0,
        ROCKET.nozzle + 0.025,
        0,
      ),
      mix(LOGO.ink, "#ffffff", 0.3),
    ),
  ]);
}

/** The rocket's flame, pointing down from the nozzle at the origin: an outer orange cone round a pale core, unlit. */
export function flameGeometry(look: SceneLook): BufferGeometry {
  const { light } = paintOf(look);
  const outer = new ConeGeometry(0.05, 0.22, 14)
    .rotateX(Math.PI)
    .translate(0, -0.11, 0);
  const core = new ConeGeometry(0.028, 0.13, 12)
    .rotateX(Math.PI)
    .translate(0, -0.065, 0);
  // A flame glows: its colours as given, unlit.
  return merged([
    baked(outer, light, new Color("#ff8a2a"), false),
    baked(core, light, new Color("#ffe27a"), false),
  ]);
}
