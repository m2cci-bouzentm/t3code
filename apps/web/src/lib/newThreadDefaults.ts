import type {
  EnvironmentProject,
  EnvironmentThreadShell,
} from "@t3tools/client-runtime/state/shell";
import { forkModelSelection } from "@t3tools/client-runtime/state/thread-imported-history";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import type { RuntimeMode } from "@t3tools/contracts/providerPolicy";
import { resolveProjectSettings } from "@t3tools/shared/projectSettings";

import { appAtomRegistry } from "~/rpc/atomRegistry";
import { resolveProjectDefaultProviderModelSelection } from "../providerInstances";
import { environmentPresentations } from "../state/presentation";
import { serverEnvironment } from "../state/server";

interface NewThreadDefaults {
  readonly modelSelection: ModelSelection;
  readonly runtimeMode: RuntimeMode;
}

/** The model and mode a new thread in this project starts with, read when the thread is made. */
export function resolveNewThreadDefaults(
  project: Pick<EnvironmentProject, "environmentId" | "id"> &
    Parameters<typeof resolveProjectSettings>[2],
): NewThreadDefaults | null {
  const settings = appAtomRegistry.get(serverEnvironment.settingsValueAtom(project.environmentId));
  if (settings === null) return null;
  const projectSettings = resolveProjectSettings(settings, project.id, project).settings;
  const runtimeMode = projectSettings.defaultRuntimeMode;
  if (projectSettings.defaultModelSelection) {
    return { modelSelection: projectSettings.defaultModelSelection, runtimeMode };
  }
  const providersByEnvironment = appAtomRegistry.get(
    environmentPresentations.providersByEnvironmentAtom,
  );
  const providers = providersByEnvironment.get(project.environmentId);
  if (providers === undefined) return null;
  const modelSelection = resolveProjectDefaultProviderModelSelection(
    providers,
    settings,
    project.id,
  );
  if (modelSelection === null) return null;
  return { modelSelection, runtimeMode };
}

/**
 * The model and modes a fork on another machine starts with: the source thread's, like a fork on
 * the same machine, with that machine's default model when it does not run the source's provider.
 */
export function resolveMachineForkDefaults(
  project: Parameters<typeof resolveNewThreadDefaults>[0],
  source: Pick<EnvironmentThreadShell, "modelSelection" | "runtimeMode" | "interactionMode">,
) {
  const defaults = resolveNewThreadDefaults(project);
  if (defaults === null) return null;
  const providers = appAtomRegistry
    .get(environmentPresentations.providersByEnvironmentAtom)
    .get(project.environmentId);
  return {
    modelSelection: forkModelSelection(
      providers ?? [],
      source.modelSelection,
      defaults.modelSelection,
    ),
    runtimeMode: source.runtimeMode,
    interactionMode: source.interactionMode,
  };
}
