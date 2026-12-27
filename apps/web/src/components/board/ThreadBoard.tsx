import { scopeThreadRef, scopedThreadKey } from "@t3tools/client-runtime/environment";
import { canSnooze } from "@t3tools/client-runtime/state/thread-settled";
import type { ThreadTicketStage } from "@t3tools/contracts/orchestrationV2";
import { AlarmClockIcon, ChevronRightIcon, ClockIcon, EllipsisIcon, PlusIcon } from "lucide-react";
import { Fragment, useState, type DragEvent, type FormEvent } from "react";

import { cn } from "../../lib/utils";
import type { SidebarProjectSnapshot } from "../../sidebarProjectGrouping";
import { formatRelativeTimeLabel } from "@t3tools/client-runtime/relative-time";
import { ProjectFavicon } from "../ProjectFavicon";
import {
  hasUnseenCompletion,
  resolveThreadListRowStatus,
  resolveThreadListStatus,
} from "@t3tools/client-runtime/state/thread-status";
import { resolveThreadLastVisitedAt } from "../Sidebar.logic";
import { resolveThreadStatusPresentation, TopStatusIcon } from "../sidebar/SidebarThreadRow";
import {
  projectColorsByEnvironment,
  resolveThreadColor,
  threadColorsByEnvironment,
} from "@t3tools/client-runtime/state/project-colors";
import { T, useGT, useMessages, Var } from "gt-react";
import { projectColorBarClassName, threadColorCardClassName } from "../../projectIconColors";
import { useServerConfigs } from "../../state/entities";
import { useUiStateStore } from "../../uiStateStore";
import { snoozeWakeLabel, type SnoozePreset } from "../Sidebar.snooze";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  Menu,
  MenuItem,
  MenuItemDetail,
  MenuPopup,
  MenuSeparator,
  MenuSub,
  MenuSubPopup,
  MenuSubTrigger,
  MenuTrigger,
} from "../ui/menu";
import { Toggle } from "../ui/toggle";
import {
  groupThreadsByBoardColumn,
  isThreadBoardDropColumn,
  isThreadBoardOrderedColumn,
  planThreadBoardMove,
  planThreadBoardOrder,
  resolveThreadBoardColumn,
  THREAD_BOARD_COLUMN_LABELS,
  THREAD_BOARD_COLUMNS,
  type ThreadBoardColumn,
  type ThreadBoardOrderAssignment,
  type ThreadBoardThread,
} from "@t3tools/client-runtime/state/thread-board";

/** A project as the sidebar groups it: its copies on every machine are one project. */
export type BoardProject = SidebarProjectSnapshot;

export interface BoardFilters {
  /** The project the board is limited to; empty shows every project. */
  readonly projectKey: string;
  /** With every project shown, the projects the quick filter narrows the board to. */
  readonly quickProjectKeys: readonly string[];
  readonly archivedOpen: boolean;
}

/** Where a dragged card lands: before the card at `index` of the column. */
interface BoardDropTarget {
  readonly column: ThreadBoardColumn;
  readonly index: number;
}

type BoardMoveHandler = (
  thread: ThreadBoardThread,
  to: ThreadBoardColumn,
  order: readonly ThreadBoardOrderAssignment[],
) => void;

/** `preset` is one of the shown `presets`; null asks for a custom time. */
type BoardSnoozeHandler = (
  thread: ThreadBoardThread,
  presets: readonly SnoozePreset[],
  preset: SnoozePreset | null,
) => void;

interface QuickProject {
  readonly project: BoardProject;
  readonly threadCount: number;
}

const ALL_PROJECTS = "";

/** Cards a column renders before "Show more", and how many each press adds. */
const BOARD_PAGE_SIZE = 25;

const INITIAL_CARD_LIMITS = Object.fromEntries(
  THREAD_BOARD_COLUMNS.map((column) => [column, BOARD_PAGE_SIZE]),
) as Record<ThreadBoardColumn, number>;

export const DEFAULT_BOARD_FILTERS: BoardFilters = {
  projectKey: ALL_PROJECTS,
  quickProjectKeys: [],
  archivedOpen: false,
};

/** Each copy of a project, by `environmentId:projectId`, to the project it belongs to. */
function indexBoardProjects(projects: readonly BoardProject[]): ReadonlyMap<string, BoardProject> {
  const projectByMemberKey = new Map<string, BoardProject>();
  for (const project of projects) {
    for (const member of project.memberProjects) {
      projectByMemberKey.set(`${member.environmentId}:${member.id}`, project);
    }
  }
  return projectByMemberKey;
}

