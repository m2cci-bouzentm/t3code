import {
  isProviderAvailable,
  type ModelSelection,
  type OrchestrationV2ThreadTranscript,
  type OrchestrationV2TurnItem,
  type RunId,
  type ServerProvider,
} from "@t3tools/contracts";

/** The thread as it was when the run ended: the rows after that run are left out. */
export function threadTranscriptThroughRun(
  transcript: OrchestrationV2ThreadTranscript,
  runId: RunId,
): OrchestrationV2ThreadTranscript {
  const lastRow = transcript.items.findLastIndex((row) => row.item.runId === runId);
  return { ...transcript, items: transcript.items.slice(0, lastRow + 1) };
}

/** Every item of the thread; the machine the fork goes to keeps the ones it can use. */
export function importedHistoryFromTranscript(
  transcript: OrchestrationV2ThreadTranscript,
): OrchestrationV2TurnItem[] {
  return transcript.items.map(({ item }) => item);
}

/**
 * The fork keeps the source thread's model, like a fork on the same machine, when the fork's
 * machine runs that provider; otherwise it takes that machine's default.
 */
export function forkModelSelection(
  targetProviders: ReadonlyArray<ServerProvider>,
  source: ModelSelection,
  targetDefault: ModelSelection,
): ModelSelection {
  const runsSourceProvider = targetProviders.some(
    (provider) =>
      provider.instanceId === source.instanceId &&
      provider.enabled &&
      isProviderAvailable(provider),
  );
  return runsSourceProvider ? source : targetDefault;
}
