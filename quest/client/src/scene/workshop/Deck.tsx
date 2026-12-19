// The workshop's parts that ride on the Scene (the warm workshop, D8),
// drawn into the place a screen keeps for them (the workshop's host) and
// shipped with the renderer, so a page that never draws the room never
// loads them: Pip's bubble over his head and the live line that says what
// he does, a tag over each Level's place, Pip's toolbar, Explore with its
// stick, taps on the room itself and, with the mount's support, the link
// over the steaming cup on the workbench. Every part is HTML on a surface over
// the canvas, which stays aria-hidden and inert; each 3D move has a button
// or a link. No key is caught but Explore's, and only while it is on; Tab
// never is.
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import type { LessonId } from "@quest/contract";
import { Button } from "../../components/Button";
import { Icon } from "../../components/Icon";
import { InlineText } from "../../components/InlineText";
import { LEVEL_NAMES } from "../../course/labels";
import { cx } from "../../lib/cx";
import { tokenSeconds } from "../../lib/motion";
import type {
  SceneFigure,
  SceneFigureKind,
  SceneStation,
  SceneSupport,
} from "../../mount/types";
import { Link, useQuestNavigate } from "../../mount/links";
import { summaryOf, useCourseSnapshot } from "../../screens/lesson";
import { EYEBROW } from "../../screens/layout";
import { usePipInput } from "../../pip/PipStage";
import { usePipStandsDown } from "../context";
import { useJourneyPath } from "../path";
import {
  OTHER_SPOTS,
  SPOT_NAMES,
  activityLine,
  dropNextClick,
  keysSteer,
  roomTap,
  stickSteer,
  STEER_KEYS,
  tapsRoom,
  typesInto,
  type Steer,
} from "./controls";
import type { SpotId } from "./layout";
import { placeOfLesson, workshopPlaces, type WorkshopPlace } from "./places";
import {
  useWorkshop,
  type Anchor,
  type AnchorId,
  type DeckHost,
} from "./store";

const MS_PER_SECOND = 1000;
/** A pointer that moves further than this, in CSS pixels, between down and up drags rather than taps. */
const TAP_SLOP_PX = 10;
/** How far a tag keeps from the window's edges, in CSS pixels: the page's phone gutter. */
const EDGE_PX = 16;

/** SURFACE without its border colour and shadow, for a part that sets its own: cx only joins, so two of one property would clash. */
const PANEL = "rounded-lg border bg-surface";
/** A surface over the Scene: the page's card, so no word sits on the canvas. */
const SURFACE = `${PANEL} border-line shadow-md`;
/** Pip's controls: a 44 px target at the least. */
const TOOL = "min-h-11";

export interface WorkshopDeckProps {
  /** The screen's host: the whole room (Welcome), Pip's buttons alone in its flow (the Journey), or his bubble alone (a Lesson's overview). */
  kind: DeckHost["kind"];
  /** What Pip says while nothing else is said: the bubble-only host's line. */
  line?: string | null;
  /** The 3D Pip stands in the room, so his bubble, his buttons and Explore come too. */
  pip: boolean;
  stations: readonly SceneStation[];
  /** The mount's support page, which the room's cup links. */
  support?: SceneSupport;
  /** The mount's figures' pages, which the room's figures link. */
  figures?: readonly SceneFigure[];
}

/**
 * The workshop's parts, drawn into the screen's host while one is on show:
 * the renderer renders this beside its canvas, outside the Scene's inert
 * layer, so the parts are the page's own.
 */
export function DeckPortal({
  pip,
  stations,
  support,
  figures,
}: Omit<WorkshopDeckProps, "kind">): ReactNode {
  const workshop = useWorkshop();
  const host = useSyncExternalStore(
    workshop.subscribeHost,
    workshop.host,
    () => null,
  );
  if (host === null) return null;
  return createPortal(
    <WorkshopDeck
      kind={host.kind}
      line={host.kind === "pip" ? host.line : null}
      pip={pip}
      stations={stations}
      {...(support === undefined ? {} : { support })}
      {...(figures === undefined ? {} : { figures })}
    />,
    host.element,
  );
}

/** One line in Pip's bubble, new each time it is said. */
interface Said {
  words: ReactNode;
  key: number;
}

/** The workshop's parts on the page, once the renderer draws the room. */
export function WorkshopDeck({
  kind,
  line = null,
  pip,
  stations,
  support,
  figures,
}: WorkshopDeckProps): ReactNode {
  const workshop = useWorkshop();
  const ready = useSyncExternalStore(
    workshop.subscribeReady,
    workshop.ready,
    () => false,
  );
  const snapshot = useCourseSnapshot();
  const navigate = useQuestNavigate();
  const path = useJourneyPath();
  const places = useMemo(() => workshopPlaces(stations), [stations]);
  const [said, setSaid] = useState<Said | null>(null);
  const spoken = useRef(0);
  const say = useCallback((words: ReactNode) => {
    spoken.current += 1;
    setSaid({ words, key: spoken.current });
  }, []);
  const [exploring, setExploring] = useState(false);
  /** Explore left by Done or Esc: focus goes back to Explore with Pip. */
  const [leftExplore, setLeftExplore] = useState(false);

  // The 3D Pip greets in the room; until he holds Pip, or where his model
  // failed, the screen's own Pip does.
  const standsDown = usePipStandsDown();
  const sendPip = usePipInput();
  const hello = useCallback(() => {
    if (standsDown) workshop.send({ type: "greet" });
    else sendPip({ type: "greet" });
  }, [workshop, standsDown, sendPip]);
  // Every greet in the room says hello in his bubble: a tap on him, the toolbar's.
  useEffect(
    () =>
      workshop.onCommand((command) => {
        if (command.type === "greet") say("Hello!");
      }),
    [workshop, say],
  );
  const sendTo = useCallback(
    (spot: SpotId) => {
      workshop.send({ type: "goTo", to: { spot } });
    },
    [workshop],
  );
  // The course's next Lesson, as the snapshot names it: Pip walks to its
  // place and says its title.
  const next = snapshot?.course.next ?? null;
  const nextTitle =
    next === null ? null : (summaryOf(snapshot, next)?.title ?? null);
  const whatsNext = useCallback(() => {
    if (next === null || nextTitle === null) {
      say("Every lesson is complete");
      return;
    }
    const place = placeOfLesson(stations, next);
    if (place !== null) sendTo(place);
    say(
      <>
        {"Next: "}
        <InlineText text={nextTitle} />
      </>,
    );
  }, [next, nextTitle, stations, sendTo, say]);
  const explore = useCallback((on: boolean) => {
    setExploring(on);
    if (on) setLeftExplore(false);
  }, []);
  // Explore holds Pip while it is on; its end, or leaving the screen, sends
  // him back to the screen's goal.
  useEffect(() => {
    if (!exploring) return;
    workshop.send({ type: "explore", on: true });
    return () => {
      workshop.send({ type: "explore", on: false });
    };
  }, [exploring, workshop]);

  const onTap = useCallback(
    (x: number, y: number) => {
      const tap = roomTap(workshop.pick(x, y), path.view().points, x, y);
      if (tap === null) return;
      if (tap.type === "open") {
        dropNextClick();
        void navigate(`/lesson/${tap.lesson}`);
        return;
      }
      if (!pip) return;
      if (tap.type === "greet") hello();
      else if (tap.to.kind === "place") sendTo(tap.to.place);
      // The floor is the room's: on the Journey it shows only round the page's cards.
      else if (kind === "room" && !exploring)
        workshop.send({
          type: "goTo",
          to: { floor: { x: tap.to.x, z: tap.to.z } },
        });
    },
    [workshop, path, navigate, pip, hello, sendTo, kind, exploring],
  );
  // Pip's bubble alone takes no taps: the screen it rides on keeps them.
  useRoomTaps(onTap, ready && kind !== "pip");
  const thanked = useSupportThanks(support, say);

  if (!ready) return null;
  return (
    <>
      {pip && <PipBubble said={said} line={line} onCleared={setSaid} />}
      {pip && <LiveLine />}
      {kind === "room" && snapshot !== null && (
        <PlaceTags places={places} next={next} quiet={exploring} />
      )}
      {kind === "room" && support !== undefined && (
        <SupportTag support={support} quiet={exploring} onOpened={thanked} />
      )}
      {kind === "room" &&
        oneEach(figures).map((figure) => (
          <FigureTag key={figure.kind} figure={figure} quiet={exploring} />
        ))}
      {pip &&
        kind !== "pip" &&
        (exploring ? (
          <ExploreBar
            onDone={() => {
              setLeftExplore(true);
              explore(false);
            }}
          />
        ) : (
          <PipToolbar
            kind={kind}
            focusExplore={leftExplore}
            places={places}
            onHello={hello}
            onSend={sendTo}
            onNext={whatsNext}
            onExplore={
              kind === "room"
                ? () => {
                    explore(true);
                  }
                : null
            }
          />
        ))}
    </>
  );
}

