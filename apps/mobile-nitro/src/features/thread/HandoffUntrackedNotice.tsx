import type { ThreadHandoffUntracked } from "@t3tools/contracts/rpc";
import { msg, part, plural } from "gt-i18n";
import { Text, View } from "nitro-ui-renderer";

import monoFont from "../../assets/fonts/MesloLGS-NF-Regular.ttf";
import { useMessages } from "../../i18n/messages.ts";
import { useTheme } from "../../ui/theme.ts";

const PATHS_SHOWN = 5;

function UntrackedPathList({ untracked }: { readonly untracked: ThreadHandoffUntracked }) {
  const theme = useTheme();
  const m = useMessages();
  const shown = untracked.paths.slice(0, PATHS_SHOWN);
  const hidden = untracked.total - shown.length;
  return (
    <View layout={{ flexDirection: "row", flexWrap: "wrap", gap: 4, paddingTop: 2 }}>
      {shown.map((path) => (
        <View
          key={path}
          layout={{ paddingLeft: 6, paddingRight: 6, paddingTop: 2, paddingBottom: 2 }}
          style={{ background: theme.cardAlt, cornerRadius: 5 }}
        >
          <Text fontSize={12} font={monoFont} color={theme.warningForeground} numberOfLines={1}>
            {path}
          </Text>
        </View>
      ))}
      {hidden > 0 && (
        <Text fontSize={12} color={theme.warningForeground} layout={{ paddingTop: 2 }}>
          {m(msg`${plural({ count: hidden }, { other: part`and ${{ count: hidden }} more` })}`)}
        </Text>
      )}
    </View>
  );
}

/** apps/mobile's HandoffUntrackedNotice: the untracked files a move carries along. */
export function HandoffUntrackedNotice({
  untracked,
}: {
  readonly untracked: ThreadHandoffUntracked;
}) {
  const theme = useTheme();
  const m = useMessages();
  if (untracked.total === 0) return null;
  const { total } = untracked;
  return (
    <View
      layout={{ borderWidth: 1, gap: 4, padding: 12 }}
      style={{
        background: theme.warningBackground,
        borderColor: theme.warningBorder,
        cornerRadius: 12,
      }}
    >
      <Text fontSize={14} fontWeight="semibold" color={theme.warningForeground}>
        {m(
          msg`${plural(
            { count: total },
            {
              one: part`Also moves ${{ count: total }} untracked path`,
              other: part`Also moves ${{ count: total }} untracked paths`,
            },
          )}`,
        )}
      </Text>
      <Text fontSize={12} lineHeight={17} color={theme.warningForeground}>
        {m(
          msg(
            "They are not in Git, so only this checkout has them. Commit, ignore or delete any that should stay here.",
          ),
        )}
      </Text>
      <UntrackedPathList untracked={untracked} />
    </View>
  );
}
