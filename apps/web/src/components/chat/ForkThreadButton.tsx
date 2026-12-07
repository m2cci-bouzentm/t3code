import { useNavigate } from "@tanstack/react-router";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type { ScopedThreadRef } from "@t3tools/contracts";
import { useGT } from "gt-react";
import { GitForkIcon } from "lucide-react";
import { useState } from "react";

import { newThreadId } from "../../lib/utils";
import { waitForThreadShell } from "../../state/entities";
import { threadEnvironment } from "../../state/threads";
import { useAtomCommand } from "../../state/use-atom-command";
import { buildThreadRouteParams } from "../../threadRoutes";
import { Button } from "../ui/button";
import { toastManager } from "../ui/toast";

/** Forks a subagent or side chat into a thread of its own in the thread list, then opens it. */
export function ForkThreadButton({ threadRef }: { readonly threadRef: ScopedThreadRef }) {
  const [forking, setForking] = useState(false);

  const navigate = useNavigate();
  const gt = useGT();
  const forkFromLatest = useAtomCommand(threadEnvironment.forkFromLatest, {
    reportFailure: false,
  });

  const forkThread = async () => {
    setForking(true);
    const targetThreadId = newThreadId();
    const result = await forkFromLatest({
      environmentId: threadRef.environmentId,
      input: { sourceThreadId: threadRef.threadId, targetThreadId },
    });
    if (result._tag === "Failure") {
      setForking(false);
      if (isAtomCommandInterrupted(result)) return;
      const error = squashAtomCommandFailure(result);
      toastManager.add({
        type: "error",
        title: gt`Could not fork the thread`,
        description: error instanceof Error ? error.message : undefined,
      });
      return;
    }
    const forkRef = scopeThreadRef(threadRef.environmentId, targetThreadId);
    await waitForThreadShell(forkRef);
    setForking(false);
    await navigate({ to: "/$environmentId/$threadId", params: buildThreadRouteParams(forkRef) });
  };

  return (
    <Button
      size="xs"
      variant="ghost-muted"
      disabled={forking}
      title={gt`Fork into a thread of its own`}
      onClick={forkThread}
    >
      <GitForkIcon aria-hidden />
      {gt`Fork`}
    </Button>
  );
}