/**
 * Taps on the room: a pointer pressed and let go in place on the page's
 * frame or a screen's spacer, never on a control or a surface, so the
 * page's own controls keep every tap. No key is heard here.
 */
function useRoomTaps(onTap: (x: number, y: number) => void, on: boolean) {
  useEffect(() => {
    if (!on) return;
    let down: { id: number; x: number; y: number } | null = null;
    const press = (event: PointerEvent) => {
      down =
        event.isPrimary && event.button === 0 && tapsRoom(event.target)
          ? { id: event.pointerId, x: event.clientX, y: event.clientY }
          : null;
    };
    const release = (event: PointerEvent) => {
      const from = down;
      down = null;
      if (
        from === null ||
        event.pointerId !== from.id ||
        !tapsRoom(event.target) ||
        Math.hypot(event.clientX - from.x, event.clientY - from.y) > TAP_SLOP_PX
      )
        return;
      onTap(event.clientX, event.clientY);
    };
    const cancel = () => {
      down = null;
    };
    document.addEventListener("pointerdown", press);
    document.addEventListener("pointerup", release);
    document.addEventListener("pointercancel", cancel);
    return () => {
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("pointerup", release);
      document.removeEventListener("pointercancel", cancel);
    };
  }, [onTap, on]);
}

/**
 * Places an element at an anchor as the renderer draws it, frame by frame,
 * with no React render: its `transform`, and `data-anchored` (shown or
 * hidden) for its styles. `fit` may move the point, to keep it on screen.
 * With `offPage`, an anchor ahead of the camera but off the page shows
 * too, where `fit` brings it onto the page.
 */
function useAnchored<T extends HTMLElement>(
  id: AnchorId,
  fit: (anchor: Anchor, el: T) => { x: number; y: number } = (a) => a,
  offPage = false,
) {
  const workshop = useWorkshop();
  const ref = useRef<T>(null);
  const fitNow = useRef(fit);
  useLayoutEffect(() => {
    fitNow.current = fit;
  });
  useLayoutEffect(() => {
    const draw = () => {
      const el = ref.current;
      if (el === null) return;
      const anchor = workshop.anchors()[id];
      if (
        anchor === undefined ||
        !(anchor.visible || (offPage && anchor.ahead))
      ) {
        el.dataset.anchored = "hidden";
        return;
      }
      const { x, y } = fitNow.current(anchor, el);
      el.dataset.anchored = "shown";
      el.style.transform = `translate(${String(x)}px, ${String(y)}px)`;
    };
    draw();
    const off = workshop.subscribeAnchors(draw);
    window.addEventListener("resize", draw);
    // What the element keeps clear of may change size with no anchor moving.
    const clear = ref.current === null ? [] : clearOf(ref.current);
    const resized =
      clear.length > 0 && typeof ResizeObserver === "function"
        ? new ResizeObserver(draw)
        : null;
    for (const el of clear) resized?.observe(el);
    return () => {
      off();
      window.removeEventListener("resize", draw);
      resized?.disconnect();
    };
  }, [workshop, id, offPage]);
  return ref;
}

/** The screen's parts a tag keeps clear of, such as Welcome's card: each marked `data-deck-clear` in the tag's screen. */
function clearOf(el: HTMLElement): HTMLElement[] {
  return [
    ...(el
      .closest("main")
      ?.querySelectorAll<HTMLElement>("[data-deck-clear]") ?? []),
  ];
}

const clamp = (v: number, lo: number, hi: number) =>
  hi < lo ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v));

/** The point an element hung above its anchor and centred on it keeps, so all of it stays EDGE_PX inside the window. */
function onScreen(anchor: Anchor, el: HTMLElement): { x: number; y: number } {
  const card = el.firstElementChild as HTMLElement | null;
  const half = (card?.offsetWidth ?? 0) / 2;
  const tall = card?.offsetHeight ?? 0;
  return {
    x: clamp(anchor.x, EDGE_PX + half, window.innerWidth - EDGE_PX - half),
    y: clamp(anchor.y, EDGE_PX + tall, window.innerHeight - EDGE_PX),
  };
}

/**
 * onScreen's point, moved off any part of the screen the tag keeps clear
 * of (clearOf), to its side nearer the anchor: below Welcome's card at a
 * phone's top, above it at a desktop's foot. A side that lands on another
 * part (the support cup's column right under the card) gives way to one
 * that does not; a part hidden with its anchor is nowhere on the page.
 * Then off the tags before it (clearOfTags).
 */