function resolveThreadBoardProject(
  thread: Pick<ThreadBoardThread, "environmentId" | "projectId">,
  projectByMemberKey: ReadonlyMap<string, BoardProject>,
): BoardProject | undefined {
  return projectByMemberKey.get(`${thread.environmentId}:${thread.projectId}`);
}

/** The projects of the given threads, the one with the most threads first. */
function listQuickProjects(
  threads: readonly ThreadBoardThread[],
  projectByMemberKey: ReadonlyMap<string, BoardProject>,
): QuickProject[] {
  const quickProjectByKey = new Map<string, QuickProject>();
  for (const thread of threads) {
    const project = resolveThreadBoardProject(thread, projectByMemberKey);
    if (project === undefined) continue;
    const counted = quickProjectByKey.get(project.projectKey);
    const threadCount = counted ? counted.threadCount + 1 : 1;
    quickProjectByKey.set(project.projectKey, { project, threadCount });
  }
  return [...quickProjectByKey.values()].sort(
    (left, right) => right.threadCount - left.threadCount,
  );
}

function isThreadOfProjects(
  thread: ThreadBoardThread,
  projectByMemberKey: ReadonlyMap<string, BoardProject>,
  projectKeys: ReadonlySet<string>,
): boolean {
  const project = resolveThreadBoardProject(thread, projectByMemberKey);
  if (project === undefined) return false;
  return projectKeys.has(project.projectKey);
}

/** The one project the filters show, when a ticket can be made in it. */
function resolveFilteredTicketProject(input: {
  scopedProject: BoardProject | undefined;
  quickProjects: readonly QuickProject[];
  quickProjectKeys: ReadonlySet<string>;
}): BoardProject | undefined {
  if (input.scopedProject) {
    return input.scopedProject.isScratch ? undefined : input.scopedProject;
  }
  if (input.quickProjectKeys.size !== 1) return undefined;
  const sole = input.quickProjects.find(({ project }) =>
    input.quickProjectKeys.has(project.projectKey),
  );
  if (sole === undefined || sole.project.isScratch) return undefined;
  return sole.project;
}

function resolveTicketProject(input: {
  filteredProject: BoardProject | undefined;
  projects: readonly BoardProject[];
  pickedProjectKey: string | null;
}): BoardProject | undefined {
  if (input.filteredProject) return input.filteredProject;
  const picked = input.projects.find((project) => project.projectKey === input.pickedProjectKey);
  if (picked) return picked;
  return input.projects[0];
}

function ticketStageOfColumn(column: ThreadBoardColumn): ThreadTicketStage | null {
  if (column === "backlog" || column === "ready") return column;
  return null;
}

function BoardDropLine() {
  return (
    <div
      className="-my-[5px] h-0.5 shrink-0 rounded-full bg-primary"
      data-testid="thread-board-drop-line"
    />
  );
}

/** The snooze times of a thread, read when its menu opens. */
function BoardSnoozeMenu(props: {
  thread: ThreadBoardThread;
  listSnoozePresets: (thread: ThreadBoardThread) => readonly SnoozePreset[];
  onSnooze: BoardSnoozeHandler;
}) {
  const { thread } = props;
  const presets = props.listSnoozePresets(thread);

  return (
    <MenuSub>
      <MenuSubTrigger>
        <ClockIcon />
        <T>Snooze</T>
      </MenuSubTrigger>
      <MenuSubPopup>
        {presets.map((preset) => (
          <MenuItem key={preset.id} onClick={() => props.onSnooze(thread, presets, preset)}>
            {preset.label}
            <MenuItemDetail>{preset.whenLabel}</MenuItemDetail>
          </MenuItem>
        ))}
        {presets.length > 0 ? <MenuSeparator /> : null}
        <MenuItem onClick={() => props.onSnooze(thread, presets, null)}>
          <T>Custom…</T>
        </MenuItem>
      </MenuSubPopup>
    </MenuSub>
  );
}

