import type { ReactNode } from "react";
import { type NavigationTab } from "./navigation-tab-order";
import { NativeStackScreenOptions } from "../../../native/StackHeader";
import { BoardScreen } from "../../board/BoardScreen";
import { UsageRouteScreen } from "../../usage/UsageRouteScreen";
import { WorkflowsScreen } from "../../workflows/WorkflowsScreen";

function ExtraTabScreen(props: {
  readonly tab: Extract<NavigationTab, "usage" | "workflows" | "board">;
  readonly headerTrailing?: ReactNode;
}) {
  switch (props.tab) {
    case "board":
      return <BoardScreen />;
    case "workflows":
      return <WorkflowsScreen />;
    case "usage":
      return <UsageRouteScreen workspace headerTrailing={props.headerTrailing} />;
  }
}

export function WorkspaceExtraTab(props: {
  readonly tab: Extract<NavigationTab, "usage" | "workflows" | "board">;
  readonly headerTrailing?: ReactNode;
}) {
  return (
    <>
      <NativeStackScreenOptions options={{ headerSearchBarOptions: undefined }} />
      <ExtraTabScreen tab={props.tab} headerTrailing={props.headerTrailing} />
    </>
  );
}
