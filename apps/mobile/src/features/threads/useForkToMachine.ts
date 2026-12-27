import { useAtomValue } from "@effect/atom-react";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import { errorDisplayMessage } from "@t3tools/client-runtime/errors";
import {
  importedHistoryFromTranscript,
  threadTranscriptThroughRun,
} from "@t3tools/client-runtime/state/thread-imported-history";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type {
  EnvironmentProject,
  EnvironmentThreadShell,
} from "@t3tools/client-runtime/state/shell";
import { ThreadId, type EnvironmentId, type RunId } from "@t3tools/contracts/baseSchemas";
import type { ServerConfig } from "@t3tools/contracts/server";
import type { SidebarProjectGroupingMode } from "@t3tools/contracts/settings";
import { availableScratchWorkspaceRoot } from "@t3tools/client-runtime/operations/projects";
import { useGT, useMessages } from "gt-react-native";

import * as Dialog from "../../components/ui/Dialog";
import type { MessageResolver } from "../../i18n/messages";
import { uuidv4 } from "../../lib/uuid";
import { useProjects, useServerConfigs } from "../../state/entities";
import { projectEnvironment } from "../../state/projects";
import type { ConnectedEnvironmentSummary } from "../../state/remote-runtime-types";
import { useRemoteConnectionStatus } from "../../state/use-remote-environment-registry";
import { useEnvironments } from "../../state/environments";
import { orchestrationEnvironment } from "../../state/orchestration";
import { environmentThreadShells, threadEnvironment } from "../../state/threads";
import { useAtomCommand } from "../../state/use-atom-command";
import { useHomeListOptions } from "../home/home-list-options";
import { buildHomeProjectScopes } from "../home/homeThreadList";
import { useSelectWorkspaceDetail } from "../layout/workspace/useSelectWorkspaceDetail";
import { resolveMachineForkDefaults } from "./newThreadDefaults";
import { waitForThreadShell } from "./threadForkNavigation";

/** A machine other than the thread's. Without a copy of the project, a fork has no project. */
export interface ForkMachine {
  readonly environmentId: EnvironmentId;
  readonly project: EnvironmentProject | null;
  readonly label: string;
}

/** The copies of the thread's project on every machine, as the thread lists group projects. */
function projectCopies(input: {
  readonly thread: EnvironmentThreadShell;
  readonly projects: ReadonlyArray<EnvironmentProject>;
  readonly projectGroupingMode: SidebarProjectGroupingMode;
  readonly messages: MessageResolver;
}): ReadonlyArray<EnvironmentProject> {
  const { thread } = input;
  const scope = buildHomeProjectScopes(
    {
      projects: input.projects,
      environmentId: null,
      projectGroupingMode: input.projectGroupingMode,
    },
    input.messages,
  ).find((candidate) =>
    candidate.projectRefs.some(
      (ref) => ref.environmentId === thread.environmentId && ref.projectId === thread.projectId,
    ),
  );
  if (scope === undefined) return [];
  return scope.projects;
}

/**
 * Every other connected machine, like the web's fork menu: with its copy of the thread's project,
 * or with no project when it can make its "No project" folder.
 */
function forkMachines(input: {
  readonly thread: EnvironmentThreadShell;
  readonly copies: ReadonlyArray<EnvironmentProject>;
  readonly environments: ReadonlyArray<ConnectedEnvironmentSummary>;
  readonly serverConfigs: ReadonlyMap<EnvironmentId, ServerConfig>;
}): ForkMachine[] {
  return input.environments
    .filter((environment) => environment.environmentId !== input.thread.environmentId)
    .map((environment) => ({
      environmentId: environment.environmentId,
      label: environment.environmentLabel,
      project:
        input.copies.find((copy) => copy.environmentId === environment.environmentId) ?? null,
      scratchRoot: availableScratchWorkspaceRoot(
        environment.connectionState,
        input.serverConfigs.get(environment.environmentId),
      ),
    }))
    .filter((machine) => machine.project !== null || machine.scratchRoot !== null)
    .map(({ environmentId, label, project }) => ({ environmentId, label, project }));
}