function ThreadBoardCard(props: {
  thread: ThreadBoardThread;
  column: ThreadBoardColumn;
  project: BoardProject | undefined;
  showProject: boolean;
  now: string;
  onOpen: (thread: ThreadBoardThread) => void;
  listSnoozePresets: (thread: ThreadBoardThread) => readonly SnoozePreset[];
  formatWakeTime: (snoozedUntil: string) => string;
  onMove: BoardMoveHandler;
  onSnooze: BoardSnoozeHandler;
  onDelete: (thread: ThreadBoardThread) => void;
  onDragStart: (thread: ThreadBoardThread) => void;
  onDragOver: (event: DragEvent<HTMLDivElement>) => void;
  onDragEnd: () => void;
}) {
  const { thread, column, project } = props;
  const gt = useGT();
  const messages = useMessages();
  const serverConfigs = useServerConfigs();
  const localLastVisitedAt = useUiStateStore(
    (state) =>
      state.threadLastVisitedAtById[
        scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id))
      ],
  );
  const lastVisitedAt = resolveThreadLastVisitedAt(thread.lastVisitedAt, localLastVisitedAt);
  const topStatus = resolveThreadStatusPresentation(gt, {
    status: resolveThreadListRowStatus({ ...thread, lastVisitedAt }),
    goal: thread.goal?.status === "active",
    woke: false,
    unread: hasUnseenCompletion({ ...thread, lastVisitedAt }),
  });
  const threadColor = resolveThreadColor(thread, {
    projectColors: projectColorsByEnvironment(serverConfigs),
    threadColors: threadColorsByEnvironment(serverConfigs),
  });
  const moveTargets = THREAD_BOARD_COLUMNS.filter(
    (target) =>
      planThreadBoardMove(thread, target, {
        now: props.now,
        status: resolveThreadListStatus,
      }).length > 0,
  );

  const canSnoozeThread = column !== "archived" && canSnooze(thread, { now: props.now });

  const handleDragStart = (event: DragEvent<HTMLDivElement>) => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", thread.title);
    props.onDragStart(thread);
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragOver={props.onDragOver}
      onDragEnd={props.onDragEnd}
      className={cn(
        "relative flex shrink-0 cursor-grab flex-col gap-1.5 overflow-hidden rounded-md border bg-card p-2.5 text-sm shadow-xs active:cursor-grabbing",
        threadColor !== null &&
          threadColor.style === "bar" &&
          cn(
            "ps-3.5 before:pointer-events-none before:absolute before:inset-y-1.5 before:left-1 before:w-[3px] before:rounded-full before:content-['']",
            projectColorBarClassName(threadColor.color),
          ),
        threadColor !== null &&
          threadColor.style === "card" &&
          threadColorCardClassName(threadColor.color, false),
      )}
      data-testid="thread-board-card"
    >
      <div className="flex items-start gap-1.5">
        <button
          type="button"
          disabled={column === "archived"}
          onClick={() => props.onOpen(thread)}
          className="min-w-0 flex-1 text-start leading-snug font-medium enabled:hover:underline"
        >
          <span className="line-clamp-3 break-words">{thread.title}</span>
        </button>
        <Menu>
          <MenuTrigger
            render={
              <Button
                size="icon-xs"
                variant="ghost"
                aria-label={gt`Actions for ${{ title: thread.title }}`}
              />
            }
            className="shrink-0"
          >
            <EllipsisIcon />
          </MenuTrigger>
          <MenuPopup align="end">
            {moveTargets.map((target) => (
              <MenuItem key={target} onClick={() => props.onMove(thread, target, [])}>
                <T>
                  Move to <Var>{THREAD_BOARD_COLUMN_LABELS[target]}</Var>
                </T>
              </MenuItem>
            ))}
            {canSnoozeThread ? (
              <BoardSnoozeMenu
                thread={thread}
                listSnoozePresets={props.listSnoozePresets}
                onSnooze={props.onSnooze}
              />
            ) : null}
            <MenuSeparator />
            <MenuItem variant="destructive" onClick={() => props.onDelete(thread)}>
              Delete
            </MenuItem>
          </MenuPopup>
        </Menu>
      </div>
      <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
        {props.showProject && project ? (
          <span className="flex min-w-0 items-center gap-1">
            <ProjectFavicon project={project} className="size-3.5 shrink-0" />
            <span className="truncate">{project.displayName}</span>
          </span>
        ) : null}
        {topStatus ? (
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1 font-medium",
              topStatus.className,
            )}
          >
            <TopStatusIcon icon={topStatus.icon} className="size-3" />
            {topStatus.label}
          </span>
        ) : null}
        {column === "snoozed" && thread.snoozedUntil !== null ? (
          <span className="ms-auto flex shrink-0 items-center gap-1 text-info-foreground">
            <AlarmClockIcon className="size-3" />
            <T>
              <Var>{snoozeWakeLabel(thread.snoozedUntil, { now: props.now })}</Var>, until{" "}
              <Var>{props.formatWakeTime(thread.snoozedUntil)}</Var>
            </T>
          </span>
        ) : (
          <span className="ms-auto shrink-0">
            {formatRelativeTimeLabel(thread.updatedAt, messages)}
          </span>
        )}
      </div>
    </div>
  );
}

