// The room's funny figures (SceneMount.figures; ./figures.ts): the brain
// presses its barbell over its head, squashing a little with each rep and
// blinking now and then, and the cloud bobs and wobbles on its rocket, its
// flame flickering. The page's link over a figure sets the workshop's
// figure hover, which hurries it: quicker reps, a higher boost and a
// bigger flame. The meshes take no pick. A desktop draws every frame
// anyway; a phone draws on demand, so while Welcome shows its room the
// figures ask for frames at the steam's capped rate, and nowhere else.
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
  brainGeometry,
  cloudGeometry,
  FIGURE_AT,
  flameGeometry,
  ROCKET,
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
  const brain = figures.find((f) => f.kind === "brain");
  const cloud = figures.find((f) => f.kind === "cloud");
  return (
    <>
      {brain !== undefined && (
        <Brain look={look} colour={brain.colour} material={baked} />
      )}
      {cloud !== undefined && (
        <Cloud look={look} colour={cloud.colour} material={baked} />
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

function Brain({
  look,
  colour,
  material,
}: {
  look: SceneLook;
  colour: string;
  material: MeshBasicMaterial;
}): ReactNode {
  const body = useDisposed(
    useMemo(() => brainGeometry(look, colour), [look, colour]),
  );
  const bar = useDisposed(useMemo(() => barbellGeometry(look), [look]));
  const arm = useDisposed(useMemo(() => armGeometry(look), [look]));
  const at = FIGURE_AT.brain;
  const root = useRef<Group>(null);
  const torso = useRef<Mesh>(null);
  const barbell = useRef<Mesh>(null);
  const left = useRef<Mesh>(null);
  const right = useRef<Mesh>(null);
  const hurry = useHurry("brain");
  const phase = useRef(0);
  const q = useMemo(() => new Quaternion(), []);
  useFrame(({ clock }, delta) => {
    const h = hurry(delta);
    // A rep every 1.8 s at rest, every 0.8 s hurried.
    phase.current = (phase.current + Math.min(delta, 0.1) / (1.8 - h)) % 1;
    const lift = press(phase.current);
    const y = BRAIN.barRest + BRAIN.barLift * lift;
    // A wobble as the bar goes up, and a little hop when hurried.
    const tilt = 0.05 * Math.sin(clock.elapsedTime * 2.3) * (1 - lift);
    barbell.current?.position.set(0, y, 0);
    barbell.current?.rotation.set(0, 0, tilt);
    const squash = 1 - 0.06 * (1 - lift);
    torso.current?.scale.set(2 - squash, squash, 1);
    if (root.current !== null)
      root.current.position.y =
        at.y + at.size * h * 0.03 * Math.abs(Math.sin(clock.elapsedTime * 7));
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
  return (
    <group
      ref={root}
      position={[at.x, at.y, at.z]}
      rotation={[0, at.turn, 0]}
      scale={at.size}
    >
      <mesh ref={torso} geometry={body} material={material} />
      <mesh ref={barbell} geometry={bar} material={material} />
      <mesh ref={left} geometry={arm} material={material} />
      <mesh ref={right} geometry={arm} material={material} />
    </group>
  );
}

function Cloud({
  look,
  colour,
  material,
}: {
  look: SceneLook;
  colour: string;
  material: MeshBasicMaterial;
}): ReactNode {
  const body = useDisposed(
    useMemo(() => cloudGeometry(look, colour), [look, colour]),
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
    const flicker =
      1 + 0.18 * Math.sin(t * 31) + 0.12 * Math.sin(t * 17 + 2) + 0.9 * h;
    flame.current?.scale.set(1 + 0.25 * h, flicker, 1 + 0.25 * h);
  });
  return (
    <group ref={root} position={[x, y, z]} rotation={[0, turn, 0]} scale={size}>
      <mesh geometry={body} material={material} />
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
