import type { ProjectIconColor, ProjectIconOverride } from "@t3tools/contracts/project";
import { msg, type Msg } from "gt-react";

export const PROJECT_ICON_COLORS: ReadonlyArray<{
  readonly value: ProjectIconColor;
  readonly label: string | Msg;
  readonly className: string;
  readonly swatchClassName: string;
  readonly tintClassName: string;
  readonly barClassName: string;
  readonly cardClassName: string;
  readonly cardActiveClassName: string;
}> = [
  {
    value: "gray",
    label: msg({ context: "colour name, project icon colour" })`Gray`,
    className: "text-gray-600 dark:text-gray-400",
    swatchClassName: "bg-gray-500",
    tintClassName: "before:bg-gray-500/8 dark:before:bg-gray-400/10",
    barClassName: "before:bg-gray-500",
    cardClassName: "bg-gray-500/12 hover:bg-gray-500/20 ring-1 ring-inset ring-gray-500/35",
    cardActiveClassName: "bg-gray-500/25 hover:bg-gray-500/25 ring-1 ring-inset ring-gray-500/60",
  },
  {
    value: "red",
    label: msg({ context: "colour name, project icon colour" })`Red`,
    className: "text-red-600 dark:text-red-400",
    swatchClassName: "bg-red-500",
    tintClassName: "before:bg-red-500/8 dark:before:bg-red-400/10",
    barClassName: "before:bg-red-500",
    cardClassName: "bg-red-500/12 hover:bg-red-500/20 ring-1 ring-inset ring-red-500/35",
    cardActiveClassName: "bg-red-500/25 hover:bg-red-500/25 ring-1 ring-inset ring-red-500/60",
  },
  {
    value: "orange",
    label: msg({ context: "colour name, project icon colour" })`Orange`,
    className: "text-orange-600 dark:text-orange-400",
    swatchClassName: "bg-orange-500",
    tintClassName: "before:bg-orange-500/8 dark:before:bg-orange-400/10",
    barClassName: "before:bg-orange-500",
    cardClassName: "bg-orange-500/12 hover:bg-orange-500/20 ring-1 ring-inset ring-orange-500/35",
    cardActiveClassName:
      "bg-orange-500/25 hover:bg-orange-500/25 ring-1 ring-inset ring-orange-500/60",
  },
  {
    value: "amber",
    label: msg({ context: "colour name, project icon colour" })`Amber`,
    className: "text-amber-600 dark:text-amber-400",
    swatchClassName: "bg-amber-500",
    tintClassName: "before:bg-amber-500/8 dark:before:bg-amber-400/10",
    barClassName: "before:bg-amber-500",
    cardClassName: "bg-amber-500/12 hover:bg-amber-500/20 ring-1 ring-inset ring-amber-500/35",
    cardActiveClassName:
      "bg-amber-500/25 hover:bg-amber-500/25 ring-1 ring-inset ring-amber-500/60",
  },
  {
    value: "yellow",
    label: msg({ context: "colour name, project icon colour" })`Yellow`,
    className: "text-yellow-600 dark:text-yellow-400",
    swatchClassName: "bg-yellow-500",
    tintClassName: "before:bg-yellow-500/8 dark:before:bg-yellow-400/10",
    barClassName: "before:bg-yellow-500",
    cardClassName: "bg-yellow-500/12 hover:bg-yellow-500/20 ring-1 ring-inset ring-yellow-500/35",
    cardActiveClassName:
      "bg-yellow-500/25 hover:bg-yellow-500/25 ring-1 ring-inset ring-yellow-500/60",
  },
  {
    value: "lime",
    label: msg({ context: "colour name, project icon colour" })`Lime`,
    className: "text-lime-600 dark:text-lime-400",
    swatchClassName: "bg-lime-500",
    tintClassName: "before:bg-lime-500/8 dark:before:bg-lime-400/10",
    barClassName: "before:bg-lime-500",
    cardClassName: "bg-lime-500/12 hover:bg-lime-500/20 ring-1 ring-inset ring-lime-500/35",
    cardActiveClassName: "bg-lime-500/25 hover:bg-lime-500/25 ring-1 ring-inset ring-lime-500/60",
  },
  {
    value: "green",
    label: msg({ context: "colour name, project icon colour" })`Green`,
    className: "text-green-600 dark:text-green-400",
    swatchClassName: "bg-green-500",
    tintClassName: "before:bg-green-500/8 dark:before:bg-green-400/10",
    barClassName: "before:bg-green-500",
    cardClassName: "bg-green-500/12 hover:bg-green-500/20 ring-1 ring-inset ring-green-500/35",
    cardActiveClassName:
      "bg-green-500/25 hover:bg-green-500/25 ring-1 ring-inset ring-green-500/60",
  },
  {
    value: "emerald",
    label: msg({ context: "colour name, project icon colour" })`Emerald`,
    className: "text-emerald-600 dark:text-emerald-400",
    swatchClassName: "bg-emerald-500",
    tintClassName: "before:bg-emerald-500/8 dark:before:bg-emerald-400/10",
    barClassName: "before:bg-emerald-500",
    cardClassName:
      "bg-emerald-500/12 hover:bg-emerald-500/20 ring-1 ring-inset ring-emerald-500/35",
    cardActiveClassName:
      "bg-emerald-500/25 hover:bg-emerald-500/25 ring-1 ring-inset ring-emerald-500/60",
  },
  {
    value: "teal",
    label: msg({ context: "colour name, project icon colour" })`Teal`,
    className: "text-teal-600 dark:text-teal-400",
    swatchClassName: "bg-teal-500",
    tintClassName: "before:bg-teal-500/8 dark:before:bg-teal-400/10",
    barClassName: "before:bg-teal-500",
    cardClassName: "bg-teal-500/12 hover:bg-teal-500/20 ring-1 ring-inset ring-teal-500/35",
    cardActiveClassName: "bg-teal-500/25 hover:bg-teal-500/25 ring-1 ring-inset ring-teal-500/60",
  },
  {
    value: "cyan",
    label: msg({ context: "colour name, project icon colour" })`Cyan`,
    className: "text-cyan-600 dark:text-cyan-400",
    swatchClassName: "bg-cyan-500",
    tintClassName: "before:bg-cyan-500/8 dark:before:bg-cyan-400/10",
    barClassName: "before:bg-cyan-500",
    cardClassName: "bg-cyan-500/12 hover:bg-cyan-500/20 ring-1 ring-inset ring-cyan-500/35",
    cardActiveClassName: "bg-cyan-500/25 hover:bg-cyan-500/25 ring-1 ring-inset ring-cyan-500/60",
  },
  {
    value: "sky",
    label: msg({ context: "colour name, project icon colour" })`Sky`,
    className: "text-sky-600 dark:text-sky-400",
    swatchClassName: "bg-sky-500",
    tintClassName: "before:bg-sky-500/8 dark:before:bg-sky-400/10",
    barClassName: "before:bg-sky-500",
    cardClassName: "bg-sky-500/12 hover:bg-sky-500/20 ring-1 ring-inset ring-sky-500/35",
    cardActiveClassName: "bg-sky-500/25 hover:bg-sky-500/25 ring-1 ring-inset ring-sky-500/60",
  },
  {
    value: "blue",
    label: msg({ context: "colour name, project icon colour" })`Blue`,
    className: "text-blue-600 dark:text-blue-400",
    swatchClassName: "bg-blue-500",
    tintClassName: "before:bg-blue-500/8 dark:before:bg-blue-400/10",
    barClassName: "before:bg-blue-500",
    cardClassName: "bg-blue-500/12 hover:bg-blue-500/20 ring-1 ring-inset ring-blue-500/35",
    cardActiveClassName: "bg-blue-500/25 hover:bg-blue-500/25 ring-1 ring-inset ring-blue-500/60",
  },
  {
    value: "indigo",
    label: msg({ context: "colour name, project icon colour" })`Indigo`,
    className: "text-indigo-600 dark:text-indigo-400",
    swatchClassName: "bg-indigo-500",
    tintClassName: "before:bg-indigo-500/8 dark:before:bg-indigo-400/10",
    barClassName: "before:bg-indigo-500",
    cardClassName: "bg-indigo-500/12 hover:bg-indigo-500/20 ring-1 ring-inset ring-indigo-500/35",
    cardActiveClassName:
      "bg-indigo-500/25 hover:bg-indigo-500/25 ring-1 ring-inset ring-indigo-500/60",
  },
  {
    value: "violet",
    label: msg({ context: "colour name, project icon colour" })`Violet`,
    className: "text-violet-600 dark:text-violet-400",
    swatchClassName: "bg-violet-500",
    tintClassName: "before:bg-violet-500/8 dark:before:bg-violet-400/10",
    barClassName: "before:bg-violet-500",
    cardClassName: "bg-violet-500/12 hover:bg-violet-500/20 ring-1 ring-inset ring-violet-500/35",
    cardActiveClassName:
      "bg-violet-500/25 hover:bg-violet-500/25 ring-1 ring-inset ring-violet-500/60",
  },
  {
    value: "purple",
    label: msg({ context: "colour name, project icon colour" })`Purple`,
    className: "text-purple-600 dark:text-purple-400",
    swatchClassName: "bg-purple-500",
    tintClassName: "before:bg-purple-500/8 dark:before:bg-purple-400/10",
    barClassName: "before:bg-purple-500",
    cardClassName: "bg-purple-500/12 hover:bg-purple-500/20 ring-1 ring-inset ring-purple-500/35",
    cardActiveClassName:
      "bg-purple-500/25 hover:bg-purple-500/25 ring-1 ring-inset ring-purple-500/60",
  },
  {
    value: "fuchsia",
    label: msg({ context: "colour name, project icon colour" })`Fuchsia`,
    className: "text-fuchsia-600 dark:text-fuchsia-400",
    swatchClassName: "bg-fuchsia-500",
    tintClassName: "before:bg-fuchsia-500/8 dark:before:bg-fuchsia-400/10",
    barClassName: "before:bg-fuchsia-500",
    cardClassName:
      "bg-fuchsia-500/12 hover:bg-fuchsia-500/20 ring-1 ring-inset ring-fuchsia-500/35",
    cardActiveClassName:
      "bg-fuchsia-500/25 hover:bg-fuchsia-500/25 ring-1 ring-inset ring-fuchsia-500/60",
  },
  {
    value: "pink",
    label: msg({ context: "colour name, project icon colour" })`Pink`,
    className: "text-pink-600 dark:text-pink-400",
    swatchClassName: "bg-pink-500",
    tintClassName: "before:bg-pink-500/8 dark:before:bg-pink-400/10",
    barClassName: "before:bg-pink-500",
    cardClassName: "bg-pink-500/12 hover:bg-pink-500/20 ring-1 ring-inset ring-pink-500/35",
    cardActiveClassName: "bg-pink-500/25 hover:bg-pink-500/25 ring-1 ring-inset ring-pink-500/60",
  },
  {
    value: "rose",
    label: msg({ context: "colour name, project icon colour" })`Rose`,
    className: "text-rose-600 dark:text-rose-400",
    swatchClassName: "bg-rose-500",
    tintClassName: "before:bg-rose-500/8 dark:before:bg-rose-400/10",
    barClassName: "before:bg-rose-500",
    cardClassName: "bg-rose-500/12 hover:bg-rose-500/20 ring-1 ring-inset ring-rose-500/35",
    cardActiveClassName: "bg-rose-500/25 hover:bg-rose-500/25 ring-1 ring-inset ring-rose-500/60",
  },
];

