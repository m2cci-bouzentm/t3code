import {
  projectColorsByEnvironment,
  resolveThreadColor,
  threadColorsByEnvironment,
} from "@t3tools/client-runtime/state/project-colors";
import type { EnvironmentId, ProjectId, ThreadId } from "@t3tools/contracts/baseSchemas";
import { View } from "react-native";

import { cn } from "../../lib/cn";
import { projectIconColorClassNames } from "../../lib/projectIcon";
import { useServerConfigs } from "../../state/entities";

/**
 * The thread's color on its row or card: its own color when it has one, else its project's.
 * A bar along the left edge, placed by `barClassName`, or a tint over the whole row; nothing
 * when neither the thread nor its project has a color.
 */
export function ThreadColorMark(props: {
  readonly thread: {
    readonly environmentId: EnvironmentId;
    readonly id: ThreadId;
    readonly projectId: ProjectId;
  };
  readonly barClassName: string;
}) {
  const serverConfigs = useServerConfigs();
  const threadColor = resolveThreadColor(props.thread, {
    projectColors: projectColorsByEnvironment(serverConfigs),
    threadColors: threadColorsByEnvironment(serverConfigs),
  });
  if (threadColor === null) return null;
  const classNames = projectIconColorClassNames(threadColor.color);
  if (threadColor.style === "card") {
    return <View pointerEvents="none" className={cn("absolute inset-0", classNames.background)} />;
  }
  return (
    <View pointerEvents="none" className={cn("absolute", props.barClassName, classNames.bar)} />
  );
}
