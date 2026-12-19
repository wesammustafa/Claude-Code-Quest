// The workshop's parts on the page (the warm workshop, D8), on the mounted
// client with the Scene on: Welcome over the room keeps its host, and the
// renderer, a stand-in that draws the workshop's anchors, cards and pick
// where the test says, draws the deck there. A tap on Pip greets him, a
// tap on the floor walks him, a tap on a card opens its Lesson, a tap on
// the page's own controls stays theirs; the tags link to each place's
// Lesson and keep clear of each other on a small phone; Explore steers
// him only while it is on and never takes Tab; the still tier draws none
// of it. jsdom has no WebGL.
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useContext, useEffect, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { CourseView } from "@quest/contract";
import {
  course,
  fullCourse,
  overview,
  overviewAt,
  snapshotOf,
} from "../../../e2e/snapshots";
import { renderMounted } from "../../../test/mounted";
import { drawingTier, LOOK } from "../../../test/scene";
import type {
  SceneFigure,
  SceneFigureKind,
  SceneMount,
  SceneProps,
  SceneSupport,
} from "../../mount/types";
import { SceneContext, useScenePip } from "../context";
import { journeyPathOf } from "../path";
import { resetTierProbes } from "../tier";
import { DeckPortal } from "./Deck";
import {
  workshopOf,
  type Anchors,
  type PipCommand,
  type WorkshopPick,
} from "./store";

interface Drawn {
  commands: PipCommand[];
  pick: WorkshopPick;
  loads: number;
  /** The workshop's support hover flag, which lights the cup's glow and steam, once drawn. */
  lit?: () => boolean;
  /** The workshop's figure hover flag, which hurries a figure, once drawn. */
  hurried?: (kind: SceneFigureKind) => boolean;
  /** Where the stand-in draws the anchors, if not where it draws them for every other test. */
  anchors?: Anchors;
}

/** The 3D Pip standing in the room: he holds Pip, as WorkshopPip does once drawn. */
function HeldPip(): null {
  useScenePip();
  return null;
}

/** A renderer that draws the workshop's anchors and one card, picks what the test says, and hears Pip's commands; with the mount's `pip`, its Pip holds Pip. */
function sceneWith(
  drawn: Drawn,
  support?: SceneSupport,
  figures?: readonly SceneFigure[],
): SceneMount {
  function StandIn({
    pip = false,
    stations,
    support,
    figures,
  }: SceneProps): ReactNode {
    const hub = useContext(SceneContext);
    useEffect(() => {
      const workshop = workshopOf(hub);
      drawn.lit = workshop.supportHover;
      drawn.hurried = workshop.figureHover;
      const offCommands = workshop.onCommand((c) => drawn.commands.push(c));
      const offPick = workshop.setPick(() => drawn.pick);
      workshop.setAnchors(
        drawn.anchors ?? {
          noticeboard: { x: 300, y: 300, visible: true, ahead: true },
          organizer: { x: 700, y: 300, visible: true, ahead: true },
          pip: { x: 500, y: 500, visible: true, ahead: true },
          support: { x: 800, y: 200, visible: true, ahead: true },
          cup: { x: 800, y: 260, visible: true, ahead: true },
          "figure:brain": { x: 400, y: 380, visible: true, ahead: true },
          "figure-foot:brain": { x: 400, y: 460, visible: true, ahead: true },
          "figure:cloud": { x: 600, y: 150, visible: true, ahead: true },
          "figure-foot:cloud": { x: 600, y: 240, visible: true, ahead: true },
        },
      );
      journeyPathOf(hub).setView({
        points: [{ lesson: "b-2", x: 300, y: 200, r: 30, lit: true }],
        pip: null,
      });
      workshop.setReady(true);
      return () => {
        offCommands();
        offPick();
        workshop.setReady(false);
      };
    }, [hub]);
    return (
      <>
        {pip && <HeldPip />}
        <DeckPortal
          pip={pip}
          stations={stations}
          {...(support === undefined ? {} : { support })}
          {...(figures === undefined ? {} : { figures })}
        />
      </>
    );
  }
  return {
    load: () => {
      drawn.loads += 1;
      return Promise.resolve({ default: StandIn });
    },
    look: LOOK,
    pip: true,
    ...(support === undefined ? {} : { support }),
    ...(figures === undefined ? {} : { figures }),
  };
}

