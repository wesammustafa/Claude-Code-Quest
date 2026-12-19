// The room's two funny figures (SceneMount.figures), built in code like the
// room and baked under its light (./bake.ts): a pink brain in a sweatband
// pressing a barbell over its head on the workbench's front-left corner,
// and a cloud in sunglasses riding a rocket over the bench. Each figure's
// still parts are one geometry; the parts that move (the brain's barbell
// and arms, the cloud's flame) are their own, posed by ./RoomFigures.tsx.
// Plain Three.js geometry, with no renderer, so a test can build it.
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Matrix4,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import type { SceneFigureKind, SceneLook } from "../../../mount/types";
import { baked, merged, mix, shade } from "./bake";
import { paintOf, type Paint, type V3 } from "./room";

/** Where each figure stands (the brain's feet on the bench) or floats (the cloud's middle), its turn toward the camera, and its size. */
export const FIGURE_AT: Readonly<
  Record<
    SceneFigureKind,
    { x: number; y: number; z: number; turn: number; size: number }
  >
> = {
  brain: { x: -1.0, y: 0.92, z: 0.42, turn: 0.3, size: 1.5 },
  cloud: { x: -0.4, y: 2.5, z: -1.0, turn: 0.1, size: 1.35 },
};

const above = (kind: SceneFigureKind, up: number, forward = 0): V3 => {
  const { x, y, z, size } = FIGURE_AT[kind];
  return [x, y + up * size, z + forward * size];
};

/** Where each figure's link hangs from (over its head) and where its reach ends (its foot). */
export const FIGURE_ANCHORS: Readonly<
  Record<SceneFigureKind, { top: V3; foot: V3 }>
> = {
  brain: { top: above("brain", 0.7), foot: above("brain", 0, 0.1) },
  cloud: { top: above("cloud", 0.3), foot: above("cloud", -0.55) },
};

/** The brain's own measures: where its barbell rests and how high a press lifts it, the shoulders the arms leave from, the hands' spread. */
export const BRAIN = {
  barRest: 0.44,
  barLift: 0.18,
  shoulder: { x: 0.2, y: 0.25, z: 0.02 },
  hand: 0.2,
} as const;

/** The cloud's rocket: where its nozzle ends under the cloud, so the flame starts there. */
export const ROCKET = { nozzle: -0.43 } as const;

/** The figure's place in the room, its turn included. */
export function figurePlace(kind: SceneFigureKind): Matrix4 {
  const { x, y, z, turn, size } = FIGURE_AT[kind];
  return new Matrix4()
    .makeRotationY(turn)
    .scale(new Vector3(size, size, size))
    .setPosition(x, y, z);
}

/**
 * `g`, built around the figure's own origin, baked as it stands in the
 * room (so the lamps light it where it is) and given back in the figure's
 * own frame.
 */
function bakedIn(
  paint: Paint,
  place: Matrix4,
  g: BufferGeometry,
  colour: Color,
  lit = true,
): BufferGeometry {
  g.applyMatrix4(place);
  const out = baked(g, paint.light, colour, lit);
  out.applyMatrix4(place.clone().invert());
  return out;
}

const at = (g: BufferGeometry, x: number, y: number, z: number) =>
  g.translate(x, y, z);

