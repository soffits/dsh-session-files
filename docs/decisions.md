# Decisions

## Sources

- The list is folded on the Host from the whole session log (`sessionQuery.readSession`), because the chat view loads long histories lazily and a client-side fold would miss early files.
- Sent files are `deliverables/presented` declarations, image or file attachments on messages whose source is not `user` (channel plugins post the files they send that way), and local `![...](...)` images in reply text. Plain links in replies are left out: in practice they are mostly references to notes and code, and they would bury the deliveries.
- One file sent several times is one row at its latest time, with its latest description; attachments are keyed by their content id, paths by their absolute path.
- Missing files are checked through `workspaceFiles.stat` on every list request (not cached), the same filesystem the preview reads.

## Change signal

- The Host listens to `session/event` and drops a session's cached list only for events `isRelevantEvent` accepts; notices are batched (250 ms) and pushed over Server-Sent Events with the SDK's `createNotices` and `createEventStreams`. Pages reload the named sessions they hold and everything they hold after a reconnect, so nothing polls. A stream the browser closes for good (an error answer while DSH restarts or reloads the plugin) is opened again with the SDK's backoff (1 s doubling to 30 s), since EventSource never retries those; a change notice that lands while its session is loading loads it again, so a read started before the change can't stand as the latest.

## Preview

- Files open with `sidebarRight.openResource` and the same `dsh-resource://file/session/<id>/<path>` address chat links use, so DSH's own document preview renders them and refreshes on change.
- Stored image attachments have no extension, and the preview chooses its renderer by extension, so the Host keeps hard links (copies where linking fails) at `$DSH_HOME/cache/session-files/<sha>/<name>.<ext>`, which also gives the preview tab the file's real name. File attachments already keep their name in the store.

## UI

- Entry point is an item in the session header's More actions menu (`contextMenus.register` with target `sessionHeader`), left out while the session has no files, plus a guide entry in the right sidebar; no separate header button, to keep the header quiet.
- Rows use DSH's `FileTypeIcon`, design tokens and the file tree's row metrics; touch screens get taller rows.

## Existing work

- RDYRD/dsh-session-files (MIT) lists a conversation's files, but in the third-party dsh-better-sidebar with its own previewer, reading the compressed session files directly; not adopted, since this plugin wants DSH's own sidebar and preview. Its idea of merging repeat deliveries is used here.