/** Welcome over the room, with the deck drawn: a returning Learner (b-1 to b-3 done) unless `course` says; with `support`, the room's cup asks for it; with `anchors`, the stand-in draws them there. */
async function onWelcome(
  course: CourseView = fullCourse,
  support?: SceneSupport,
  anchors?: Anchors,
  figures?: readonly SceneFigure[],
) {
  const drawn: Drawn = {
    commands: [],
    pick: null,
    loads: 0,
    ...(anchors === undefined ? {} : { anchors }),
  };
  const mounted = renderMounted(
    "/",
    snapshotOf(overviewAt("b-4"), { course }),
    { scene: sceneWith(drawn, support, figures) },
  );
  await screen.findByRole("toolbar", { name: "Pip" });
  return Object.assign(drawn, { posts: mounted.posts });
}

/** A phone or tablet: a finger is one of the page's pointers. */
function touchScreen() {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(any-pointer: coarse)",
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

const room = () => document.querySelector<HTMLElement>("main[data-room]");

/** A tap at (x, y) on `el`: pressed and let go in place. */
function tap(el: Element, x: number, y: number) {
  fireEvent.pointerDown(el, {
    pointerId: 1,
    isPrimary: true,
    button: 0,
    clientX: x,
    clientY: y,
  });
  fireEvent.pointerUp(el, {
    pointerId: 1,
    isPrimary: true,
    button: 0,
    clientX: x,
    clientY: y,
  });
}

const key = (code: string, type: "keyDown" | "keyUp" = "keyDown") =>
  fireEvent[type](document.body, { key: code, code });

/** A 320 by 568 phone's room: Beginner's noticeboard off the left, Intermediate's kit organizer under where Welcome's card stands, Advanced's release desk lower down, and the cup between them. */
const SMALL_PHONE: Anchors = {
  noticeboard: { x: 60, y: 250, visible: true, ahead: true },
  organizer: { x: 280, y: 200, visible: true, ahead: true },
  "release-desk": { x: 280, y: 385, visible: true, ahead: true },
  pip: { x: 190, y: 400, visible: true, ahead: true },
  support: { x: 225, y: 314, visible: true, ahead: true },
  cup: { x: 225, y: 347, visible: true, ahead: true },
};

/**
 * The page as the deck measures it on a 320 by 568 phone: Welcome's card
 * over the room's top, Pip's toolbar along its foot, each place tag at a
 * phone's size (the next Lesson's with its title, the others their Level
 * alone) with its box hung over its holder's point, centred on it; with
 * `reach`, the support link's reach there.
 */
function smallPhone(reach?: DOMRect): void {
  const SIZES: Record<string, readonly [number, number]> = {
    noticeboard: [224, 76],
    organizer: [129, 44],
    "release-desk": [104, 44],
  };
  const size = (el: HTMLElement) => SIZES[el.dataset.placeTag ?? ""] ?? [0, 0];
  vi.stubGlobal("innerWidth", 320);
  vi.stubGlobal("innerHeight", 568);
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(
    function (this: HTMLElement) {
      return size(this)[0];
    },
  );
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
    function (this: HTMLElement) {
      return size(this)[1];
    },
  );
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      if (this.matches("[data-welcome-card]"))
        return new DOMRect(16, 56, 288, 208);
      if (this.matches("[data-pip-toolbar]"))
        return new DOMRect(16, 438, 288, 114);
      if (
        reach !== undefined &&
        this.matches("a[data-support-tag] > :last-child")
      )
        return reach;
      const [width, tall] = size(this);
      const at = /translate\((.+)px, (.+)px\)/.exec(
        this.parentElement?.style.transform ?? "",
      );
      return at === null
        ? new DOMRect()
        : new DOMRect(
            Number(at[1]) - width / 2,
            Number(at[2]) - tall,
            width,
            tall,
          );
    },
  );
}

/** Where a place's tag stands: its holder's move. */
const tagAt = (place: string) =>
  document
    .querySelector(`a[data-place-tag=${place}]`)
    ?.closest<HTMLElement>("[data-anchored]")?.style.transform;