const PROJECT_ICON_COLOR_CLASSES = Object.fromEntries(
  PROJECT_ICON_COLORS.map(({ value, className }) => [value, className]),
) as Record<ProjectIconColor, string>;

const THREAD_COLOR_CARD_CLASSES = Object.fromEntries(
  PROJECT_ICON_COLORS.map(({ value, cardClassName, cardActiveClassName }) => [
    value,
    { idle: cardClassName, active: cardActiveClassName },
  ]),
) as Record<ProjectIconColor, { readonly idle: string; readonly active: string }>;

export function projectIconColorClassName(color: ProjectIconColor): string {
  return PROJECT_ICON_COLOR_CLASSES[color];
}

const PROJECT_ICON_TINT_CLASSES = Object.fromEntries(
  PROJECT_ICON_COLORS.map(({ value, tintClassName }) => [value, tintClassName]),
) as Record<ProjectIconColor, string>;

export function projectIconTintClassName(color: ProjectIconColor): string {
  return PROJECT_ICON_TINT_CLASSES[color];
}

/** The color behind a group, or undefined for no icon or an emoji, which have no color. */
export function groupIconColor(
  icon: ProjectIconOverride | undefined,
): ProjectIconColor | undefined {
  return icon && icon.kind !== "emoji" ? icon.color : undefined;
}

/** The left bar a thread row carries in its project's color. */
export function projectColorBarClassName(color: ProjectIconColor): string {
  return PROJECT_ICON_COLORS.find((entry) => entry.value === color)!.barClassName;
}

/** The tinted surface a thread row carries when its own color is set to tint the whole row. */
export function threadColorCardClassName(color: ProjectIconColor, isActive: boolean): string {
  const classNames = THREAD_COLOR_CARD_CLASSES[color];
  return isActive ? classNames.active : classNames.idle;
}

/** The swatch of a project color, as the color picker and the project's dot show it. */
export function projectColorSwatchClassName(color: ProjectIconColor): string {
  return PROJECT_ICON_COLORS.find((entry) => entry.value === color)!.swatchClassName;
}
