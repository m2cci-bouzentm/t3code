import { threadHasUnseenCompletion } from "@t3tools/client-runtime/state/thread-list";
import {
  resolveThreadListRowStatus,
  type ThreadListStatus,
} from "@t3tools/client-runtime/state/thread-status";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/shell";
import { effectiveSnoozed } from "@t3tools/client-runtime/state/thread-settled";
import { msg, useMessages, type Msg } from "gt-react-native";
import { Pressable, View } from "react-native";

import { RelativeTime } from "../../components/RelativeTime";
import { SymbolView } from "../../components/ui/AppSymbol";
import { AppText as Text } from "../../components/ui/AppText";
import { cn } from "../../lib/cn";
import { ThreadColorMark } from "./ThreadColorMark";
import { DONE_STATUS_LABEL, STATUS_LABEL_BY_STATUS, type StatusLabel } from "./thread-list-items";

const STATUS_LABELS: Record<ThreadListStatus, string | Msg | null> = {
  connecting: msg({ context: "connection status" })`Connecting`,
  reconnecting: msg({ context: "connection status" })`Reconnecting`,
  offline: msg({ context: "connection status" })`Offline`,
  approval: msg("Needs approval"),
  input: msg("Needs input"),
  action: msg({
    context: "thread status, the agent waits until the user does something outside the thread",
  })`Needs you`,
  request: msg("Guest request"),
  preparing: msg({ context: "thread status, its workspace is being set up" })`Setting up`,
  working: msg("Working"),
  waiting: msg("Waiting"),
  failed: msg("Failed"),
  limited: msg("Usage limit"),
  ready: null,
};

/** The status a card shows, as the thread list row does: Done once a turn finished unseen. */
function cardStatus(
  thread: EnvironmentThreadShell,
): (StatusLabel & { readonly label: string | Msg }) | null {
  const status = resolveThreadListRowStatus(thread);
  if (status === "ready" && threadHasUnseenCompletion(thread)) {
    return { ...DONE_STATUS_LABEL, label: DONE_STATUS_LABEL.label! };
  }
  const label = STATUS_LABELS[status];
  if (label === null) return null;
  return { ...STATUS_LABEL_BY_STATUS[status]!, label };
}

function wakeLabel(snoozedUntil: string): string {
  return new Date(snoozedUntil).toLocaleString([], {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * A thread as a card, in its project's color: a line above the title (its project or machine),
 * the title, and when it last changed or wakes.
 */
export function ThreadCard(props: {
  readonly thread: EnvironmentThreadShell;
  readonly subtitle: string | undefined;
  readonly now: string;
  readonly onOpen: (thread: EnvironmentThreadShell) => void;
}) {
  const m = useMessages();
  const { thread } = props;
  const status = cardStatus(thread);
  const isSnoozed = effectiveSnoozed(thread, { now: props.now });
  return (
    <Pressable
      accessibilityRole="button"
      className="mx-4 mb-2 gap-1 overflow-hidden rounded-xl border border-border-subtle bg-card px-4 py-3 active:bg-subtle"
      onPress={() => props.onOpen(thread)}
    >
      <ThreadColorMark thread={thread} barClassName="bottom-0 left-0 top-0 w-1" />
      <View className="flex-row items-center gap-2">
        <Text className="min-w-0 flex-1 text-xs text-foreground-muted" numberOfLines={1}>
          {props.subtitle}
        </Text>
        {status === null ? null : (
          <View className="flex-row items-center gap-1">
            <SymbolView
              name={status.icon}
              size={12}
              tintColorClassName={status.iconTintClassName}
            />
            <Text className={cn("font-t3-medium text-xs", status.className)}>
              {m(status.label)}
            </Text>
          </View>
        )}
      </View>
      <Text className="font-t3-medium text-base text-foreground" numberOfLines={2}>
        {thread.title}
      </Text>
      <Text className="text-xs text-foreground-muted">
        {isSnoozed && thread.snoozedUntil !== null ? (
          m(msg`Wakes ${{ time: wakeLabel(thread.snoozedUntil) }}`)
        ) : (
          <RelativeTime timestamp={thread.updatedAt} />
        )}
      </Text>
    </Pressable>
  );
}