beforeEach(drawingTier);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("taps on the room", () => {
  test("a tap on Pip greets him, and his bubble says hello", async () => {
    const drawn = await onWelcome();
    drawn.pick = { kind: "pip" };
    tap(room() as HTMLElement, 500, 520);
    expect(drawn.commands).toEqual([{ type: "greet" }]);
    expect(
      within(
        document.querySelector(
          "[data-pip-bubble] [role=status]",
        ) as HTMLElement,
      ).getByText("Hello!"),
    ).toBeInTheDocument();
  });

  test("a tap on the floor walks him there; a tap on the welcome card or a button is the page's", async () => {
    const drawn = await onWelcome();
    drawn.pick = { kind: "floor", x: 1.5, z: -2 };
    tap(room() as HTMLElement, 600, 600);
    expect(drawn.commands).toEqual([
      { type: "goTo", to: { floor: { x: 1.5, z: -2 } } },
    ]);
    const card = document.querySelector("[data-welcome-card]") as HTMLElement;
    tap(card, 100, 100);
    // Say hello is the toolbar's alone once the 3D Pip stands in the room.
    const hello = screen.getAllByRole("button", { name: "Say hello" });
    expect(hello).toHaveLength(1);
    expect(card).not.toContainElement(hello[0] ?? null);
    tap(hello[0] as HTMLElement, 100, 100);
    // The button's own click greets; no tap reached the room.
    expect(drawn.commands).toHaveLength(1);
  });

  test("a tap on a card opens that Lesson's overview", async () => {
    const drawn = await onWelcome();
    drawn.pick = { kind: "place", place: "noticeboard" };
    tap(room() as HTMLElement, 305, 205);
    await waitFor(() => {
      expect(window.location.pathname).toBe("/lesson/b-2/");
    });
    expect(drawn.commands).toEqual([]);
  });
});

describe("Welcome's card for a returning Learner", () => {
  test("one who came in by a Lesson's own link, never welcomed, is welcomed back and continues to the next Lesson where it stands", async () => {
    const drawn = await onWelcome();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Welcome back.",
    );
    expect(
      screen.queryByRole("button", { name: "Start the first lesson" }),
    ).toBeNull();
    fireEvent.click(
      screen.getByRole("button", {
        name: /^Continue: Keep a session on track/,
      }),
    );
    await waitFor(() => {
      expect(drawn.posts.map((p) => p.action)).toContainEqual({
        type: "lesson.open",
        lesson: "b-4",
      });
    });
    expect(drawn.posts.map((p) => p.action.type)).not.toContain(
      "welcome.finish",
    );
  });
});

describe("the place tags", () => {
  test("each links to its place's next Lesson, the course's next marked", async () => {
    await onWelcome();
    const board = document.querySelector("a[data-place-tag=noticeboard]");
    expect(board?.getAttribute("href")).toBe("/lesson/b-4/");
    expect(board?.hasAttribute("data-next")).toBe(true);
    const kit = document.querySelector("a[data-place-tag=organizer]");
    expect(kit?.getAttribute("href")).toBe("/lesson/i-1/");
    expect(kit?.hasAttribute("data-next")).toBe(false);
    // A place the renderer does not draw in view keeps its tag out of reach.
    expect(
      document
        .querySelector("a[data-place-tag=release-desk]")
        ?.closest("[data-anchored]")
        ?.getAttribute("data-anchored"),
    ).toBe("hidden");
  });

  test("a complete Level's tag says so and opens its last core Lesson, where the Learner's work is", async () => {
    const done: CourseView = {
      ...fullCourse,
      levels: fullCourse.levels.map((level) =>
        level.id === "beginner"
          ? {
              ...level,
              complete: true,
              lessons: level.lessons.map((l) => ({ ...l, complete: true })),
            }
          : level,
      ),
      next: "i-1",
    };
    await onWelcome(done);
    const board = document.querySelector("a[data-place-tag=noticeboard]");
    expect(board?.getAttribute("href")).toBe("/lesson/b-capstone/");
    expect(board?.hasAttribute("data-done")).toBe(true);
    expect(board?.textContent).toContain("Beginner · complete");
  });

  test("a Level whose core Lessons are done is complete with a lab left, and its tag opens its last core Lesson, not the lab", async () => {
    const first = fullCourse.levels[0]?.lessons[0];
    if (first === undefined) throw new Error("fullCourse has no Lesson");
    const lab = {
      ...first,
      id: "b-lab",
      number: 1,
      title: "A lab left to do",
      optional: true,
      complete: false,
    };
    const coreDone: CourseView = {
      ...fullCourse,
      levels: fullCourse.levels.map((level) =>
        level.id === "beginner"
          ? {
              ...level,
              complete: true,
              lessons: [
                ...level.lessons.map((l) => ({ ...l, complete: true })),
                lab,
              ],
            }
          : level,
      ),
      next: "i-1",
    };
    await onWelcome(coreDone);
    const board = document.querySelector("a[data-place-tag=noticeboard]");
    expect(board?.hasAttribute("data-done")).toBe(true);
    expect(board?.getAttribute("href")).toBe("/lesson/b-capstone/");
  });

  test("on a 320 by 568 phone none covers another: one that lands on a tag before it takes the nearest spot clear of the tags, Welcome's card and Pip's toolbar, beside a tag where it fits under none", async () => {
    smallPhone();
    await onWelcome(fullCourse, undefined, SMALL_PHONE);
    // Beginner's goes under the card, at the gutter, as before.
    expect(tagAt("noticeboard")).toBe("translate(128px, 348px)");
    // Intermediate's, under the card too, would cover Beginner's right end: it goes under that, its gap kept.
    expect(tagAt("organizer")).toBe("translate(239.5px, 400px)");
    // Advanced's would cover both, and under Intermediate's it would sit under Pip's toolbar: it shares Intermediate's row, left of it.
    expect(tagAt("release-desk")).toBe("translate(115px, 400px)");
  });
});

