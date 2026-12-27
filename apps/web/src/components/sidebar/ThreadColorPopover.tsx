import {
  planThreadColorWrite,
  projectColorsByEnvironment,
  resolveThreadColor,
  resolveThreadOwnColor,
  threadColorsByEnvironment,
  type ThreadColorsByEnvironment,
} from "@t3tools/client-runtime/state/project-colors";
import type { ProjectIconColor } from "@t3tools/contracts/project";
import type { ThreadColor, ThreadColorStyle } from "@t3tools/contracts/settings";
import { T, useGT, useMessages } from "gt-react";
import { useState } from "react";

import { cn } from "~/lib/utils";
import { PROJECT_ICON_COLORS } from "../../projectIconColors";
import { useServerConfigs } from "../../state/entities";
import { serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";
import { Popover, PopoverPopup } from "../ui/popover";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { toastManager } from "../ui/toast";
import {
  type ThreadColorTarget,
  type ThreadColorThread,
  useThreadColorPickerStore,
} from "./threadColorPickerStore";

function anchorRect(rect: DOMRect): DOMRect {
  return rect;
}

function pointAnchor(position: ThreadColorTarget["position"]) {
  const rect = new DOMRect(position.x, position.y, 0, 0);
  return { getBoundingClientRect: anchorRect.bind(null, rect) };
}

/**
 * The thread color picker. A thread's own color replaces its project's color in thread lists,
 * as a bar on the row's left edge or as a tint over the whole row. It is saved in the settings
 * of the thread's machine, so every client of that machine shows it.
 */
export function ThreadColorPopover() {
  const target = useThreadColorPickerStore((state) => state.target);
  const close = useThreadColorPickerStore((state) => state.close);
  const serverConfigs = useServerConfigs();
  const threadColors = threadColorsByEnvironment(serverConfigs);
  const projectColors = projectColorsByEnvironment(serverConfigs);

  return (
    <Popover open={target !== null} onOpenChange={(open) => !open && close()}>
      <PopoverPopup
        anchor={target === null ? undefined : pointAnchor(target.position)}
        align="start"
        side="bottom"
      >
        {target !== null && (
          <ThreadColorPicker
            key={`${target.thread.environmentId}:${target.thread.id}`}
            thread={target.thread}
            threadColors={threadColors}
            ownColor={resolveThreadOwnColor(target.thread, threadColors)}
            shownColor={resolveThreadColor(target.thread, { projectColors, threadColors })}
            onClose={close}
          />
        )}
      </PopoverPopup>
    </Popover>
  );
}

function ThreadColorPicker(props: {
  readonly thread: ThreadColorThread;
  readonly threadColors: ThreadColorsByEnvironment;
  readonly ownColor: ThreadColor | null;
  readonly shownColor: ThreadColor | null;
  readonly onClose: () => void;
}) {
  const [style, setStyle] = useState<ThreadColorStyle>(
    props.ownColor === null ? "bar" : props.ownColor.style,
  );
  const gt = useGT();
  const updateSettings = useAtomCommand(serverEnvironment.updateSettings, {
    reportFailure: false,
  });

  const saveThreadColor = async (color: ThreadColor | null) => {
    const write = planThreadColorWrite({
      thread: props.thread,
      color,
      threadColors: props.threadColors,
    });
    const saved = await updateSettings({
      environmentId: write.environmentId,
      input: { patch: write.patch },
    });
    if (saved._tag === "Failure") {
      toastManager.add({ type: "error", title: gt`Could not save the thread color` });
    }
  };

  const handleColorClick = (color: ProjectIconColor) => {
    props.onClose();
    void saveThreadColor({ color, style });
  };

  // WHY: a style change saves the shown color, so Card can tint a thread in its project's color.
  const handleStyleClick = (nextStyle: ThreadColorStyle) => {
    setStyle(nextStyle);
    if (props.shownColor === null) return;
    void saveThreadColor({ color: props.shownColor.color, style: nextStyle });
  };

  const handleProjectColorClick = () => {
    props.onClose();
    void saveThreadColor(null);
  };

  return (
    <div className="flex w-[13.5rem] flex-col gap-2">
      <ThreadColorStyleToggle style={style} onStyleClick={handleStyleClick} />
      <ThreadColorSwatches
        selected={props.ownColor === null ? null : props.ownColor.color}
        onColorClick={handleColorClick}
      />
      <button
        type="button"
        disabled={props.ownColor === null}
        onClick={handleProjectColorClick}
        className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground disabled:cursor-default disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-muted-foreground"
      >
        <span className="size-4 rounded-full border-2 border-dashed border-muted-foreground/60" />
        <T>Use project color</T>
      </button>
    </div>
  );
}

function ThreadColorStyleToggle(props: {
  readonly style: ThreadColorStyle;
  readonly onStyleClick: (style: ThreadColorStyle) => void;
}) {
  const gt = useGT();
  const styleOptions: ReadonlyArray<{
    readonly value: ThreadColorStyle;
    readonly label: string;
    readonly previewClassName: string;
  }> = [
    {
      value: "bar",
      label: gt({ context: "thread color style, a bar on the left edge of the thread row" })`Bar`,
      previewClassName: "border-l-[3px] border-l-foreground/70",
    },
    {
      value: "card",
      label: gt({ context: "thread color style, the whole thread row tinted" })`Card`,
      previewClassName: "bg-foreground/25",
    },
  ];

  return (
    <div
      role="group"
      aria-label={gt`Thread color style`}
      className="grid grid-cols-2 gap-1 rounded-md bg-muted p-0.5"
    >
      {styleOptions.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === props.style}
          onClick={() => props.onStyleClick(option.value)}
          className={cn(
            "flex cursor-pointer items-center justify-center gap-1.5 rounded px-2 py-1 text-xs text-muted-foreground hover:text-foreground",
            option.value === props.style && "bg-background text-foreground shadow-xs",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "h-3 w-4 rounded-xs border border-foreground/30",
              option.previewClassName,
            )}
          />
          {option.label}
        </button>
      ))}
    </div>
  );
}

function ThreadColorSwatches(props: {
  readonly selected: ProjectIconColor | null;
  readonly onColorClick: (color: ProjectIconColor) => void;
}) {
  const gt = useGT();
  const m = useMessages();

  return (
    <div role="group" aria-label={gt`Thread color`} className="grid grid-cols-6 gap-2">
      {PROJECT_ICON_COLORS.map((entry) => (
        <SharedTooltipTrigger
          key={entry.value}
          render={
            <button
              type="button"
              aria-label={m(entry.label)}
              aria-pressed={entry.value === props.selected}
              onClick={() => props.onColorClick(entry.value)}
              className={cn(
                "size-6 cursor-pointer rounded-full",
                entry.swatchClassName,
                entry.value === props.selected && "ring-2 ring-inset ring-foreground",
              )}
            />
          }
          label={m(entry.label)}
        />
      ))}
    </div>
  );
}
