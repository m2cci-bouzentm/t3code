import { useAtomValue } from "@effect/atom-react";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { msg, useGT, useMessages } from "gt-react-native";

import { ListChoiceRow } from "../../components/ui/ListChoiceRow";
import type { ProjectSortOrder } from "../../persistence/mobile-preferences";
import { mobilePreferencesAtom, saveMobilePreferences } from "../../state/preferences";
import { useAtomCommand } from "../../state/use-atom-command";
import { SettingsSection } from "./components/SettingsSection";

const DEFAULT_PROJECT_SORT_ORDER: ProjectSortOrder = "updated_at";

const PROJECT_SORT_OPTIONS: ReadonlyArray<{
  readonly order: ProjectSortOrder;
  readonly label: string;
}> = [
  { order: "updated_at", label: msg("Last user message") },
  { order: "created_at", label: msg("Created at") },
  { order: "alphabetical", label: msg("Alphabetical") },
];

/** How this device orders projects in the Threads tab, like the desktop sidebar setting. */
export function useProjectSortOrder(): ProjectSortOrder {
  const preferences = useAtomValue(mobilePreferencesAtom);
  if (!AsyncResult.isSuccess(preferences)) return DEFAULT_PROJECT_SORT_ORDER;
  return preferences.value.projectSortOrder ?? DEFAULT_PROJECT_SORT_ORDER;
}

/** The device setting of the Threads tab: the order of its project folders. */
export function ThreadListGroupingSection() {
  const gt = useGT();
  const m = useMessages();
  const savePreferences = useAtomCommand(saveMobilePreferences);
  const sortOrder = useProjectSortOrder();
  return (
    <>
      <SettingsSection title={gt`Sort projects`}>
        {PROJECT_SORT_OPTIONS.map((option, index) => (
          <ListChoiceRow
            key={option.order}
            label={m(option.label)}
            selected={sortOrder === option.order}
            separated={index > 0}
            onPress={() => {
              void savePreferences({ projectSortOrder: option.order });
            }}
          />
        ))}
      </SettingsSection>
    </>
  );
}
