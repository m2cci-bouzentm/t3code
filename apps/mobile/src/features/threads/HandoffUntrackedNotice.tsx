import type { ThreadHandoffUntracked } from "@t3tools/contracts/rpc";
import { part, plural, T, useGT } from "gt-react-native";
import { View } from "react-native";

import { AppText as Text } from "../../components/ui/AppText";

const PATHS_SHOWN = 5;

function UntrackedPathList({ untracked }: { readonly untracked: ThreadHandoffUntracked }) {
  const gt = useGT();
  const shown = untracked.paths.slice(0, PATHS_SHOWN);
  const hidden = untracked.total - shown.length;
  return (
    <View className="flex-row flex-wrap gap-1 pt-1">
      {shown.map((path) => (
        <Text
          key={path}
          numberOfLines={1}
          className="max-w-full rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-warning-foreground"
        >
          {path}
        </Text>
      ))}
      {hidden > 0 && (
        <Text className="py-0.5 font-sans text-xs text-warning-foreground">
          {gt`${plural({ count: hidden }, { other: part`and ${{ count: hidden }} more` })}`}
        </Text>
      )}
    </View>
  );
}

/** The untracked files a move carries along, which only this checkout has. */
export function HandoffUntrackedNotice({
  untracked,
}: {
  readonly untracked: ThreadHandoffUntracked;
}) {
  const gt = useGT();
  if (untracked.total === 0) return null;
  const { total } = untracked;
  return (
    <View
      accessibilityRole="alert"
      className="mt-3 gap-1 rounded-xl border border-warning-border bg-warning p-3"
    >
      <Text className="font-t3-bold text-sm text-warning-foreground">
        {gt`${plural(
          { count: total },
          {
            one: part`Also moves ${{ count: total }} untracked path`,
            other: part`Also moves ${{ count: total }} untracked paths`,
          },
        )}`}
      </Text>
      <Text className="font-sans text-xs leading-snug text-warning-foreground">
        <T>
          They are not in Git, so only this checkout has them. Commit, ignore or delete any that
          should stay here.
        </T>
      </Text>
      <UntrackedPathList untracked={untracked} />
    </View>
  );
}
