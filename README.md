# T3 Code (unofficial fork)

Personal, unofficial fork of [pingdotgg/t3code](https://github.com/pingdotgg/t3code), not affiliated with or endorsed by T3 Tools, Inc.
The upstream README is kept as [README.upstream.md](./README.upstream.md).

## Fork changes

- **Subagent button**: start a subagent from the thread header (provider, model, task), also on a finished run.
  The completed child tells the parent that the user started it.
- **Delegate-only subagents**: every T3 subagent goes through `delegate_task`, so the user can message the child.
- **T3 tools first**: agent instructions make agents use a T3 tool whenever one fits the task.
- **Thread shortcuts**: Ctrl+PgUp / Ctrl+PgDn switch threads like browser tabs and wrap at both ends.
  Cmd+1..9 jumps work in the installed web app, Cmd+9 opens the last thread.
- **Jump hints**: shown on the left of sidebar rows, they stay while any modifier is held (Karabiner remaps included).
- **Alphabetical project order**: a sidebar sort option, so project folders keep their places.
- **Project colors**: a color per project, on its threads in the sidebar, on the board and on the phone.
- **Thread colors**: a thread's own color ("Color…" in its menu) replaces its project's, as a left bar or a tinted card.
  Saved on the thread's machine; the phone shows it too.
- **Kanban board**: threads and tickets in Backlog, Ready, Open, Snoozed, Settled columns, 25 cards per column.
  Filters, a quick project filter and card order; archive and delete ask for confirmation.
- **Snooze**: snooze a thread from its board card; the card shows its wake time and the sidebar lists it in Snoozed.
- **Fork on another machine**: fork a response onto any linked machine as a real thread with its history.
  Works when that machine lacks the project, and from side chats and subagent answers too.
- **Live background output**: a Claude background command streams its output in the details while it runs.
- **Long sessions**: paired devices and browsers stay signed in for one year and renew while used.
- **Privacy defaults**: telemetry, relay tracing and phone OTA updates are off unless turned on.
- **Antigravity usage**: usage history counts ACP Registry instances running `antigravity-acp` and names Gemini 4 Neon.
- **Machine rename**: a renamed machine keeps and shows its new name.
- **Nested project favicon**: a project without a favicon at a known path shows one found in its nested folders.
- **Auto-approved app tools**: an MCP server can name tools its apps run without asking, such as a save on every edit.
  Set with `autoApprovedAppTools` through `t3_mcp_server_update`; every other tool still asks.
- **Mobile app**: board tab, `/subagent`, machine forks, live command output and project colors.
  Threads grouped by project like the desktop sidebar, with the same sort and status colors.
