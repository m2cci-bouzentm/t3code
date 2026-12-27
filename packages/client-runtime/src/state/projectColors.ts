import type { EnvironmentId, ProjectId, ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ScopedProjectRef } from "@t3tools/contracts/environment";
import type { ProjectIconColor } from "@t3tools/contracts/project";
import type { ServerSettingsPatch, ThreadColor } from "@t3tools/contracts/settings";

/** The project colors each environment's settings hold, by environment. */
export type ProjectColorsByEnvironment = ReadonlyMap<
  EnvironmentId,
  Readonly<Record<ProjectId, ProjectIconColor>>
>;

/** The project colors of each connected environment, from its server settings. */
export function projectColorsByEnvironment(
  configs: ReadonlyMap<
    EnvironmentId,
    { readonly settings: { readonly projectColors: Readonly<Record<ProjectId, ProjectIconColor>> } }
  >,
): ProjectColorsByEnvironment {
  return new Map([...configs].map(([id, config]) => [id, config.settings.projectColors]));
}

/** The thread colors each environment's settings hold, by environment. */
export type ThreadColorsByEnvironment = ReadonlyMap<
  EnvironmentId,
  Readonly<Record<ThreadId, ThreadColor>>
>;

/** The thread colors of each connected environment, from its server settings. */
export function threadColorsByEnvironment(
  configs: ReadonlyMap<
    EnvironmentId,
    { readonly settings: { readonly threadColors: Readonly<Record<ThreadId, ThreadColor>> } }
  >,
): ThreadColorsByEnvironment {
  return new Map([...configs].map(([id, config]) => [id, config.settings.threadColors]));
}

/** The color a thread has set for itself on its own machine, without its project's. */
export function resolveThreadOwnColor(
  thread: { readonly environmentId: EnvironmentId; readonly id: ThreadId },
  threadColors: ThreadColorsByEnvironment,
): ThreadColor | null {
  const environmentColors = threadColors.get(thread.environmentId);
  if (environmentColors === undefined) return null;
  return environmentColors[thread.id] ?? null;
}

/**
 * The color a thread shows in thread lists: its own color when it has one, else its project's
 * color as a bar.
 */
export function resolveThreadColor(
  thread: {
    readonly environmentId: EnvironmentId;
    readonly id: ThreadId;
    readonly projectId: ProjectId;
  },
  colors: {
    readonly projectColors: ProjectColorsByEnvironment;
    readonly threadColors: ThreadColorsByEnvironment;
  },
): ThreadColor | null {
  const ownColor = resolveThreadOwnColor(thread, colors.threadColors);
  if (ownColor !== null) return ownColor;
  const projectColor = resolveThreadProjectColor(thread, colors.projectColors);
  if (projectColor === null) return null;
  return { color: projectColor, style: "bar" };
}

/**
 * The settings write that gives a thread its own color on its machine. `null` removes it, so
 * the thread shows its project's color again. The environment gets its whole map, the other
 * threads' entries kept.
 */
export function planThreadColorWrite(input: {
  readonly thread: { readonly environmentId: EnvironmentId; readonly id: ThreadId };
  readonly color: ThreadColor | null;
  readonly threadColors: ThreadColorsByEnvironment;
}): { readonly environmentId: EnvironmentId; readonly patch: ServerSettingsPatch } {
  const threadColors = { ...input.threadColors.get(input.thread.environmentId) };
  if (input.color === null) delete threadColors[input.thread.id];
  else threadColors[input.thread.id] = input.color;
  return { environmentId: input.thread.environmentId, patch: { threadColors } };
}

/** The color a thread carries in thread lists: its project's color on its own machine. */
export function resolveThreadProjectColor(
  thread: { readonly environmentId: EnvironmentId; readonly projectId: ProjectId },
  colors: ProjectColorsByEnvironment,
): ProjectIconColor | null {
  const environmentColors = colors.get(thread.environmentId);
  if (environmentColors === undefined) return null;
  return environmentColors[thread.projectId] ?? null;
}

/** The color of a project shown once for all its machines: the first copy that has one. */
export function resolveProjectRefsColor(
  projectRefs: ReadonlyArray<ScopedProjectRef>,
  colors: ProjectColorsByEnvironment,
): ProjectIconColor | null {
  for (const ref of projectRefs) {
    const color = resolveThreadProjectColor(ref, colors);
    if (color !== null) return color;
  }
  return null;
}

/**
 * The settings writes that give a project one color on every machine that has a copy of it.
 * `null` removes the color. Each environment gets its whole map, the others' entries kept.
 */
export function planProjectColorWrites(input: {
  readonly projectRefs: ReadonlyArray<ScopedProjectRef>;
  readonly color: ProjectIconColor | null;
  readonly colors: ProjectColorsByEnvironment;
}): Array<{ readonly environmentId: EnvironmentId; readonly patch: ServerSettingsPatch }> {
  const next = new Map<EnvironmentId, Record<ProjectId, ProjectIconColor>>();
  for (const ref of input.projectRefs) {
    const current = next.get(ref.environmentId) ?? { ...input.colors.get(ref.environmentId) };
    if (input.color === null) delete current[ref.projectId];
    else current[ref.projectId] = input.color;
    next.set(ref.environmentId, current);
  }
  return [...next].map(([environmentId, projectColors]) => ({
    environmentId,
    patch: { projectColors },
  }));
}