describe("the support cup's link", () => {
  const SUPPORT: SceneSupport = {
    href: "https://support.example/pip",
    label: "Buy Pip a coffee",
    thanks: "Thanks for thinking of me!",
    colour: "#ffdd00",
  };
  const link = () =>
    screen.queryByRole("link", {
      name: "Buy Pip a coffee (opens in a new tab)",
    });
  const bubble = () =>
    document.querySelector("[data-pip-bubble] [role=status]")?.textContent;
  let visibility: DocumentVisibilityState = "visible";
  const show = (state: DocumentVisibilityState) => {
    visibility = state;
    fireEvent(document, new Event("visibilitychange"));
  };
  beforeEach(() => {
    visibility = "visible";
    vi.spyOn(document, "visibilityState", "get").mockImplementation(
      () => visibility,
    );
  });

  /** The link's label, and its reach over the steam and the cup. */
  const label = () =>
    link()?.querySelector<HTMLElement>("[data-support-label]") ?? null;
  const reach = () => link()?.lastElementChild ?? null;
  const shown = () => link()?.hasAttribute("data-shown") === true;

  test("for every Learner, a fresh one too, it opens the mount's page in a new tab, its label hidden at rest", async () => {
    const drawn = await onWelcome(course, SUPPORT);
    const a = link();
    expect(a).toHaveAttribute("href", SUPPORT.href);
    expect(a).toHaveAttribute("target", "_blank");
    expect(a).toHaveAttribute("rel", "noopener noreferrer");
    expect(label()).toHaveTextContent("Buy Pip a coffee");
    expect(shown()).toBe(false);
    expect(drawn.lit?.()).toBe(false);
  });

  test("none shows without the mount's support", async () => {
    await onWelcome(fullCourse);
    expect(link()).toBeNull();
  });

  test("the pointer over the cup shows the label and lights the steam; crossing to the label keeps it, and it hides a moment after the pointer leaves both", async () => {
    const drawn = await onWelcome(fullCourse, SUPPORT);
    const cup = reach() as Element;
    fireEvent.pointerEnter(cup, { pointerType: "mouse" });
    expect(shown()).toBe(true);
    expect(drawn.lit?.()).toBe(true);
    // From the cup up to the label: out of the one, into the other.
    fireEvent.pointerLeave(cup, { pointerType: "mouse" });
    expect(shown()).toBe(true);
    fireEvent.pointerEnter(label() as Element, { pointerType: "mouse" });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 600));
    });
    expect(shown()).toBe(true);
    fireEvent.pointerLeave(label() as Element, { pointerType: "mouse" });
    expect(shown()).toBe(true);
    await waitFor(() => {
      expect(shown()).toBe(false);
    });
    expect(drawn.lit?.()).toBe(false);
  });

  test("a touch's first tap on the cup shows the label and keeps the page; a tap on the label opens it, and a tap elsewhere hides the label", async () => {
    await onWelcome(fullCourse, SUPPORT);
    const press = (el: Element) => {
      fireEvent.pointerEnter(el, { pointerType: "touch" });
      fireEvent.pointerDown(el, { pointerType: "touch" });
      // A tap's click counts one press.
      return fireEvent.click(el, { detail: 1 });
    };
    // fireEvent.click is false once the click's default was prevented.
    expect(press(reach() as Element)).toBe(false);
    expect(shown()).toBe(true);
    expect(press(label() as Element)).toBe(true);
    expect(shown()).toBe(true);
    fireEvent.pointerDown(document.body, { pointerType: "touch" });
    expect(shown()).toBe(false);
  });

  test("a touch on the cup that never becomes a click, as a drag, leaves Enter on the link to open the page", async () => {
    await onWelcome(fullCourse, SUPPORT);
    // A drag the page took: the press is dropped, so a later click of no press is no first tap.
    fireEvent.pointerDown(reach() as Element, { pointerType: "touch" });
    fireEvent.pointerCancel(reach() as Element, { pointerType: "touch" });
    expect(fireEvent.click(link() as Element, { detail: 1 })).toBe(true);
    // A press left with neither a click nor a cancel: Enter's click, its detail 0, still opens the page.
    fireEvent.pointerDown(reach() as Element, { pointerType: "touch" });
    expect(fireEvent.click(link() as Element, { detail: 0 })).toBe(true);
    expect(shown()).toBe(false);
  });

  test("followed, Pip thanks the Learner only once the page has been hidden and shown again", async () => {
    await onWelcome(fullCourse, SUPPORT);
    fireEvent.pointerEnter(reach() as Element, { pointerType: "mouse" });
    fireEvent.pointerDown(reach() as Element, { pointerType: "mouse" });
    expect(fireEvent.click(reach() as Element)).toBe(true);
    expect(label()).toHaveTextContent("Buy Pip a coffee");
    show("visible");
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    expect(bubble()).not.toContain(SUPPORT.thanks);
    show("hidden");
    show("visible");
    await waitFor(() => {
      expect(bubble()).toContain(SUPPORT.thanks);
    });
  });

  test("keyboard focus shows the label and lights the steam, which stay while the link keeps focus, the pointer gone", async () => {
    const drawn = await onWelcome(fullCourse, SUPPORT);
    const a = link() as HTMLElement;
    // Tabbed to, so its focus is the keyboard's.
    fireEvent.keyDown(document.body, { key: "Tab" });
    act(() => {
      a.focus();
    });
    expect(shown()).toBe(true);
    expect(drawn.lit?.()).toBe(true);
    fireEvent.pointerEnter(a, { pointerType: "mouse" });
    fireEvent.pointerLeave(a, { pointerType: "mouse" });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 600));
    });
    expect(shown()).toBe(true);
    expect(drawn.lit?.()).toBe(true);
    act(() => {
      a.blur();
    });
    expect(shown()).toBe(false);
    expect(drawn.lit?.()).toBe(false);
  });

  test("where Welcome's card covers the spot over the steam it hangs under the cup; where the card hides the cup it hides, its reach still over the cup", async () => {
    // The stand-in draws the top of the steam at (800, 200) and the cup's foot at (800, 260).
    let cardFoot = 230;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        return this.matches("[data-welcome-card]")
          ? new DOMRect(0, 0, 1024, cardFoot)
          : new DOMRect();
      },
    );
    await onWelcome(fullCourse, SUPPORT);
    const a = link() as HTMLElement;
    const placed = a.closest<HTMLElement>("[data-anchored]");
    expect(a.dataset.hang).toBe("below");
    cardFoot = 300;
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(a.dataset.hang).toBe("none");
    // Still placed over the cup, so the place tags keep clear of it.
    expect(placed?.dataset.anchored).toBe("shown");
    expect(placed?.style.transform).toBe("translate(800px, 200px)");
  });

  test("the place tags keep clear of the cup and its steam, never of the room its hidden label keeps", async () => {
    // The kit organizer's tag stands at (700, 300). The link's box runs over it, as its hidden label's room does on a short phone; its reach, over the steam and the cup, stands beside it, then over it.
    let reachBox = new DOMRect(780, 200, 40, 60);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        if (this.matches("a[data-support-tag]"))
          return new DOMRect(650, 200, 170, 120);
        if (this.matches("a[data-support-tag] > :last-child")) return reachBox;
        return new DOMRect();
      },
    );
    await onWelcome(fullCourse, SUPPORT);
    const tag = document
      .querySelector("a[data-place-tag=organizer]")
      ?.closest<HTMLElement>("[data-anchored]");
    expect(tag?.style.transform).toBe("translate(700px, 300px)");
    reachBox = new DOMRect(680, 260, 40, 60);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    // Below the reach, its gap kept.
    expect(tag?.style.transform).toBe("translate(700px, 328px)");
  });

  test("on a 320 by 568 phone, where no spot clear of the other tags keeps clear of the reach too, a tag covers the least of it, and none covers another", async () => {
    // The reach over the steam and the cup, right of the room's middle, under the card's foot.
    smallPhone(new DOMRect(203, 314, 44, 33));
    await onWelcome(fullCourse, SUPPORT, SMALL_PHONE);
    // Beginner's goes under the card and then under the reach.
    expect(tagAt("noticeboard")).toBe("translate(128px, 431px)");
    // Intermediate's, sent under the reach too, would cover Beginner's; over Beginner's it would cover the whole reach, so it goes under the card, over the reach's top.
    expect(tagAt("organizer")).toBe("translate(239.5px, 316px)");
    // Advanced's shares Intermediate's row, left of it and clear of the reach.
    expect(tagAt("release-desk")).toBe("translate(115px, 316px)");
  });
});

