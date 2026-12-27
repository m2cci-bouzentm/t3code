import type { ThreadHandoffUntracked } from "@t3tools/contracts/rpc";
import { FileWarningIcon } from "lucide-react";
import { part, plural, T, useGT } from "gt-react";

import { Alert, AlertDescription, AlertTitle } from "../ui/alert";

function UntrackedPathList({ untracked }: { readonly untracked: ThreadHandoffUntracked }) {
  const gt = useGT();
  const hidden = untracked.total - untracked.paths.length;
  return (
    <ul className="flex flex-wrap gap-1">
      {untracked.paths.map((path) => (
        <li
          key={path}
          className="max-w-full truncate rounded bg-muted px-1.5 py-0.5 font-mono text-xs"
        >
          {path}
        </li>
      ))}
      {hidden > 0 && (
        <li className="py-0.5 text-xs">
          {gt`${plural({ count: hidden }, { other: part`and ${{ count: hidden }} more` })}`}
        </li>
      )}
    </ul>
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
    <Alert variant="warning" size="compact" controlAlignment="first-line">
      <FileWarningIcon />
      <AlertTitle>
        {gt`${plural(
          { count: total },
          {
            one: part`Also moves ${{ count: total }} untracked path`,
            other: part`Also moves ${{ count: total }} untracked paths`,
          },
        )}`}
      </AlertTitle>
      <AlertDescription>
        <T>
          They are not in Git, so only this checkout has them. Commit, ignore or delete any that
          should stay here.
        </T>
        <UntrackedPathList untracked={untracked} />
      </AlertDescription>
    </Alert>
  );
}