function NewTicketForm(props: {
  stage: ThreadTicketStage;
  /** Projects a ticket can be made in. */
  projects: readonly BoardProject[];
  /** The one project the filters show; the form then asks for no project. */
  filteredProject: BoardProject | undefined;
  onCreate: (project: BoardProject, title: string, stage: ThreadTicketStage) => Promise<void>;
}) {
  const gt = useGT();
  const [title, setTitle] = useState("");
  const [pickedProjectKey, setPickedProjectKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const stageLabel = THREAD_BOARD_COLUMN_LABELS[props.stage];
  const pickedProject = resolveTicketProject({
    filteredProject: props.filteredProject,
    projects: props.projects,
    pickedProjectKey,
  });
  const trimmedTitle = title.trim();
  const cannotSubmit = trimmedTitle.length === 0 || pickedProject === undefined || submitting;
  const asksForProject =
    props.filteredProject === undefined && pickedProject !== undefined && title.length > 0;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (cannotSubmit) return;
    setSubmitting(true);
    await props.onCreate(pickedProject, trimmedTitle, props.stage);
    setSubmitting(false);
    setTitle("");
  };

  return (
    <form onSubmit={handleSubmit} className="flex shrink-0 flex-col gap-1.5">
      <div className="flex items-center gap-1.5">
        <Input
          size="sm"
          value={title}
          disabled={props.projects.length === 0}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={gt`New ticket`}
          aria-label={gt`New ${{ stage: stageLabel }} ticket`}
        />
        <Button
          type="submit"
          size="icon-sm"
          variant="outline"
          aria-label={gt`Add ${{ stage: stageLabel }} ticket`}
          disabled={cannotSubmit}
        >
          <PlusIcon />
        </Button>
      </div>
      {asksForProject ? (
        <select
          value={pickedProject.projectKey}
          onChange={(event) => setPickedProjectKey(event.target.value)}
          aria-label={gt`Project for the new ticket`}
          className="h-7 rounded-md border bg-background px-1.5 text-xs"
        >
          {props.projects.map((project) => (
            <option key={project.projectKey} value={project.projectKey}>
              {project.displayName}
            </option>
          ))}
        </select>
      ) : null}
    </form>
  );
}