function clearOnScreen(
  anchor: Anchor,
  el: HTMLElement,
): { x: number; y: number } {
  const at = onScreen(anchor, el);
  const card = el.firstElementChild as HTMLElement | null;
  const half = (card?.offsetWidth ?? 0) / 2;
  const tall = card?.offsetHeight ?? 0;
  const gap = EDGE_PX / 2;
  const shown = clearOf(el).filter(
    (part) => part.closest("[data-anchored=hidden]") === null,
  );
  const parts = shown.map((part) => part.getBoundingClientRect());
  const on = (r: DOMRect, y: number) =>
    at.x + half > r.left - gap &&
    at.x - half < r.right + gap &&
    y > r.top - gap &&
    y - tall < r.bottom + gap;
  const inside = (y: number) =>
    y - tall >= EDGE_PX && y <= window.innerHeight - EDGE_PX;
  const free = (y: number) => inside(y) && !parts.some((r) => on(r, y));
  for (const r of parts) {
    if (!on(r, at.y)) continue;
    const below = r.bottom + gap + tall;
    const above = r.top - gap;
    const freeBelow = free(below);
    const freeAbove = free(above);
    const fitsBelow = freeBelow || (!freeAbove && inside(below));
    const fitsAbove = freeAbove || (!freeBelow && inside(above));
    const goBelow =
      fitsBelow && (!fitsAbove || anchor.y >= (r.top + r.bottom) / 2);
    if (goBelow || fitsAbove) at.y = goBelow ? below : above;
  }
  return clearOfTags(at, el, shown);
}

/** The controls docked over the room's foot: Pip's toolbar, or Explore's bar in its place. */
const DOCKED = "[data-pip-toolbar], [data-explore-bar]";

/**
 * The boxes of the place tags shown before this one in the host. The tags
 * draw in the page's order, each on every anchor change, so these already
 * stand where this frame puts them.
 */
function tagsBefore(el: HTMLElement): DOMRect[] {
  const out: DOMRect[] = [];
  for (const sibling of el.parentElement?.children ?? []) {
    if (sibling === el) break;
    const tag = sibling.firstElementChild;
    if (
      sibling instanceof HTMLElement &&
      sibling.dataset.anchored === "shown" &&
      tag?.matches("[data-place-tag]") === true
    )
      out.push(tag.getBoundingClientRect());
  }
  return out;
}

/**
 * The point, where its tag lands on a tag before it, moved to the nearest
 * spot inside the window's gutters that keeps clear of the tags before it,
 * of Welcome's card and of the controls docked over the room's foot: over
 * or under one of those tags or the card, or beside one, level with the
 * point or with it, so on a small phone two tags that do not fit one above
 * the other share a row. A part that rides on the room (the cup's reach)
 * gives way last: where no such spot keeps clear of it too, the tag takes
 * the one that covers least of it, as a 320 by 568 phone with the cup has
 * no room for all three tags beside it. With no spot at all it stays.
 */
function clearOfTags(
  at: { x: number; y: number },
  el: HTMLElement,
  parts: readonly HTMLElement[],
): { x: number; y: number } {
  const tags = tagsBefore(el);
  const card = el.firstElementChild as HTMLElement | null;
  const half = (card?.offsetWidth ?? 0) / 2;
  const tall = card?.offsetHeight ?? 0;
  const gap = EDGE_PX / 2;
  const on = (r: DOMRect, x: number, y: number) =>
    x + half > r.left - gap &&
    x - half < r.right + gap &&
    y > r.top - gap &&
    y - tall < r.bottom + gap;
  if (!tags.some((r) => on(r, at.x, at.y))) return at;
  const rides = (part: HTMLElement) => part.closest("[data-anchored]") !== null;
  const fixed = parts
    .filter((part) => !rides(part))
    .map((part) => part.getBoundingClientRect());
  const room = parts.filter(rides).map((part) => part.getBoundingClientRect());
  const docked = [
    ...(el.parentElement?.querySelectorAll<HTMLElement>(DOCKED) ?? []),
  ].map((d) => d.getBoundingClientRect());
  const avoid = [...tags, ...fixed, ...docked];
  const fits = (x: number, y: number) =>
    x - half >= EDGE_PX &&
    x + half <= window.innerWidth - EDGE_PX &&
    y - tall >= EDGE_PX &&
    y <= window.innerHeight - EDGE_PX &&
    !avoid.some((r) => on(r, x, y));
  /** How much of the room's parts, each with its gap, the tag's box at (x, y) covers. */
  const covers = (x: number, y: number) =>
    room.reduce(
      (sum, r) =>
        sum +
        Math.max(
          0,
          Math.min(x + half, r.right + gap) - Math.max(x - half, r.left - gap),
        ) *
          Math.max(
            0,
            Math.min(y, r.bottom + gap) - Math.max(y - tall, r.top - gap),
          ),
      0,
    );
  let best = at;
  let least = Infinity;
  let far = Infinity;
  for (const r of [...tags, ...fixed]) {
    const left = r.left - gap - half;
    const right = r.right + gap + half;
    const spots: (readonly [number, number])[] = [
      [at.x, r.bottom + gap + tall],
      [at.x, r.top - gap],
      [left, at.y],
      [right, at.y],
      [left, r.bottom],
      [right, r.bottom],
    ];
    for (const [x, y] of spots) {
      if (!fits(x, y)) continue;
      const covered = covers(x, y);
      const d = Math.hypot(x - at.x, y - at.y);
      if (covered < least || (covered === least && d < far)) {
        best = { x, y };
        least = covered;
        far = d;
      }
    }
  }
  return best;
}

/** An anchored part: at the window's top left, moved to its anchor; nothing of it takes a pointer but what asks to. */
const ANCHORED =
  "pointer-events-none fixed top-0 left-0 z-5 data-[anchored=hidden]:invisible";

/**
 * Pip's bubble over his head: what he says, for a --says-hold read, else
 * the screen's standing line, as a status every reader hears; and, asleep
 * with nothing to say, his sleeping mark. Off camera it fades but still
 * speaks. It stands over the page's cards, which the place tags stand
 * under.
 */