/**
 * Forks a thread at the end of a run onto another machine: a new thread in the same project
 * there, which starts with the conversation up to that run.
 */
export function useForkToMachine(source: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
}) {
  const gt = useGT();
  const messages = useMessages();
  const projects = useProjects();
  const { environments } = useEnvironments();
  const { options } = useHomeListOptions(new Set(environments.map((entry) => entry.environmentId)));
  const thread = useAtomValue(
    environmentThreadShells.threadShellAtom(scopeThreadRef(source.environmentId, source.threadId)),
  );
  const loadTranscript = useAtomCommand(orchestrationEnvironment.threadTranscript, {
    reportFailure: false,
  });
  const createThread = useAtomCommand(threadEnvironment.create, { reportFailure: false });
  const openScratch = useAtomCommand(projectEnvironment.openScratch, { reportFailure: false });
  const { connectedEnvironments } = useRemoteConnectionStatus();
  const serverConfigs = useServerConfigs();
  const selectDetail = useSelectWorkspaceDetail();

  const copies =
    thread === null
      ? []
      : projectCopies({
          thread,
          projects,
          projectGroupingMode: options.projectGroupingMode,
          messages,
        });
  const machines =
    thread === null
      ? []
      : forkMachines({ thread, copies, environments: connectedEnvironments, serverConfigs });

  const openScratchProject = async (machine: ForkMachine): Promise<EnvironmentProject | null> => {
    const opened = await openScratch({ environmentId: machine.environmentId, input: {} });
    if (opened._tag === "Success") return opened.value;
    if (isAtomCommandInterrupted(opened)) return null;
    Dialog.alert(
      gt`Fork not created`,
      errorDisplayMessage(squashAtomCommandFailure(opened), messages) ??
        gt`The folder for threads without a project could not be created on ${{ machine: machine.label }}.`,
    );
    return null;
  };

  const fork = async (machine: ForkMachine, runId: RunId, title: string): Promise<void> => {
    if (thread === null) return;
    const transcript = await loadTranscript({
      environmentId: source.environmentId,
      input: { threadId: source.threadId },
    });
    if (transcript._tag === "Failure") {
      if (isAtomCommandInterrupted(transcript)) return;
      Dialog.alert(
        gt`Fork not created`,
        errorDisplayMessage(squashAtomCommandFailure(transcript), messages) ??
          gt`This thread could not be read for the fork.`,
      );
      return;
    }
    const project = machine.project ?? (await openScratchProject(machine));
    if (project === null) return;
    const defaults = resolveMachineForkDefaults(project, thread);
    if (defaults === null) {
      Dialog.alert(
        gt`Fork not created`,
        gt`No model is available for the fork on ${{ machine: machine.label }}.`,
      );
      return;
    }
    const targetThreadId = ThreadId.make(uuidv4());
    const created = await createThread({
      environmentId: project.environmentId,
      input: {
        threadId: targetThreadId,
        projectId: project.id,
        title,
        modelSelection: defaults.modelSelection,
        runtimeMode: defaults.runtimeMode,
        interactionMode: defaults.interactionMode,
        branch: null,
        worktreePath: null,
        importedHistory: importedHistoryFromTranscript(
          threadTranscriptThroughRun(transcript.value, runId),
        ),
      },
    });
    if (created._tag === "Failure") {
      if (isAtomCommandInterrupted(created)) return;
      Dialog.alert(
        gt`Fork not created`,
        errorDisplayMessage(squashAtomCommandFailure(created), messages) ??
          gt`The fork on ${{ machine: machine.label }} failed.`,
      );
      return;
    }
    const targetRef = scopeThreadRef(project.environmentId, targetThreadId);
    const targetThreadReady = await waitForThreadShell(targetRef);
    if (!targetThreadReady) {
      Dialog.alert(
        gt`Fork created`,
        gt`Its thread data did not reach this client. Reconnect and try opening it from the thread list.`,
      );
      return;
    }
    selectDetail({
      name: "Thread",
      params: { environmentId: targetRef.environmentId, threadId: targetThreadId },
    });
  };

  return { machines, fork };
}