export function ThreadBoard(props: {
  /** Every thread the lists show, archived ones too. */
  threads: readonly ThreadBoardThread[];
  /** Projects the global filter offers. */
  projects: readonly BoardProject[];
  /** Every project, to name the cards of archived projects too. */
  allProjects: readonly BoardProject[];
  filters: BoardFilters;
  now: string;
  onFiltersChange: (filters: BoardFilters) => void;
  onOpen: (thread: ThreadBoardThread) => void;
  /** `order` holds the order keys that put the thread at the place of the drop. */
  onMove: BoardMoveHandler;
  /** The snooze times the menu of a thread offers. */
  listSnoozePresets: (thread: ThreadBoardThread) => readonly SnoozePreset[];
  /** The wake time of a snoozed thread, as the card shows it. */
  formatWakeTime: (snoozedUntil: string) => string;
  onSnooze: BoardSnoozeHandler;
  onDelete: (thread: ThreadBoardThread) => void;
  onCreate: (project: BoardProject, title: string, stage: ThreadTicketStage) => Promise<void>;
}) {
  const [draggedThread, setDraggedThread] = useState<ThreadBoardThread | null>(null);
  const [dropTarget, setDropTarget] = useState<BoardDropTarget | null>(null);
  const [cardLimits, setCardLimits] = useState(INITIAL_CARD_LIMITS);
  const gt = useGT();

  const { now, filters } = props;

  const showMoreCards = (column: ThreadBoardColumn) =>
    setCardLimits((current) => ({ ...current, [column]: current[column] + BOARD_PAGE_SIZE }));
  const boardOptions = { now, status: resolveThreadListStatus };
  const projectByMemberKey = indexBoardProjects(props.allProjects);
  const scopedProject = props.projects.find((project) => project.projectKey === filters.projectKey);
  const scopedThreads = scopedProject
    ? props.threads.filter((thread) =>
        isThreadOfProjects(thread, projectByMemberKey, new Set([scopedProject.projectKey])),
      )
    : props.threads;
  // A collapsed Archived column shows no card, so its threads are not counted.
  const countedThreads = filters.archivedOpen
    ? scopedThreads
    : scopedThreads.filter((thread) => thread.archivedAt === null);
  const quickProjects = scopedProject ? [] : listQuickProjects(countedThreads, projectByMemberKey);
  const quickProjectKeys = new Set(
    quickProjects
      .map(({ project }) => project.projectKey)
      .filter((key) => filters.quickProjectKeys.includes(key)),
  );
  const shownThreads =
    quickProjectKeys.size === 0
      ? scopedThreads
      : scopedThreads.filter((thread) =>
          isThreadOfProjects(thread, projectByMemberKey, quickProjectKeys),
        );
  const columns = groupThreadsByBoardColumn(shownThreads, boardOptions);
  const unfilteredColumns = groupThreadsByBoardColumn(props.threads, boardOptions);
  const ticketProjects = props.projects.filter((project) => !project.isScratch);
  const filteredTicketProject = resolveFilteredTicketProject({
    scopedProject,
    quickProjects,
    quickProjectKeys,
  });
  const isFiltered = scopedProject !== undefined || quickProjectKeys.size > 0;

  const handleQuickProjectToggle = (key: string, pressed: boolean) => {
    const next = new Set(quickProjectKeys);
    if (pressed) next.add(key);
    else next.delete(key);
    props.onFiltersChange({ ...filters, quickProjectKeys: [...next] });
  };

  const handleDragOver = (event: DragEvent<HTMLElement>, target: BoardDropTarget) => {
    if (draggedThread === null) return;
    const isSameColumn = resolveThreadBoardColumn(draggedThread, boardOptions) === target.column;
    const isOrderDrop = isSameColumn && isThreadBoardOrderedColumn(target.column);
    const isMoveDrop = planThreadBoardMove(draggedThread, target.column, boardOptions).length > 0;
    if (!isOrderDrop && !isMoveDrop) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    const isSameTarget = dropTarget?.column === target.column && dropTarget.index === target.index;
    if (!isSameTarget) setDropTarget(target);
  };

  const handleCardDragOver = (
    event: DragEvent<HTMLDivElement>,
    column: ThreadBoardColumn,
    cardIndex: number,
  ) => {
    const card = event.currentTarget.getBoundingClientRect();
    const isLowerHalf = event.clientY > card.top + card.height / 2;
    handleDragOver(event, { column, index: isLowerHalf ? cardIndex + 1 : cardIndex });
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    const thread = draggedThread;
    const target = dropTarget;
    setDraggedThread(null);
    setDropTarget(null);
    if (thread === null || target === null) return;
    const order = isThreadBoardOrderedColumn(target.column)
      ? planThreadBoardOrder({
          shownThreads: columns[target.column],
          columnThreads: unfilteredColumns[target.column],
          movedThread: thread,
          index: target.index,
        })
      : [];
    props.onMove(thread, target.column, order);
  };

  const handleDragEnd = () => {
    setDraggedThread(null);
    setDropTarget(null);
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-3 px-4 pt-3">
        <select
          value={scopedProject ? scopedProject.projectKey : ALL_PROJECTS}
          onChange={(event) =>
            props.onFiltersChange({
              ...filters,
              projectKey: event.target.value,
              quickProjectKeys: [],
            })
          }
          aria-label={gt({ context: "board filter, the project the board shows" })`Project`}
          className="h-7 max-w-64 shrink-0 rounded-md border bg-background px-1.5 text-sm"
        >
          <option value={ALL_PROJECTS}>{gt`All projects`}</option>
          {props.projects.map((project) => (
            <option key={project.projectKey} value={project.projectKey}>
              {project.displayName}
            </option>
          ))}
        </select>
        {quickProjects.length > 1 ? (
          <div
            role="group"
            aria-label={gt`Quick project filter`}
            className="flex min-w-0 items-center gap-1 overflow-x-auto"
          >
            {quickProjects.map(({ project, threadCount }) => (
              <Toggle
                key={project.projectKey}
                size="xs"
                variant="outline"
                aria-label={`${project.displayName}, ${threadCount} ${threadCount === 1 ? "thread" : "threads"}`}
                pressed={quickProjectKeys.has(project.projectKey)}
                onPressedChange={(pressed) => handleQuickProjectToggle(project.projectKey, pressed)}
              >
                <ProjectFavicon project={project} className="size-3.5 shrink-0" />
                <span>{project.displayName}</span>
                <span className="text-muted-foreground">{threadCount}</span>
              </Toggle>
            ))}
          </div>
        ) : null}
        {isFiltered ? (
          <Button
            size="xs"
            variant="ghost"
            className="shrink-0"
            onClick={() =>
              props.onFiltersChange({ ...filters, projectKey: ALL_PROJECTS, quickProjectKeys: [] })
            }
          >
            <T>Clear filters</T>
          </Button>
        ) : null}
      </div>
      <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto p-4">
        {THREAD_BOARD_COLUMNS.map((column) => {
          const threads = columns[column];
          const shownThreads = threads.slice(0, cardLimits[column]);
          const hiddenCount = threads.length - shownThreads.length;
          const collapsed = column === "archived" && !filters.archivedOpen;
          const ticketStage = ticketStageOfColumn(column);
          const dropLineIndex =
            dropTarget?.column === column && isThreadBoardOrderedColumn(column)
              ? dropTarget.index
              : null;
          return (
            <section
              key={column}
              aria-label={THREAD_BOARD_COLUMN_LABELS[column]}
              onDragOver={(event) => handleDragOver(event, { column, index: threads.length })}
              onDrop={handleDrop}
              className={cn(
                "flex min-h-0 shrink-0 flex-col gap-2 rounded-lg border bg-muted/40 p-2",
                collapsed ? "w-40" : "w-72",
                dropTarget?.column === column && "border-primary bg-primary/5",
                draggedThread !== null && !isThreadBoardDropColumn(column) && "opacity-60",
              )}
              data-testid={`thread-board-column-${column}`}
            >
              <header className="flex shrink-0 items-center gap-1.5 px-1 text-sm font-medium">
                {column === "archived" ? (
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label={filters.archivedOpen ? gt`Collapse Archived` : gt`Expand Archived`}
                    onClick={() =>
                      props.onFiltersChange({ ...filters, archivedOpen: !filters.archivedOpen })
                    }
                  >
                    <ChevronRightIcon className={cn(filters.archivedOpen && "rotate-90")} />
                  </Button>
                ) : null}
                <span>{THREAD_BOARD_COLUMN_LABELS[column]}</span>
                <span className="text-xs font-normal text-muted-foreground">{threads.length}</span>
              </header>
              {ticketStage ? (
                <NewTicketForm
                  stage={ticketStage}
                  projects={ticketProjects}
                  filteredProject={filteredTicketProject}
                  onCreate={props.onCreate}
                />
              ) : null}
              {collapsed ? null : (
                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
                  {threads.length === 0 ? (
                    <p className="px-1 py-2 text-xs text-muted-foreground">
                      <T>No threads</T>
                    </p>
                  ) : null}
                  {shownThreads.map((thread, cardIndex) => (
                    <Fragment
                      key={scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id))}
                    >
                      {dropLineIndex === cardIndex ? <BoardDropLine /> : null}
                      <ThreadBoardCard
                        thread={thread}
                        column={column}
                        project={resolveThreadBoardProject(thread, projectByMemberKey)}
                        showProject={scopedProject === undefined}
                        now={now}
                        onOpen={props.onOpen}
                        listSnoozePresets={props.listSnoozePresets}
                        formatWakeTime={props.formatWakeTime}
                        onMove={props.onMove}
                        onSnooze={props.onSnooze}
                        onDelete={props.onDelete}
                        onDragStart={setDraggedThread}
                        onDragOver={(event) => handleCardDragOver(event, column, cardIndex)}
                        onDragEnd={handleDragEnd}
                      />
                    </Fragment>
                  ))}
                  {threads.length > 0 && dropLineIndex === threads.length ? (
                    <BoardDropLine />
                  ) : null}
                  {hiddenCount > 0 ? (
                    <Button
                      size="xs"
                      variant="ghost"
                      className="shrink-0"
                      onClick={() => showMoreCards(column)}
                    >
                      {gt`Show more (${{ count: hiddenCount }} hidden)`}
                    </Button>
                  ) : null}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