function PipBubble({
  said,
  line,
  onCleared,
}: {
  said: Said | null;
  line: string | null;
  onCleared: (said: null) => void;
}): ReactNode {
  const workshop = useWorkshop();
  const status = useSyncExternalStore(
    workshop.subscribeStatus,
    workshop.status,
  );
  // Kept on the page: a long line over a Pip near its edge would run off it.
  const ref = useAnchored<HTMLDivElement>("pip", onScreen);
  useEffect(() => {
    if (said === null) return;
    const timer = setTimeout(
      () => {
        onCleared(null);
      },
      tokenSeconds("--says-hold") * MS_PER_SECOND,
    );
    return () => {
      clearTimeout(timer);
    };
  }, [said, onCleared]);
  return (
    <div
      ref={ref}
      data-anchored="hidden"
      data-pip-bubble=""
      className="pointer-events-none fixed top-0 left-0 z-15 data-[anchored=hidden]:opacity-0"
    >
      <div
        role="status"
        className="absolute bottom-0 left-0 -translate-x-1/2 pb-3"
      >
        {(said !== null || line !== null) && (
          <p
            key={said?.key ?? "line"}
            data-pip-says=""
            className={cx(
              SURFACE,
              "w-max max-w-60 animate-pop px-3.5 py-2 text-sm font-semibold text-text",
            )}
          >
            {said === null ? line : said.words}
          </p>
        )}
        {said === null && line === null && status.activity === "asleep" && (
          <span
            aria-hidden="true"
            data-pip-asleep=""
            className={cx(
              SURFACE,
              "block w-max px-2.5 py-1 text-sm font-semibold tracking-eyebrow whitespace-nowrap text-muted",
            )}
          >
            z z
          </span>
        )}
      </div>
    </div>
  );
}

/** One quiet line a screen reader hears as Pip's doings change, never each frame. */
function LiveLine(): ReactNode {
  const workshop = useWorkshop();
  const [line, setLine] = useState("");
  useEffect(() => {
    let before = workshop.status();
    return workshop.subscribeStatus(() => {
      const now = workshop.status();
      const words = activityLine(before, now);
      before = now;
      if (words !== null) setLine(words);
    });
  }, [workshop]);
  return (
    <p className="sr-only" aria-live="polite" data-pip-activity="">
      {line}
    </p>
  );
}

/** A tag over each Level's place: a link to its next Lesson, or, its Level complete, to its last core Lesson. */
function PlaceTags({
  places,
  next,
  quiet,
}: {
  places: readonly WorkshopPlace[];
  next: LessonId | null;
  quiet: boolean;
}): ReactNode {
  return places.map((place) => (
    <PlaceTag
      key={place.id}
      place={place}
      next={next !== null && place.cards.some((c) => c.lesson === next)}
      quiet={quiet}
    />
  ));
}

function PlaceTag({
  place,
  next,
  quiet,
}: {
  place: WorkshopPlace;
  /** It holds the course's next Lesson. */
  next: boolean;
  /** Explore is on: the tags step back. */
  quiet: boolean;
}): ReactNode {
  const snapshot = useCourseSnapshot();
  // A place off the page's side still gets its tag, at the page's edge, as
  // a phone's narrow room shows only the board.
  const ref = useAnchored<HTMLDivElement>(place.id, clearOnScreen, true);
  // Complete as the Level is: every core Lesson done, a lab left or not.
  const core = place.cards.filter((c) => !c.optional);
  const done = core.length > 0 && core.every((c) => c.complete);
  const lesson = done
    ? core.at(-1)?.lesson
    : (place.next ?? place.cards.at(-1)?.lesson);
  const title = summaryOf(snapshot, lesson)?.title;
  if (lesson === undefined || title === undefined) return null;
  const level = LEVEL_NAMES[place.level];
  return (
    <div ref={ref} data-anchored="hidden" className={ANCHORED}>
      <Link
        to={`/lesson/${lesson}`}
        data-place-tag={place.id}
        {...(next ? { "data-next": "" } : {})}
        {...(done ? { "data-done": "" } : {})}
        className={cx(
          PANEL,
          // Never wider than the window inside its gutters, so onScreen can keep all of it there with large text.
          "pointer-events-auto absolute bottom-0 left-0 grid min-h-11 w-max max-w-[min(--spacing(56),var(--container-window))] -translate-x-1/2 content-center gap-0.5 px-3.5 py-2 text-left no-underline",
          "transition-[border-color,box-shadow] duration-(--duration-fast) ease-out hover:border-accent-mark",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          // Stepping back drops the tag's lift, never its words' contrast: it is still a link.
          quiet
            ? "border-line shadow-none"
            : next
              ? "border-accent-mark shadow-selected"
              : "border-line shadow-md",
        )}
      >
        <span
          className={cx(
            EYEBROW,
            "flex items-center gap-1",
            done && "text-accent-text",
          )}
        >
          {done && <Icon name="check" size="sm" />}
          {done ? `${level} · complete` : level}
        </span>
        {/* A phone keeps only the next Lesson's sentence. */}
        <span
          className={cx(
            "text-sm font-semibold text-text",
            !next && "max-md:hidden",
          )}
        >
          <InlineText text={title} />
        </span>
      </Link>
    </div>
  );
}

/**
 * The support link's after: the first time the page shows again after the
 * link was followed and the page hidden, as the new tab gives way, Pip
 * celebrates where he stands and says the mount's thanks, whether or not
 * anything was given. Nothing moves him before the tab opens. Gives what
 * the link calls as it is followed.
 */
function useSupportThanks(
  support: SceneSupport | undefined,
  say: (words: ReactNode) => void,
): () => void {
  const sendPip = usePipInput();
  /** Followed, then hidden: the page's next show thanks. */
  const after = useRef<"none" | "opened" | "hidden">("none");
  const opened = useCallback(() => {
    after.current = "opened";
  }, []);
  const thanks = support?.thanks;
  useEffect(() => {
    if (thanks === undefined) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const changed = () => {
      if (document.visibilityState === "hidden") {
        if (after.current === "opened") after.current = "hidden";
        return;
      }
      if (after.current !== "hidden") return;
      after.current = "none";
      // After the director hears the page shown, so Pip is seen to play it.
      timer = setTimeout(() => {
        timer = null;
        sendPip({ type: "thank" });
        say(thanks);
      }, 0);
    };
    document.addEventListener("visibilitychange", changed);
    return () => {
      document.removeEventListener("visibilitychange", changed);
      if (timer !== null) clearTimeout(timer);
    };
  }, [thanks, sendPip, say]);
  return opened;
}

