import { EnvironmentId, ProjectId, ThreadId } from "@t3tools/contracts/baseSchemas";
import { describe, expect, it } from "vite-plus/test";

import {
  planProjectColorWrites,
  planThreadColorWrite,
  resolveProjectRefsColor,
  resolveThreadColor,
  resolveThreadProjectColor,
} from "./projectColors.ts";

const LAPTOP = EnvironmentId.make("laptop");
const SERVER = EnvironmentId.make("server");
const APP = ProjectId.make("app");
const DOCS = ProjectId.make("docs");
const THREAD = ThreadId.make("thread");
const OTHER_THREAD = ThreadId.make("other-thread");

describe("project colors", () => {
  it("colors a thread with its project's color on its own machine", () => {
    const colors = new Map([[LAPTOP, { [APP]: "violet" as const }]]);
    expect(resolveThreadProjectColor({ environmentId: LAPTOP, projectId: APP }, colors)).toBe(
      "violet",
    );
    expect(resolveThreadProjectColor({ environmentId: SERVER, projectId: APP }, colors)).toBe(null);
    expect(
      resolveProjectRefsColor(
        [
          { environmentId: SERVER, projectId: APP },
          { environmentId: LAPTOP, projectId: APP },
        ],
        colors,
      ),
    ).toBe("violet");
  });

  it("writes the color on every machine of the project and keeps the other projects", () => {
    const colors = new Map([[LAPTOP, { [DOCS]: "teal" as const }]]);
    const writes = planProjectColorWrites({
      projectRefs: [
        { environmentId: LAPTOP, projectId: APP },
        { environmentId: SERVER, projectId: APP },
      ],
      color: "rose",
      colors,
    });
    expect(writes).toEqual([
      { environmentId: LAPTOP, patch: { projectColors: { [DOCS]: "teal", [APP]: "rose" } } },
      { environmentId: SERVER, patch: { projectColors: { [APP]: "rose" } } },
    ]);
  });

  it("removes the color when none is picked", () => {
    const colors = new Map([[LAPTOP, { [APP]: "rose" as const, [DOCS]: "teal" as const }]]);
    expect(
      planProjectColorWrites({
        projectRefs: [{ environmentId: LAPTOP, projectId: APP }],
        color: null,
        colors,
      }),
    ).toEqual([{ environmentId: LAPTOP, patch: { projectColors: { [DOCS]: "teal" } } }]);
  });

  it("shows a thread's own color in place of its project's color", () => {
    const colors = {
      projectColors: new Map([[LAPTOP, { [APP]: "violet" as const }]]),
      threadColors: new Map([
        [LAPTOP, { [THREAD]: { color: "rose" as const, style: "card" as const } }],
      ]),
    };
    expect(
      resolveThreadColor({ environmentId: LAPTOP, id: THREAD, projectId: APP }, colors),
    ).toEqual({ color: "rose", style: "card" });
    expect(
      resolveThreadColor({ environmentId: LAPTOP, id: OTHER_THREAD, projectId: APP }, colors),
    ).toEqual({ color: "violet", style: "bar" });
    expect(resolveThreadColor({ environmentId: SERVER, id: THREAD, projectId: APP }, colors)).toBe(
      null,
    );
  });

  it("writes a thread's color on its machine and keeps the other threads", () => {
    const threadColors = new Map([
      [LAPTOP, { [OTHER_THREAD]: { color: "teal" as const, style: "bar" as const } }],
    ]);
    const thread = { environmentId: LAPTOP, id: THREAD };
    expect(
      planThreadColorWrite({ thread, color: { color: "rose", style: "card" }, threadColors }),
    ).toEqual({
      environmentId: LAPTOP,
      patch: {
        threadColors: {
          [OTHER_THREAD]: { color: "teal", style: "bar" },
          [THREAD]: { color: "rose", style: "card" },
        },
      },
    });
    expect(
      planThreadColorWrite({
        thread: { environmentId: LAPTOP, id: OTHER_THREAD },
        color: null,
        threadColors,
      }),
    ).toEqual({ environmentId: LAPTOP, patch: { threadColors: {} } });
  });
});