describe("the figures' links", () => {
  const FIGURES: readonly SceneFigure[] = [
    {
      kind: "brain",
      href: "https://brain.example/app",
      label: "Train your brain",
      colour: "#3a52e4",
    },
    {
      kind: "cloud",
      href: "https://cloud.example/p/CODE",
      label: "Free cloud credit",
      colour: "#1fc0f5",
    },
  ];
  const link = (name: string) =>
    screen.queryByRole("link", { name: `${name} (opens in a new tab)` });

  test("each figure opens its page in a new tab, its label hidden at rest", async () => {
    await onWelcome(course, undefined, undefined, FIGURES);
    for (const figure of FIGURES) {
      const a = link(figure.label);
      expect(a).toHaveAttribute("href", figure.href);
      expect(a).toHaveAttribute("target", "_blank");
      expect(a).toHaveAttribute("rel", "noopener noreferrer");
      expect(
        a?.querySelector(`[data-figure-${figure.kind}-label]`),
      ).toHaveTextContent(figure.label);
      expect(a?.hasAttribute("data-shown")).toBe(false);
    }
  });

  test("none shows without the mount's figures", async () => {
    await onWelcome(course);
    expect(link("Train your brain")).toBeNull();
    expect(link("Free cloud credit")).toBeNull();
  });

  test("the pointer over a figure shows its label and hurries that figure alone, until a moment after it leaves", async () => {
    const drawn = await onWelcome(fullCourse, undefined, undefined, FIGURES);
    const brain = link("Train your brain") as HTMLElement;
    const reach = brain.lastElementChild as Element;
    fireEvent.pointerEnter(reach, { pointerType: "mouse" });
    expect(brain.hasAttribute("data-shown")).toBe(true);
    expect(drawn.hurried?.("brain")).toBe(true);
    expect(drawn.hurried?.("cloud")).toBe(false);
    fireEvent.pointerLeave(reach, { pointerType: "mouse" });
    await waitFor(() => {
      expect(brain.hasAttribute("data-shown")).toBe(false);
    });
    expect(drawn.hurried?.("brain")).toBe(false);
  });
});