/** Black or white (their tokens), whichever reads on `hex` (a CSS hex colour), by its relative luminance. */
function inkOn(hex: string): string {
  const full =
    hex.length === 4
      ? hex.replace(/^#(.)(.)(.)$/, "#$1$1$2$2$3$3")
      : hex.slice(0, 7);
  const channels = [1, 3, 5].map((i) => {
    const c = Number.parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const [r = 0, g = 0, b = 0] = channels;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Where black's contrast on it beats white's.
  return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05)
    ? "var(--color-pure-black)"
    : "var(--color-pure-white)";
}

/** How long the support link's label stays once the pointer has left the cup and the label, in ms: long enough to cross from one to the other. */
const SUPPORT_LINGER_MS = 400;

/**
 * The support link over the steaming cup on Welcome's room: a real link
 * that opens the mount's page in a new tab on the click itself. Its
 * transparent reach runs over the steam and the cup, so the cup is the
 * link's: a hand over it, and a click on it opens the page. Its label, the
 * cup icon and the support's words on the page's surface, is hidden at
 * rest and fades in over the steam while the pointer is over the cup or
 * the label, or the link has keyboard focus, and out a moment after the
 * pointer has left both; the label turns the support's colour under the
 * pointer and on keyboard focus. A touch has no hover, so its first tap on
 * the cup shows the label and keeps the page where it is, a tap on the
 * label opens the page, and a tap anywhere else hides it. While the label
 * shows, the cup's glow brightens and its steam thickens. Only the reach,
 * and the label while it shows, take a pointer, never the rest of its box.
 * Where Welcome's card covers the spot over the steam, as on a short
 * phone, it hangs under the cup instead, its reach running up
 * (reachOver). With Explore on, it steps back as the place tags do. The
 * place tags keep clear of the reach, the cup and its steam, as a phone
 * pins the kit organizer's tag at the page's edge, unless keeping clear of
 * each other leaves a tag no room beside it (clearOfTags), but not of the
 * room the hidden label keeps: on a short phone that room would push every
 * tag under the cup onto one row. The label shows only while asked for,
 * over any tag under it.
 */
function SupportTag({
  support,
  quiet,
  onOpened,
}: {
  support: SceneSupport;
  quiet: boolean;
  onOpened: () => void;
}): ReactNode {
  const workshop = useWorkshop();
  return (
    <RoomLink
      page={support}
      anchor="support"
      foot="cup"
      icon={<CupIcon />}
      data="support"
      setHover={workshop.setSupportHover}
      quiet={quiet}
      onOpened={onOpened}
    />
  );
}

/** The mount's figures, the first of each kind. */
function oneEach(figures: readonly SceneFigure[] | undefined): SceneFigure[] {
  const seen = new Set<SceneFigureKind>();
  return (figures ?? []).filter((f) => {
    if (seen.has(f.kind)) return false;
    seen.add(f.kind);
    return true;
  });
}

/**
 * A figure's link on Welcome's room, as the cup's (SupportTag): its reach
 * over the figure, its label shown on hover, focus or a first tap, opening
 * the figure's page in a new tab; while it shows, the figure hurries.
 */
function FigureTag({
  figure,
  quiet,
}: {
  figure: SceneFigure;
  quiet: boolean;
}): ReactNode {
  const workshop = useWorkshop();
  const { kind } = figure;
  const setHover = useCallback(
    (on: boolean) => {
      workshop.setFigureHover(kind, on);
    },
    [workshop, kind],
  );
  return (
    <RoomLink
      page={figure}
      anchor={`figure:${kind}`}
      foot={`figure-foot:${kind}`}
      icon={kind === "brain" ? <BrainIcon /> : <CloudIcon />}
      data={`figure-${kind}`}
      setHover={setHover}
      quiet={quiet}
    />
  );
}

/**
 * A link over something the room draws (the cup, a figure): `anchor` over
 * it, where the label hangs, and `foot` at its foot, where its reach ends.
 * `data` names its `data-<data>-tag` and `data-<data>-label` attributes.
 */
function RoomLink({
  page,
  anchor,
  foot,
  icon,
  data,
  setHover,
  quiet,
  onOpened,
}: {
  page: { href: string; label: string; colour: string };
  anchor: AnchorId;
  foot: AnchorId;
  icon: ReactNode;
  data: string;
  setHover: (on: boolean) => void;
  quiet: boolean;
  onOpened?: () => void;
}): ReactNode {
  const workshop = useWorkshop();
  const ref = useAnchored<HTMLDivElement>(anchor, reachOver(workshop, foot));
  const link = useRef<HTMLAnchorElement>(null);
  const shown = useLinkShown(setHover, link);
  const support = page;
  const hung = cx(
    "absolute bottom-[calc(var(--reach,--spacing(0))*-1)] left-0 flex w-max -translate-x-1/2 flex-col items-center",
    "data-[hang=below]:top-0 data-[hang=below]:bottom-auto data-[hang=below]:flex-col-reverse",
  );
  return (
    <div
      ref={ref}
      data-anchored="hidden"
      className={ANCHORED}
      style={
        {
          "--support": support.colour,
          "--support-ink": inkOn(support.colour),
        } as CSSProperties
      }
    >
      <a
        ref={link}
        href={support.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${support.label} (opens in a new tab)`}
        {...{ [`data-${data}-tag`]: "" }}
        {...(shown.on ? { "data-shown": "" } : {})}
        onClick={(event) => {
          if (shown.click(event)) onOpened?.();
          else event.preventDefault();
        }}
        onPointerDown={shown.down}
        onPointerCancel={shown.cancel}
        onPointerEnter={shown.enter}
        onPointerLeave={shown.leave}
        onFocus={shown.focus}
        onBlur={shown.blur}
        className={cx(
          hung,
          "group no-underline outline-none data-[hang=none]:invisible",
        )}
      >
        <span
          {...{ [`data-${data}-label`]: "" }}
          className={cx(
            PANEL,
            "group/label flex min-h-11 min-w-11 translate-x-(--shift,--spacing(0)) items-center justify-center gap-1.5 px-2.5 pr-3.5 text-sm font-semibold text-muted",
            "pointer-events-none opacity-gone group-data-[shown]:pointer-events-auto group-data-[shown]:opacity-100",
            "transition-[opacity,background-color,border-color,color,box-shadow] duration-(--duration-base) ease-out",
            "hover:border-(--support) hover:bg-(--support) hover:text-(--support-ink)",
            "group-focus-visible:border-(--support) group-focus-visible:bg-(--support) group-focus-visible:text-(--support-ink)",
            "group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-focus",
            quiet ? "border-line shadow-none" : "border-line shadow-md",
          )}
        >
          {icon}
          <span className="whitespace-nowrap">{support.label}</span>
        </span>
        {/* The reach over the steam and the cup: the link's, unseen, and what the place tags keep clear of. */}
        <span
          aria-hidden="true"
          data-deck-clear=""
          data-room-reach=""
          className="pointer-events-auto block h-[var(--reach,--spacing(0))] w-11"
        />
      </a>
    </div>
  );
}

/**
 * Whether the support link's label shows, and the link's handlers that
 * say so: a hovering pointer over the cup or the label (and for
 * SUPPORT_LINGER_MS after it leaves both), keyboard focus, or a touch's
 * first tap on the cup until a tap elsewhere. It lights the cup's glow and
 * steam through the workshop's hover flag while it shows. `click` says
 * whether a click opens the page: all but a touch's tap while the label
 * was hidden. A click with no press of its own (`detail` 0, as Enter's)
 * always opens it, and a press that never became a click (a drag, a
 * scroll, a long press) is dropped, so neither leaves the next click taken
 * for a first tap.
 */
function useLinkShown(
  setHover: (on: boolean) => void,
  link: RefObject<HTMLAnchorElement | null>,
) {
  const [on, setOn] = useState(false);
  /** Why it shows, the pointer's linger after it left, and the last press on the link: a touch's, and whether the label showed then. */
  const state = useRef({
    pointer: false,
    focus: false,
    tapped: false,
    linger: null as ReturnType<typeof setTimeout> | null,
    press: null as { touch: boolean; shown: boolean } | null,
  });
  const tell = useCallback(() => {
    const { pointer, focus, tapped } = state.current;
    const now = pointer || focus || tapped;
    setOn(now);
    setHover(now);
  }, [setHover]);
  // A tap anywhere but the link hides a label a tap showed.
  useEffect(() => {
    if (!on) return;
    const s = state.current;
    const away = (event: PointerEvent) => {
      if (!s.tapped) return;
      if (event.target instanceof Node && link.current?.contains(event.target))
        return;
      s.tapped = false;
      tell();
    };
    document.addEventListener("pointerdown", away);
    return () => {
      document.removeEventListener("pointerdown", away);
    };
  }, [on, tell, link]);
  useEffect(() => {
    const s = state.current;
    return () => {
      if (s.linger !== null) clearTimeout(s.linger);
      setHover(false);
    };
  }, [setHover]);
  const shows = () => {
    const { pointer, focus, tapped } = state.current;
    return pointer || focus || tapped;
  };
  const stopLinger = () => {
    const s = state.current;
    if (s.linger !== null) clearTimeout(s.linger);
    s.linger = null;
  };
  return {
    on,
    enter: (event: ReactPointerEvent) => {
      if (event.pointerType === "touch") return;
      stopLinger();
      state.current.pointer = true;
      tell();
    },
    leave: (event: ReactPointerEvent) => {
      if (event.pointerType === "touch") return;
      stopLinger();
      state.current.linger = setTimeout(() => {
        state.current.linger = null;
        state.current.pointer = false;
        tell();
      }, SUPPORT_LINGER_MS);
    },
    down: (event: ReactPointerEvent) => {
      state.current.press = {
        touch: event.pointerType === "touch",
        shown: shows(),
      };
    },
    cancel: () => {
      state.current.press = null;
    },
    click: (event: ReactMouseEvent): boolean => {
      const s = state.current;
      const pressed = s.press;
      s.press = null;
      if (event.detail === 0 || pressed?.touch !== true || pressed.shown)
        return true;
      s.tapped = true;
      tell();
      return false;
    },
    focus: (event: ReactFocusEvent) => {
      state.current.focus = event.currentTarget.matches(":focus-visible");
      tell();
    },
    blur: () => {
      state.current.focus = false;
      tell();
    },
  };
}

/**
 * The support link's fit: the top of the steam, with its reach set to run
 * from there to the cup's foot and its label moved sideways (`--shift`) as
 * far as keeps it inside the window's sides, the reach staying on the
 * cup. The link hangs over the steam (`data-hang="above"`) or, where a part the tags
 * keep clear of covers that spot (Welcome's card on a short phone), under
 * the cup (`below`). Where such a part covers the cup's foot, so no cup is
 * seen, or neither spot is clear, the link hides (`none`) and takes no
 * focus out of sight. Its reach is placed all the same, so the place tags
 * keep clear of the cup and its steam.
 */
function reachOver(
  workshop: ReturnType<typeof useWorkshop>,
  footAt: AnchorId,
): (anchor: Anchor, el: HTMLElement) => { x: number; y: number } {
  return (anchor, el) => {
    const cup = workshop.anchors()[footAt];
    const foot = Math.max(anchor.y, cup?.y ?? anchor.y);
    el.style.setProperty("--reach", `${String(Math.round(foot - anchor.y))}px`);
    const hung = el.firstElementChild as HTMLElement | null;
    const half = (hung?.offsetWidth ?? 0) / 2;
    const x = anchor.x;
    const label =
      clamp(x, EDGE_PX + half, window.innerWidth - EDGE_PX - half) - half;
    el.style.setProperty(
      "--shift",
      `${String(Math.round(label + half - x))}px`,
    );
    if (!(hung instanceof HTMLAnchorElement)) return { x, y: anchor.y };
    const tall =
      (hung.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0;
    // Another room link's reach is unseen: a label shown over it hides nothing.
    const parts = clearOf(el)
      .filter(
        (part) => !el.contains(part) && !part.hasAttribute("data-room-reach"),
      )
      .map((part) => part.getBoundingClientRect());
    const clear = (left: number, top: number, right: number, bottom: number) =>
      !parts.some(
        (r) =>
          left < r.right && right > r.left && top < r.bottom && bottom > r.top,
      );
    const cupX = cup?.x ?? anchor.x;
    const seen = clear(cupX - 1, foot - 1, cupX + 1, foot);
    const above =
      anchor.y - tall >= EDGE_PX &&
      clear(label, anchor.y - tall, label + 2 * half, anchor.y);
    const below =
      foot + tall <= window.innerHeight - EDGE_PX &&
      clear(label, foot, label + 2 * half, foot + tall);
    hung.dataset.hang = !seen
      ? "none"
      : above
        ? "above"
        : below
          ? "below"
          : "none";
    return { x, y: anchor.y };
  };
}

/** A takeaway cup: its outline in the link's colour, its coffee in the support's, or white where the label itself turns the support's colour (the pointer on the label, keyboard focus), never for a pointer over the cup alone. */
function CupIcon(): ReactNode {
  return (
    <svg
      viewBox="0 0 24 34"
      aria-hidden="true"
      focusable="false"
      className="h-6 w-auto flex-none"
    >
      <path
        className="fill-(--support) transition-[fill] duration-(--duration-fast) group-hover/label:fill-pure-white group-focus-visible:fill-pure-white"
        d="M5.6 13.2 7.4 30a2 2 0 0 0 2 1.8h5.2a2 2 0 0 0 2-1.8l1.8-16.8z"
      />
      <path
        d="M3.5 9.5h17M4.6 9.5l2.8 20.6a2 2 0 0 0 2 1.7h5.2a2 2 0 0 0 2-1.7l2.8-20.6M5 9.5V7.4a1.4 1.4 0 0 1 1.4-1.4h11.2A1.4 1.4 0 0 1 19 7.4v2.1M7.4 6l.9-3.2a1.2 1.2 0 0 1 1.1-.8h5.2a1.2 1.2 0 0 1 1.1.8l.9 3.2M5.5 13.2h13"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** A brain: its outline in the link's colour, its folds in the figure's, or white where the label turns the figure's colour. */
function BrainIcon(): ReactNode {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className="h-6 w-auto flex-none"
    >
      <path
        className="fill-(--support) transition-[fill] duration-(--duration-fast) group-hover/label:fill-pure-white group-focus-visible:fill-pure-white"
        d="M12 4.5a3 3 0 0 0-5.6-1.4A3.2 3.2 0 0 0 3.2 7a3.4 3.4 0 0 0 .4 5.6 3.3 3.3 0 0 0 2.8 4.9A3 3 0 0 0 12 19.5zm0 0a3 3 0 0 1 5.6-1.4A3.2 3.2 0 0 1 20.8 7a3.4 3.4 0 0 1-.4 5.6 3.3 3.3 0 0 1-2.8 4.9A3 3 0 0 1 12 19.5z"
      />
      <path
        d="M12 4.5v15M12 4.5a3 3 0 0 0-5.6-1.4A3.2 3.2 0 0 0 3.2 7a3.4 3.4 0 0 0 .4 5.6 3.3 3.3 0 0 0 2.8 4.9A3 3 0 0 0 12 19.5M12 4.5a3 3 0 0 1 5.6-1.4A3.2 3.2 0 0 1 20.8 7a3.4 3.4 0 0 1-.4 5.6 3.3 3.3 0 0 1-2.8 4.9A3 3 0 0 1 12 19.5M7.5 9.5c1 0 2 .7 2 2M16.5 9.5c-1 0-2 .7-2 2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** A cloud on a rocket's flame: its outline in the link's colour, its body in the figure's, or white where the label turns the figure's colour. */
function CloudIcon(): ReactNode {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className="h-6 w-auto flex-none"
    >
      <path
        className="fill-(--support) transition-[fill] duration-(--duration-fast) group-hover/label:fill-pure-white group-focus-visible:fill-pure-white"
        d="M7 16.5a4 4 0 0 1-.6-8 5.5 5.5 0 0 1 10.6 1.2 3.5 3.5 0 0 1 .5 6.8z"
      />
      <path
        d="M7 16.5a4 4 0 0 1-.6-8 5.5 5.5 0 0 1 10.6 1.2 3.5 3.5 0 0 1 .5 6.8zM12 18.5v3M9.5 19l-.8 1.8M14.5 19l.8 1.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The hosts that hold Pip's toolbar: all but his bubble alone. */
type ToolbarHost = Exclude<DeckHost["kind"], "pip">;

/**
 * Where Pip's controls sit: along the room's foot (on a wide screen to the
 * right, clear of Welcome's card), or in the screen's flow. Each width sets
 * its own margins: the app's stylesheet comes after the client's, so a
 * plain utility it also uses would beat a breakpoint's.
 */
const DOCK: Record<ToolbarHost, string> = {
  room: "fixed inset-x-4 bottom-4 z-10 w-fit max-md:mx-auto md:max-lg:mx-0 lg:mr-0 lg:ml-auto",
  inline: "w-fit max-w-full",
};

/** Moves focus along a row of controls with the arrows, as a toolbar does; Tab leaves it as ever. */
function moveAlong(event: ReactKeyboardEvent<HTMLElement>): void {
  const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
  if (!keys.includes(event.key)) return;
  const tools = [
    ...event.currentTarget.querySelectorAll<HTMLElement>("[data-tool]"),
  ];
  const at = tools.indexOf(event.target as HTMLElement);
  if (at === -1) return;
  const last = tools.length - 1;
  const to =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? last
        : event.key === "ArrowRight"
          ? Math.min(last, at + 1)
          : Math.max(0, at - 1);
  event.preventDefault();
  tools[to]?.focus();
}

/** Pip's toolbar: Say hello, Send Pip to, What's next and, in the room, Explore with Pip. */
function PipToolbar({
  kind,
  focusExplore,
  places,
  onHello,
  onSend,
  onNext,
  onExplore,
}: {
  kind: ToolbarHost;
  /** Drawn again as Explore closes, the toolbar focuses Explore with Pip. */
  focusExplore: boolean;
  places: readonly WorkshopPlace[];
  onHello: () => void;
  onSend: (spot: SpotId) => void;
  onNext: () => void;
  onExplore: (() => void) | null;
}): ReactNode {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focusExplore)
      bar.current?.querySelector<HTMLElement>("[data-explore]")?.focus();
  }, [focusExplore]);
  return (
    <div
      ref={bar}
      role="toolbar"
      aria-label="Pip"
      data-pip-toolbar=""
      onKeyDown={moveAlong}
      className={cx(
        SURFACE,
        DOCK[kind],
        "flex flex-wrap items-center justify-center gap-2 p-2",
      )}
    >
      <Button data-tool="" className={TOOL} onClick={onHello}>
        Say hello
      </Button>
      <SendMenu places={places} onSend={onSend} />
      <Button data-tool="" className={TOOL} onClick={onNext}>
        What's next
      </Button>
      {onExplore !== null && (
        <Button
          data-tool=""
          data-explore=""
          className={TOOL}
          onClick={onExplore}
        >
          Explore with Pip
        </Button>
      )}
    </div>
  );
}

/** Send Pip to: a list of the room's spots, each Level's place first; Esc closes it and focus goes back to its button. */
function SendMenu({
  places,
  onSend,
}: {
  places: readonly WorkshopPlace[];
  onSend: (spot: SpotId) => void;
}): ReactNode {
  const [open, setOpen] = useState(false);
  const list = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus)
      wrap.current?.querySelector<HTMLElement>("[data-tool]")?.focus();
  }, []);
  useEffect(() => {
    if (!open) return;
    wrap.current?.querySelector<HTMLElement>("[data-spot]")?.focus();
    const outside = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) close(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      close(true);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, close]);
  const spots: { spot: SpotId; level: string | null }[] = [
    ...places.map((p) => ({ spot: p.id, level: LEVEL_NAMES[p.level] })),
    ...OTHER_SPOTS.map((spot) => ({ spot, level: null })),
  ];
  return (
    <div ref={wrap} className="relative">
      <Button
        data-tool=""
        className={TOOL}
        aria-expanded={open}
        aria-controls={list}
        iconEnd="chevron"
        onClick={() => {
          setOpen((o) => !o);
        }}
      >
        Send Pip to
      </Button>
      {open && (
        <ul
          id={list}
          aria-label="Send Pip to"
          className={cx(
            SURFACE,
            // Never wider than the window inside its gutters, so with 200% text it stays on the page above its button, which a phone centres; a spot's name and its Level then wrap.
            "absolute bottom-full left-1/2 z-10 mb-2 grid w-max max-w-window min-w-[min(--spacing(48),var(--container-window))] -translate-x-1/2 gap-0.5 p-1.5",
          )}
        >
          {spots.map(({ spot, level }) => (
            <li key={spot}>
              <button
                type="button"
                data-spot={spot}
                onClick={() => {
                  onSend(spot);
                  close(true);
                }}
                className="flex min-h-11 w-full cursor-pointer flex-wrap items-center justify-between gap-x-4 rounded-md px-3 text-left text-control text-text hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <span>{SPOT_NAMES[spot].label}</span>
                {level !== null && (
                  <span className="text-sm text-muted">{level}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Explore: Pip's steering keys, and on a touch screen the stick, move him
 * while it is on; Esc or Done leaves, and focus goes to Done as it opens
 * and back to Explore with Pip as it closes. The words name no key.
 */
function ExploreBar({ onDone }: { onDone: () => void }): ReactNode {
  const workshop = useWorkshop();
  const touch = useTouch();
  const bar = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  useLayoutEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    bar.current?.querySelector<HTMLElement>("[data-done]")?.focus();
  }, []);
  useExploreKeys(
    workshop.send,
    useCallback(() => {
      done.current();
    }, []),
  );
  return (
    <>
      <div
        ref={bar}
        role="region"
        aria-label="Explore"
        data-explore-bar=""
        className={cx(SURFACE, DOCK.room, "flex items-center gap-3 p-2 pl-4")}
      >
        <p className="text-sm text-text">Steer Pip, or press Done to stop.</p>
        <Button
          data-done=""
          variant="primary"
          className={TOOL}
          onClick={onDone}
        >
          Done
        </Button>
      </div>
      {touch && <Stick steer={workshop.send} />}
    </>
  );
}

/** A touch screen: a pointer that is a finger, where the stick steers Pip. */
const TOUCH = "(any-pointer: coarse)";

/** Whether the device has a touch pointer, following it as that changes. */
function useTouch(): boolean {
  return useSyncExternalStore(
    (changed) => {
      if (typeof window.matchMedia !== "function") return () => undefined;
      const list = window.matchMedia(TOUCH);
      list.addEventListener("change", changed);
      return () => {
        list.removeEventListener("change", changed);
      };
    },
    () =>
      typeof window.matchMedia === "function" &&
      window.matchMedia(TOUCH).matches,
    () => false,
  );
}

type Send = ReturnType<typeof useWorkshop>["send"];

/** An open menu or dialog on the page, which an Esc closes before it leaves Explore. */
const OPEN_POPUP = '[aria-expanded="true"], dialog[open], [aria-modal="true"]';

/**
 * The steering keys while Explore is on: held together they steer Pip
 * across the floor, Shift runs, Esc leaves. A key typed into a field, or
 * with a modifier other than Shift, is left be, and Tab is never heard.
 */
function useExploreKeys(send: Send, leave: () => void): void {
  useEffect(() => {
    const held = new Set<string>();
    let last: Steer = { x: 0, z: 0, run: false };
    const steer = (run: boolean) => {
      const next = keysSteer(held, run);
      if (next.x === last.x && next.z === last.z && next.run === last.run)
        return;
      last = next;
      send({ type: "steer", ...next });
    };
    const ignored = (event: KeyboardEvent) =>
      typesInto(event.target) || event.altKey || event.metaKey || event.ctrlKey;
    /** Whether a menu or dialog was open as the Esc being heard began. */
    let popupOpen = false;
    const down = (event: KeyboardEvent) => {
      if (event.key === "Escape")
        popupOpen = document.querySelector(OPEN_POPUP) !== null;
      if (ignored(event) || event.key === "Escape") return;
      if (STEER_KEYS[event.code] !== undefined) {
        event.preventDefault();
        held.add(event.code);
      }
      steer(event.shiftKey);
    };
    const up = (event: KeyboardEvent) => {
      held.delete(event.code);
      steer(event.shiftKey);
    };
    const lost = () => {
      held.clear();
      steer(false);
    };
    // Esc is heard last: a menu or dialog open as it began closes on it,
    // and only an Esc nothing else took leaves Explore.
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || ignored(event))
        return;
      if (popupOpen) return;
      event.preventDefault();
      leave();
    };
    // Heard first, so an arrow steering Pip moves nothing else on the page.
    window.addEventListener("keydown", down, true);
    window.addEventListener("keydown", escape);
    window.addEventListener("keyup", up, true);
    window.addEventListener("blur", lost);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keydown", escape);
      window.removeEventListener("keyup", up, true);
      window.removeEventListener("blur", lost);
      if (last.x !== 0 || last.z !== 0)
        send({ type: "steer", x: 0, z: 0, run: false });
    };
  }, [send, leave]);
}

/** The stick: drag inside its ring to walk Pip that way, past the ring to run. */
function Stick({ steer }: { steer: Send }): ReactNode {
  const ring = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const held = useRef<number | null>(null);
  const [running, setRunning] = useState(false);
  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const box = ring.current?.getBoundingClientRect();
    if (box === undefined) return;
    const reach = box.width / 2;
    const dx = event.clientX - (box.left + reach);
    const dy = event.clientY - (box.top + box.height / 2);
    const s = stickSteer(dx, dy, reach);
    const k = Math.min(1, reach / (Math.hypot(dx, dy) || 1));
    if (knob.current)
      knob.current.style.transform = `translate(${String(dx * k)}px, ${String(dy * k)}px)`;
    setRunning(s.run);
    steer({ type: "steer", ...s });
  };
  const end = () => {
    held.current = null;
    if (knob.current) knob.current.style.transform = "";
    setRunning(false);
    steer({ type: "steer", x: 0, z: 0, run: false });
  };
  return (
    <div
      ref={ring}
      role="application"
      aria-label="Steer Pip: drag to walk, drag past the ring to run"
      data-stick=""
      className={cx(
        "fixed bottom-24 left-4 z-10 grid size-28 lg:right-4 lg:left-auto touch-none place-items-center rounded-full border-2 bg-surface shadow-md select-none",
        running ? "border-accent-mark" : "border-line-2",
      )}
      onPointerDown={(event) => {
        held.current = event.pointerId;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // A pointer already let go cannot be captured; its moves still come here.
        }
        move(event);
      }}
      onPointerMove={(event) => {
        if (held.current === event.pointerId) move(event);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span
        ref={knob}
        aria-hidden="true"
        className="grid size-12 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-ink shadow-sm"
      >
        {running ? "Run" : "Walk"}
      </span>
    </div>
  );
}
