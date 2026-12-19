// The room's funny figures (SceneMount.figures; ./figures.ts), each after
// its product's logo. Brain Games' tile block presses its barbell over its
// head, squashing with each rep, its tiles jostling one after another; its
// eye blinks and watches the bar, its bolt flashes as the bar goes up and
// its diamond spins. Cloider's cloud ring bobs and wobbles on its rocket,
// its flame flickering and its two halves breathing apart. The page's link
// over a figure sets the workshop's figure hover, which hurries it:
// quicker reps and a hop; a higher boost, a bigger flame and the halves
// pulled wide. The meshes take no pick. A desktop draws every frame anyway;
// a phone draws on demand, so while Welcome shows its room the figures ask
// for frames at the steam's capped rate, and nowhere else.
import { useFrame, useThree } from "@react-three/fiber";
import {
  memo,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import {
  MeshBasicMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Group,
  type Mesh,
} from "three";
import type {
  SceneFigureKind,
  SceneLook,
  SceneTier,
} from "../../../mount/types";
import { SceneContext } from "../../context";
import { workshopOf } from "../../workshop/store";
import {
  armGeometry,
  barbellGeometry,
  BRAIN,
  cloudFaceGeometry,
  FIGURE_AT,
  flameGeometry,
  legsGeometry,
  pupilGeometry,
  ringHalfGeometry,
  ROCKET,
  TILE_AT,
  tileGeometry,
  tileIconGeometry,
} from "./figures";
import {
  useDisposed,
  useSteamFrames,
  useWelcome,
  type FollowedScreen,
} from "./SupportCup";

/** How fast the hover's hurry eases in and out, per second. */
const HURRY_RATE = 6;

interface Props {
  look: SceneLook;
  figures: readonly { kind: SceneFigureKind; colour: string }[];
  tier: Exclude<SceneTier, "still">;
  /** The render loop runs: false on a step or a hidden page. */
  running: boolean;
  screen: FollowedScreen;
}

/** Each figure the mount names, once. */
export const RoomFigures = memo(function RoomFigures({
  look,
  figures,
  tier,
  running,
  screen,
}: Props): ReactNode {
  const invalidate = useThree((s) => s.invalidate);
  const workshop = workshopOf(useContext(SceneContext));
  const welcome = useWelcome(screen);
  useSteamFrames(tier, running, welcome, invalidate);
  useEffect(
    () =>
      workshop.subscribeFigureHover(() => {
        invalidate();
      }),
    [workshop, invalidate],
  );
  const baked = useDisposed(
    useMemo(() => new MeshBasicMaterial({ vertexColors: true }), []),
  );
  const tiles = figures.find((f) => f.kind === "brain");
  const cloud = figures.find((f) => f.kind === "cloud");
  return (
    <>
      {tiles !== undefined && <TileBlock look={look} material={baked} />}
      {cloud !== undefined && (
        <CloudRing look={look} colour={cloud.colour} material={baked} />
      )}
    </>
  );
});

/** The hover's hurry for `kind`, eased: 0 at rest, 1 hovered. */
function useHurry(kind: SceneFigureKind) {
  const workshop = workshopOf(useContext(SceneContext));
  const hurry = useRef(0);
  return (delta: number): number => {
    const to = workshop.figureHover(kind) ? 1 : 0;
    const step = Math.min(1, Math.min(delta, 0.1) * HURRY_RATE);
    hurry.current += (to - hurry.current) * step;
    if (Math.abs(to - hurry.current) < 0.01) hurry.current = to;
    return hurry.current;
  };
}

const UP = new Vector3(0, 1, 0);

/** Poses an arm's unit cylinder from `from` to `to`. */
function reach(arm: Mesh | null, from: Vector3, to: Vector3, q: Quaternion) {
  if (arm === null) return;
  const d = to.clone().sub(from);
  arm.position.copy(from);
  arm.quaternion.copy(q.setFromUnitVectors(UP, d.clone().normalize()));
  arm.scale.set(1, d.length(), 1);
}

/** A press's lift at phase `p` (0 to 1): up quickly, a hold at the top, down slower. */
function press(p: number): number {
  if (p < 0.3) return 0.5 - 0.5 * Math.cos((p / 0.3) * Math.PI);
  if (p < 0.45) return 1;
  if (p < 0.85) return 0.5 + 0.5 * Math.cos(((p - 0.45) / 0.4) * Math.PI);
  return 0;
}

/** Frees a figure's geometries once it no longer draws with them. */
function useFreed<T extends readonly (BufferGeometry | null)[]>(made: T): T {
  useEffect(
    () => () => {
      for (const g of made) g?.dispose();
    },
    [made],
  );
  return made;
}

const v3 = (p: readonly number[] | undefined): [number, number, number] => [
  p?.[0] ?? 0,
  p?.[1] ?? 0,
  p?.[2] ?? 0,
];

/** Brain Games' tile block on its legs, pressing its barbell. */
function TileBlock({
  look,
  material,
}: {
  look: SceneLook;
  material: MeshBasicMaterial;
}): ReactNode {
  const tiles = useFreed(
    useMemo(() => [0, 1, 2, 3].map((t) => tileGeometry(look, t)), [look]),
  );
  const icons = useFreed(
    useMemo(() => [0, 1, 2, 3].map((t) => tileIconGeometry(look, t)), [look]),
  );
  const pupil = useDisposed(useMemo(() => pupilGeometry(look), [look]));
  const legs = useDisposed(useMemo(() => legsGeometry(look), [look]));
  const bar = useDisposed(useMemo(() => barbellGeometry(look), [look]));
  const arm = useDisposed(useMemo(() => armGeometry(look), [look]));
  const at = FIGURE_AT.brain;
  const root = useRef<Group>(null);
  const block = useRef<Group>(null);
  const tileGroups = useRef<(Group | null)[]>([]);
  const iconMeshes = useRef<(Mesh | null)[]>([]);
  const eye = useRef<Group>(null);
  const pupilMesh = useRef<Mesh>(null);
  const barbell = useRef<Mesh>(null);
  const left = useRef<Mesh>(null);
  const right = useRef<Mesh>(null);
  const hurry = useHurry("brain");
  const phase = useRef(0);
  const q = useMemo(() => new Quaternion(), []);
  useFrame(({ clock }, delta) => {
    const h = hurry(delta);
    const t = clock.elapsedTime;
    // A rep every 1.8 s at rest, every 0.8 s hurried.
    phase.current = (phase.current + Math.min(delta, 0.1) / (1.8 - h)) % 1;
    const lift = press(phase.current);
    const y = BRAIN.barRest + BRAIN.barLift * lift;
    const tilt = 0.06 * Math.sin(t * 2.3) * (1 - lift);
    barbell.current?.position.set(0, y, 0);
    barbell.current?.rotation.set(0, 0, tilt);
    // The block squashes under the bar, from its feet.
    const squash = 1 - 0.05 * (1 - lift);
    block.current?.scale.set(2 - squash, squash, 1);
    // Each tile jostles in turn as the bar goes up.
    tileGroups.current.forEach((g, i) => {
      if (g === null) return;
      const jolt = Math.max(0, Math.sin(phase.current * 2 * Math.PI - i * 0.7));
      const [x, ty, z] = v3(TILE_AT[i]);
      g.position.set(x, ty, z + 0.014 * jolt);
      g.rotation.z = (i % 3 === 0 ? 1 : -1) * 0.05 * jolt;
    });
    // The eye blinks now and then, and watches the bar.
    const blink = t % 3.4 < 0.13 || (h > 0 && t % 1.7 < 0.1);
    eye.current?.scale.set(1, blink ? 0.12 : 1, 1);
    pupilMesh.current?.position.set(
      0.014 * Math.sin(t * 0.8),
      -0.008 + 0.02 * lift,
      0,
    );
    // The bolt flashes as the bar goes up; the diamond spins.
    const flash = 1 + 0.18 * lift + 0.1 * h;
    iconMeshes.current[2]?.scale.set(flash, flash, 1);
    const spun = iconMeshes.current[3];
    if (spun) spun.rotation.z = t * (0.9 + 2 * h);
    if (root.current !== null)
      root.current.position.y =
        at.y + at.size * h * 0.03 * Math.abs(Math.sin(t * 7));
    const { x: sx, y: sy, z: sz } = BRAIN.shoulder;
    for (const [mesh, side] of [
      [left.current, -1],
      [right.current, 1],
    ] as const) {
      const hand = new Vector3(
        side * BRAIN.hand,
        y + Math.sin(tilt) * side * BRAIN.hand,
        0,
      );
      reach(mesh, new Vector3(side * sx, sy * squash, sz), hand, q);
    }
  });
  const iconOf = (i: number): ReactNode => {
    const g = icons[i];
    if (g === null || g === undefined) return null;
    if (i === 1)
      return (
        <group ref={eye}>
          <mesh geometry={g} material={material} />
          <mesh ref={pupilMesh} geometry={pupil} material={material} />
        </group>
      );
    return (
      <mesh
        ref={(m) => {
          iconMeshes.current[i] = m;
        }}
        geometry={g}
        material={material}
      />
    );
  };
  return (
    <group
      ref={root}
      position={[at.x, at.y, at.z]}
      rotation={[0, at.turn, 0]}
      scale={at.size}
    >
      <mesh geometry={legs} material={material} />
      <group ref={block}>
        {tiles.map((g, i) => (
          <group
            key={i}
            ref={(g) => {
              tileGroups.current[i] = g;
            }}
            position={v3(TILE_AT[i])}
          >
            <mesh geometry={g} material={material} />
            {iconOf(i)}
          </group>
        ))}
      </group>
      <mesh ref={barbell} geometry={bar} material={material} />
      <mesh ref={left} geometry={arm} material={material} />
      <mesh ref={right} geometry={arm} material={material} />
    </group>
  );
}

/** Cloider's cloud ring on its rocket. */
function CloudRing({
  look,
  colour,
  material,
}: {
  look: SceneLook;
  colour: string;
  material: MeshBasicMaterial;
}): ReactNode {
  const [leftHalf, rightHalf, face] = useFreed(
    useMemo(
      () =>
        [
          ringHalfGeometry(look, -1, colour),
          ringHalfGeometry(look, 1, colour),
          cloudFaceGeometry(look, colour),
        ] as const,
      [look, colour],
    ),
  );
  const fire = useDisposed(useMemo(() => flameGeometry(look), [look]));
  const flameMaterial = useDisposed(
    useMemo(
      () =>
        new MeshBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
        }),
      [],
    ),
  );
  const { x, y, z, turn, size } = FIGURE_AT.cloud;
  const root = useRef<Group>(null);
  const leftRing = useRef<Mesh>(null);
  const rightRing = useRef<Mesh>(null);
  const flame = useRef<Mesh>(null);
  const hurry = useHurry("cloud");
  useFrame(({ clock }, delta) => {
    const h = hurry(delta);
    const t = clock.elapsedTime;
    const g = root.current;
    if (g !== null) {
      g.position.y = y + size * (0.05 * Math.sin(t * 1.6) + 0.12 * h);
      g.rotation.z = 0.07 * Math.sin(t * 1.1) + h * 0.04 * Math.sin(t * 13);
      g.rotation.x = 0.04 * Math.sin(t * 0.9 + 1);
    }
    // The halves breathe apart, and pull wide when hurried.
    const apart = 0.004 * (1 + Math.sin(t * 2.2)) + 0.016 * h;
    leftRing.current?.position.set(-apart, 0, 0);
    rightRing.current?.position.set(apart, 0, 0);
    const flicker =
      1 + 0.18 * Math.sin(t * 31) + 0.12 * Math.sin(t * 17 + 2) + 0.9 * h;
    flame.current?.scale.set(1 + 0.25 * h, flicker, 1 + 0.25 * h);
  });
  return (
    <group ref={root} position={[x, y, z]} rotation={[0, turn, 0]} scale={size}>
      <mesh ref={leftRing} geometry={leftHalf} material={material} />
      <mesh ref={rightRing} geometry={rightHalf} material={material} />
      <mesh geometry={face} material={material} />
      <mesh
        ref={flame}
        geometry={fire}
        material={flameMaterial}
        position={[0, ROCKET.nozzle, 0]}
        renderOrder={2}
      />
    </group>
  );
}