/** A lumpy low-poly lobe: an icosphere pushed in and out, so its facets read as folds. */
function lobe(radius: number, seed: number): BufferGeometry {
  const g = new IcosahedronGeometry(radius, 2);
  const p = g.getAttribute("position");
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    const bump =
      0.07 * Math.sin(n.x * 9 + seed) * Math.cos(n.y * 8 - seed) +
      0.05 * Math.sin(n.z * 11 + n.y * 5 + seed * 2);
    v.multiplyScalar(1 + bump);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** A smile: half a thin ring, its open side up, at `y` and `z` in front. */
function smile(radius: number, tube: number): BufferGeometry {
  return new TorusGeometry(radius, tube, 4, 10, Math.PI).rotateZ(Math.PI);
}

/** The brain's still parts: its two lobes, sweatband, face, stem, legs and sneakers. */
export function brainGeometry(look: SceneLook, colour: string): BufferGeometry {
  const paint = paintOf(look);
  const place = figurePlace("brain");
  const w = paint.look;
  const pink = mix("#f29bb2", w.paper, 0.08);
  const ink = new Color(w.ink);
  const white = mix(w.paper, "#ffffff", 0.6);
  const band = new Color(colour);
  const part = (g: BufferGeometry, c: Color, lit = true) =>
    bakedIn(paint, place, g, c, lit);
  const y = 0.27;
  return merged([
    // The lobes, a groove between them.
    part(at(lobe(0.15, 0.4).scale(0.95, 0.85, 1.15), -0.085, y, 0), pink),
    part(at(lobe(0.15, 1.7).scale(0.95, 0.85, 1.15), 0.085, y, 0), pink),
    // The sweatband round its forehead, in the link's colour.
    part(
      at(
        new TorusGeometry(0.15, 0.024, 5, 18)
          .rotateX(Math.PI / 2)
          .scale(1.42, 1, 1.02),
        0,
        y + 0.07,
        0,
      ),
      band,
    ),
    // Big eyes, straining brows and a determined grin.
    ...[-0.065, 0.065].flatMap((x) => [
      part(at(new SphereGeometry(0.05, 8, 6), x, y - 0.01, 0.15), white),
      part(
        at(new SphereGeometry(0.022, 6, 4), x, y + 0.005, 0.195),
        ink,
        false,
      ),
      part(
        at(
          new BoxGeometry(0.06, 0.012, 0.012).rotateZ(x < 0 ? -0.35 : 0.35),
          x,
          y + 0.055,
          0.17,
        ),
        ink,
        false,
      ),
    ]),
    part(at(smile(0.04, 0.008), 0, y - 0.075, 0.16), ink, false),
    // The stem and two short legs, in white sneakers.
    part(
      at(new CylinderGeometry(0.035, 0.045, 0.08, 7), 0, 0.12, 0),
      shade(pink, 0.8),
    ),
    ...[-0.055, 0.055].flatMap((x) => [
      part(
        at(new CylinderGeometry(0.018, 0.018, 0.1, 6), x, 0.06, 0),
        shade(pink, 0.8),
      ),
      part(at(new BoxGeometry(0.05, 0.03, 0.075), x, 0.015, 0.015), white),
    ]),
  ]);
}

/** The brain's barbell, its bar's middle at the origin: a steel bar and two plates a side. */
export function barbellGeometry(look: SceneLook): BufferGeometry {
  const paint = paintOf(look);
  const place = figurePlace("brain");
  place.multiply(new Matrix4().makeTranslation(0, BRAIN.barRest, 0));
  const steel = paint.metal;
  const plate = mix(paint.look.ink, paint.frame, 0.25);
  const part = (g: BufferGeometry, c: Color) => bakedIn(paint, place, g, c);
  const across = (g: BufferGeometry) => g.rotateZ(Math.PI / 2);
  return merged([
    part(across(new CylinderGeometry(0.01, 0.01, 0.62, 6)), steel),
    ...[-1, 1].flatMap((side) => [
      part(
        at(
          across(new CylinderGeometry(0.075, 0.075, 0.035, 10)),
          side * 0.25,
          0,
          0,
        ),
        plate,
      ),
      part(
        at(
          across(new CylinderGeometry(0.06, 0.06, 0.03, 10)),
          side * 0.285,
          0,
          0,
        ),
        shade(plate, 0.85),
      ),
    ]),
  ]);
}

/** One arm: a thin cylinder one unit long from its foot at the origin up +y, posed and stretched from shoulder to hand each frame. */
export function armGeometry(look: SceneLook): BufferGeometry {
  const paint = paintOf(look);
  const place = figurePlace("brain");
  const pink = shade(mix("#f29bb2", paint.look.paper, 0.08), 0.85);
  return merged([
    bakedIn(
      paint,
      place,
      at(new CylinderGeometry(0.016, 0.016, 1, 5), 0, 0.5, 0),
      pink,
    ),
  ]);
}

/** The cloud's still parts: its puffs, sunglasses and grin, and the rocket it rides. */
export function cloudGeometry(look: SceneLook, colour: string): BufferGeometry {
  const paint = paintOf(look);
  const place = figurePlace("cloud");
  const w = paint.look;
  const fluff = mix(w.paper, "#ffffff", 0.7);
  const ink = new Color(w.ink);
  const stripe = new Color(colour);
  const red = mix("#e85d4a", w.paper, 0.1);
  const part = (g: BufferGeometry, c: Color, lit = true) =>
    bakedIn(paint, place, g, c, lit);
  const puff = (x: number, y: number, z: number, r: number) =>
    part(at(new IcosahedronGeometry(r, 1), x, y, z), fluff);
  return merged([
    // The puffs.
    puff(0, 0, 0, 0.19),
    puff(-0.19, -0.04, 0.01, 0.14),
    puff(0.2, -0.03, 0, 0.15),
    puff(-0.09, 0.11, -0.02, 0.14),
    puff(0.1, 0.1, -0.03, 0.15),
    puff(-0.3, -0.06, -0.02, 0.09),
    puff(0.32, -0.05, -0.02, 0.1),
    // Sunglasses: two dark lenses and their bridge.
    ...[-0.075, 0.075].map((x) =>
      part(at(new BoxGeometry(0.11, 0.06, 0.02), x, 0.03, 0.19), ink, false),
    ),
    part(at(new BoxGeometry(0.05, 0.012, 0.012), 0, 0.045, 0.2), ink, false),
    // A wide grin.
    part(at(smile(0.06, 0.01), 0, -0.05, 0.185), ink, false),
    // The rocket under it: a white body, a red band, fins in the link's colour, a nozzle.
    part(at(new CylinderGeometry(0.06, 0.07, 0.24, 8), 0, -0.25, 0), fluff),
    part(at(new CylinderGeometry(0.066, 0.068, 0.04, 8), 0, -0.24, 0), red),
    ...[0, 1, 2].map((k) => {
      const turn = (k * 2 * Math.PI) / 3;
      const fin = new BoxGeometry(0.01, 0.1, 0.08).translate(0, 0, 0.1);
      fin.rotateY(turn);
      return part(at(fin, 0, -0.33, 0), stripe);
    }),
    part(
      at(
        new CylinderGeometry(0.045, 0.06, 0.05, 8),
        0,
        ROCKET.nozzle + 0.025,
        0,
      ),
      shade(ink, 1.6),
    ),
  ]);
}

/** The rocket's flame, pointing down from the nozzle at the origin: an outer orange cone round a pale core, unlit. */
export function flameGeometry(look: SceneLook): BufferGeometry {
  const { light } = paintOf(look);
  const outer = new ConeGeometry(0.05, 0.2, 8)
    .rotateX(Math.PI)
    .translate(0, -0.1, 0);
  const core = new ConeGeometry(0.028, 0.12, 6)
    .rotateX(Math.PI)
    .translate(0, -0.06, 0);
  // A flame glows: its colours as given, unlit.
  return merged([
    baked(outer, light, new Color("#ff8a2a"), false),
    baked(core, light, new Color("#ffe27a"), false),
  ]);
}
