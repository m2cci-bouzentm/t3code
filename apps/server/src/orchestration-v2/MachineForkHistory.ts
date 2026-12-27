import { MessageId, TurnItemId, type ThreadId } from "@t3tools/contracts/baseSchemas";
import type {
  OrchestrationV2ConversationMessage,
  OrchestrationV2DomainEvent,
  OrchestrationV2TurnItem,
  OrchestrationV2TurnItemStatus,
} from "@t3tools/contracts/orchestrationV2";

type ImportedHistoryEvent = Omit<
  Extract<OrchestrationV2DomainEvent, { readonly type: "message.updated" | "turn-item.updated" }>,
  "id"
>;

/**
 * The items that read the same on any machine. The others point at the source machine: its
 * pending requests, subagent threads, checkpoints, and the forks and handoffs of its threads.
 */
const PORTABLE_ITEM_TYPES = [
  "user_message",
  "assistant_message",
  "reasoning",
  "proposed_plan",
  "todo_list",
  "file_change",
  "command_execution",
  "file_search",
  "web_search",
  "dynamic_tool",
  "run_interrupt_result",
  "system_notice",
  "error",
] as const;

type PortableItem = Extract<
  OrchestrationV2TurnItem,
  { readonly type: (typeof PORTABLE_ITEM_TYPES)[number] }
>;

function isPortable(item: OrchestrationV2TurnItem): item is PortableItem {
  return (PORTABLE_ITEM_TYPES as ReadonlyArray<string>).includes(item.type);
}

/** Copied ids end in the item's place, zero-padded so they sort in conversation order. */
const IMPORTED_ID_DIGITS = 6;

function importedSuffix(index: number): string {
  return String(index).padStart(IMPORTED_ID_DIGITS, "0");
}

function importedItemId(threadId: ThreadId, index: number): TurnItemId {
  return TurnItemId.make(`imported-history:turn-item:${threadId}:${importedSuffix(index)}`);
}

/** A copied item that was still running would never finish on the new machine. */
const FINISHED_STATUSES: ReadonlySet<OrchestrationV2TurnItemStatus> = new Set([
  "completed",
  "failed",
  "cancelled",
  "interrupted",
]);

/**
 * The events that give a new thread the conversation of a thread on another machine: its messages,
 * reasoning, commands, file changes, plans and tool calls. The rows belong to no run, so the first
 * turn hands them to the provider as its context. Attachments stay on the source machine.
 */
export function importedHistoryEvents(
  threadId: ThreadId,
  history: ReadonlyArray<OrchestrationV2TurnItem>,
): ReadonlyArray<ImportedHistoryEvent> {
  const portable = history.filter(isPortable).filter((item) => FINISHED_STATUSES.has(item.status));
  const copiedIds = new Map(
    portable.map((item, index) => [item.id, importedItemId(threadId, index)]),
  );
  return portable.flatMap((source, index): ReadonlyArray<ImportedHistoryEvent> => {
    const { deferredWork: _deferredWork, ...item } = source;
    const common = {
      id: importedItemId(threadId, index),
      threadId,
      runId: null,
      nodeId: null,
      providerThreadId: null,
      providerTurnId: null,
      nativeItemRef: null,
      parentItemId:
        source.parentItemId === null ? null : (copiedIds.get(source.parentItemId) ?? null),
      ordinal: index + 1,
    };
    const turnItemEvent = (payload: OrchestrationV2TurnItem): ImportedHistoryEvent => ({
      type: "turn-item.updated",
      threadId,
      occurredAt: payload.updatedAt,
      payload,
    });
    if (item.type !== "user_message" && item.type !== "assistant_message") {
      return [turnItemEvent({ ...item, ...common })];
    }
    const messageId = MessageId.make(`${threadId}:${importedSuffix(index)}`);
    const message: OrchestrationV2ConversationMessage = {
      createdBy: item.type === "user_message" ? item.createdBy : "agent",
      creationSource: "server",
      id: messageId,
      threadId,
      runId: null,
      nodeId: null,
      role: item.type === "user_message" ? "user" : "assistant",
      text: item.text,
      attachments: [],
      streaming: false,
      createdAt: item.startedAt ?? item.updatedAt,
      updatedAt: item.updatedAt,
    };
    const turnItem: OrchestrationV2TurnItem =
      item.type === "user_message"
        ? {
            ...common,
            type: "user_message",
            createdBy: item.createdBy,
            creationSource: "server",
            messageId,
            inputIntent: item.inputIntent,
            text: item.text,
            attachments: [],
            status: item.status,
            title: item.title,
            startedAt: item.startedAt,
            completedAt: item.completedAt,
            updatedAt: item.updatedAt,
          }
        : {
            ...common,
            type: "assistant_message",
            ...(item.phase === undefined ? {} : { phase: item.phase }),
            messageId,
            text: item.text,
            streaming: false,
            status: item.status,
            title: item.title,
            startedAt: item.startedAt,
            completedAt: item.completedAt,
            updatedAt: item.updatedAt,
          };
    return [
      { type: "message.updated", threadId, occurredAt: item.updatedAt, payload: message },
      turnItemEvent(turnItem),
    ];
  });
}