describe("Pip's toolbar", () => {
  test("Send Pip to lists the room's spots; one sends him, and Esc closes the list with focus back on its button", async () => {
    const drawn = await onWelcome();
    const send = screen.getByRole("button", { name: "Send Pip to" });
    fireEvent.click(send);
    expect(send).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("button", { name: /^Workbench/ }));
    expect(drawn.commands).toEqual([{ type: "goTo", to: { spot: "bench" } }]);
    fireEvent.click(send);
    key("Escape");
    expect(send).toHaveAttribute("aria-expanded", "false");
    expect(send).toHaveFocus();
  });

  test("What's next walks him to the next Lesson's place and says its title", async () => {
    const drawn = await onWelcome();
    fireEvent.click(screen.getByRole("button", { name: "What's next" }));
    expect(drawn.commands).toEqual([
      { type: "goTo", to: { spot: "noticeboard" } },
    ]);
    expect(
      document.querySelector("[data-pip-bubble] [role=status]")?.textContent,
    ).toMatch(/^Next: /);
  });
});

describe("Explore", () => {
  test("the steering keys move Pip only while it is on, Tab is never taken, and Esc leaves with focus back on its button", async () => {
    const drawn = await onWelcome();
    // Off: an arrow is the page's.
    expect(key("ArrowUp")).toBe(true);
    key("ArrowUp", "keyUp");
    expect(drawn.commands).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "Explore with Pip" }));
    expect(drawn.commands).toEqual([{ type: "explore", on: true }]);
    expect(screen.getByRole("button", { name: "Done" })).toHaveFocus();
    // A mouse and keys only: no stick.
    expect(screen.queryByRole("application")).toBeNull();
    expect(key("ArrowUp")).toBe(false);
    expect(drawn.commands.at(-1)).toEqual({
      type: "steer",
      x: 0,
      z: -1,
      run: false,
    });
    expect(key("Tab")).toBe(true);
    key("ArrowUp", "keyUp");
    expect(drawn.commands.at(-1)).toEqual({
      type: "steer",
      x: 0,
      z: 0,
      run: false,
    });

    key("Escape");
    expect(drawn.commands.at(-1)).toEqual({ type: "explore", on: false });
    expect(
      screen.getByRole("button", { name: "Explore with Pip" }),
    ).toHaveFocus();
    const heard = drawn.commands.length;
    expect(key("ArrowUp")).toBe(true);
    expect(drawn.commands).toHaveLength(heard);
  });

  test("with a menu open, Esc closes it first; the next Esc leaves Explore", async () => {
    const drawn = await onWelcome();
    fireEvent.click(screen.getByRole("button", { name: "Explore with Pip" }));
    // A page menu open over Explore: its button says so until it closes.
    const menu = document.createElement("button");
    menu.setAttribute("aria-expanded", "true");
    document.body.append(menu);
    const closes = (event: KeyboardEvent) => {
      if (event.key === "Escape") menu.setAttribute("aria-expanded", "false");
    };
    document.addEventListener("keydown", closes);
    key("Escape");
    // The menu's own handler ran after Explore's look, so the first Esc is the menu's.
    expect(drawn.commands).toEqual([{ type: "explore", on: true }]);
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
    key("Escape");
    expect(drawn.commands.at(-1)).toEqual({ type: "explore", on: false });
    document.removeEventListener("keydown", closes);
    menu.remove();
  });

  test("a touch screen steers with the stick", async () => {
    touchScreen();
    await onWelcome();
    fireEvent.click(screen.getByRole("button", { name: "Explore with Pip" }));
    expect(
      screen.getByRole("application", { name: /^Steer Pip/ }),
    ).toBeInTheDocument();
  });

  test("a key typed into a field is the field's", async () => {
    const drawn = await onWelcome();
    fireEvent.click(screen.getByRole("button", { name: "Explore with Pip" }));
    const field = document.createElement("input");
    document.body.append(field);
    expect(fireEvent.keyDown(field, { key: "ArrowUp", code: "ArrowUp" })).toBe(
      true,
    );
    expect(drawn.commands).toEqual([{ type: "explore", on: true }]);
    field.remove();
  });
});

test("the still tier draws no deck: no Explore, no toolbar, no taps on the room, and Welcome's own card still works", async () => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  resetTierProbes();
  const drawn: Drawn = { commands: [], pick: { kind: "pip" }, loads: 0 };
  renderMounted("/", snapshotOf(overview), { scene: sceneWith(drawn) });
  expect(
    await screen.findByRole("button", { name: "Start the first lesson" }),
  ).toBeInTheDocument();
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
  tap(room() as HTMLElement, 500, 520);
  expect(drawn.loads).toBe(0);
  expect(drawn.commands).toEqual([]);
  expect(screen.queryByRole("toolbar", { name: "Pip" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Explore with Pip" })).toBeNull();
  expect(screen.getByRole("button", { name: "Say hello" })).toBeVisible();
});
