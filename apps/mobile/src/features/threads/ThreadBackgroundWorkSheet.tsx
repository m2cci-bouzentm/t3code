import { useAtomValue } from "@effect/atom-react";
import { StackActions, useNavigation, type StaticScreenProps } from "@react-navigation/native";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import {
  presentPendingBackgroundWork,
  type PendingBackgroundWorkItem,
} from "@t3tools/client-runtime/state/thread-execution";
import {
  subagentThreadTarget,
  type SubagentThreadTarget,
} from "@t3tools/client-runtime/state/thread-subagents";
import type {
  EnvironmentId,
  OrchestrationV2PendingBackgroundTask,
  ThreadId,
  TurnItemId,
} from "@t3tools/contracts";
import * as Haptics from "expo-haptics";
import { msg, T, useGT, useMessages } from "gt-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SheetHeader } from "../../components/ui/SheetHeader";
import { SymbolView } from "../../components/ui/AppSymbol";
import { AppText as Text } from "../../components/ui/AppText";
import { ScreenContent } from "../../components/ui/ScreenContent";
import { cn } from "../../lib/cn";
import { useLinkedThreadReach } from "../../state/linkedThread";
import { environmentThreadDetails, environmentThreadShells } from "../../state/threads";
import { useAppearancePreferences } from "../settings/appearance/AppearancePreferencesProvider";
import { ThreadCommandOutput, useCommandOutputStreaming } from "./thread-command-output";
import { useOpenLinkedThreadRead } from "./useOpenLinkedThread";

const KIND_LABELS = {
  subagent: msg("Subagent"),
  command: msg({ context: "noun, a running shell command" })`Command`,
  monitor: msg({ context: "noun, a background watcher task" })`Monitor`,
  background_task: msg("Background task"),
} as const;

type BackgroundWorkTarget = { readonly environmentId: EnvironmentId; readonly threadId: ThreadId };

interface CommandOutputSource {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly itemId: TurnItemId;
}

/** The output a background command streams, from the thread that ran it; null for other work. */
function commandOutputSource(
  tasks: ReadonlyArray<OrchestrationV2PendingBackgroundTask>,
  item: PendingBackgroundWorkItem,
  target: BackgroundWorkTarget,
): CommandOutputSource | null {
  if (item.kind !== "command") return null;
  const task = tasks.find((candidate) => candidate.taskId === item.taskId);
  if (task?.itemId === undefined) return null;
  return {
    environmentId: target.environmentId,
    threadId: task.sourceThreadId ?? target.threadId,
    itemId: task.itemId,
  };
}

export function ThreadBackgroundWorkSheet({ route }: StaticScreenProps<BackgroundWorkTarget>) {
  const navigation = useNavigation();
  const openLinkedRead = useOpenLinkedThreadRead();
  const insets = useSafeAreaInsets();
  const gt = useGT();
  const m = useMessages();
  const target = route.params;
  const threadRef = scopeThreadRef(target.environmentId, target.threadId);
  const thread = useAtomValue(environmentThreadShells.threadShellAtom(threadRef));
  const detail = useAtomValue(environmentThreadDetails.threadAtom(threadRef));
  const streamsOutput = useCommandOutputStreaming(target.environmentId);
  const { themeAppearance } = useAppearancePreferences();
  const pendingTasks = thread?.pendingBackgroundTasks ?? [];
  const turnItems = detail?.projection.turnItems ?? [];
  const presentation = presentPendingBackgroundWork(pendingTasks, m);
  const rows = (presentation?.items ?? []).map((item) => {
    const pending = pendingTasks.find((candidate) => candidate.taskId === item.taskId);
    const itemKey = pending?.nativeItemId ?? item.taskId;
    const turnItem = turnItems.findLast((candidate) =>
      pending?.itemId === undefined
        ? (candidate.nativeItemRef?.nativeId || candidate.id) === itemKey
        : candidate.id === pending.itemId,
    );
    const remoteChild =
      item.kind === "subagent" && turnItem?.type === "subagent" ? turnItem.remoteChild : undefined;
    return { item, childThreadId: item.childThreadId ?? null, remoteChild };
  });
  const reach = useLinkedThreadReach(target.environmentId, rows);
  const openThread = (child: SubagentThreadTarget, title: string) => {
    void Haptics.selectionAsync();
    if (child.linked !== undefined) {
      openLinkedRead(child, child.linked, title, { source: target, replace: true });
      return;
    }
    // A thread replaces the leaf sheet so workspace back navigation still works.
    navigation.dispatch(
      StackActions.replace("Thread", {
        environmentId: child.environmentId,
        threadId: child.threadId,
      }),
    );
  };
  const content = (
    <ScrollView
      nestedScrollEnabled
      className="flex-1"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="px-5 pb-6"
      contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}
    >
      {presentation === null ? (
        <Text className="pt-6 text-center text-sm text-foreground-muted">
          <T>Nothing running in the background.</T>
        </Text>
      ) : (
        rows.map((row) => {
          const { item } = row;
          const openTarget =
            item.kind === "subagent"
              ? subagentThreadTarget(row, target.environmentId, reach.ownConnection, reach.isLinked)
              : null;
          return (
            <BackgroundWorkRow
              key={item.taskId}
              item={item}
              openTarget={openTarget}
              onOpen={openThread}
              output={streamsOutput ? commandOutputSource(pendingTasks, item, target) : null}
              themeAppearance={themeAppearance}
            />
          );
        })
      )}
    </ScrollView>
  );
  return (
    <View collapsable={false} className="flex-1 bg-sheet">
      <SheetHeader title={gt`Background work`} onClose={() => navigation.goBack()} />
      <ScreenContent>{content}</ScreenContent>
    </View>
  );
}

function BackgroundWorkRow(props: {
  readonly item: PendingBackgroundWorkItem;
  readonly openTarget: SubagentThreadTarget | null;
  readonly onOpen: (child: SubagentThreadTarget, title: string) => void;
  readonly output: CommandOutputSource | null;
  readonly themeAppearance: "light" | "dark";
}) {
  const { item, openTarget, output } = props;
  const gt = useGT();
  const m = useMessages();
  const row = (
    <View
      className={cn(
        "flex-row items-center gap-3 py-3.5",
        output === null && "border-b border-border",
      )}
    >
      <SymbolView
        name={
          item.kind === "subagent" ? "person.2" : item.kind === "monitor" ? "clock" : "terminal"
        }
        size={15}
        tintColorClassName="accent-foreground-muted"
        type="monochrome"
      />
      <View className="min-w-0 flex-1">
        <Text className="font-t3-medium text-sm text-foreground">{item.label}</Text>
        <Text className="text-xs text-foreground-muted">{m(KIND_LABELS[item.kind])}</Text>
      </View>
      {openTarget === null ? null : (
        <SymbolView name="chevron.right" size={12} tintColorClassName="accent-icon-subtle" />
      )}
    </View>
  );
  if (output !== null) {
    return (
      <View className="border-b border-border pb-3">
        <View accessible>{row}</View>
        <ThreadCommandOutput
          environmentId={output.environmentId}
          threadId={output.threadId}
          itemId={output.itemId}
          themeAppearance={props.themeAppearance}
        />
      </View>
    );
  }
  return openTarget === null ? (
    <View accessible>{row}</View>
  ) : (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={gt`Open subagent ${{ label: item.label }}`}
      onPress={() => props.onOpen(openTarget, item.label)}
      className="active:opacity-70"
    >
      {row}
    </Pressable>
  );
}
