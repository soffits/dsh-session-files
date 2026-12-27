# dsh-session-files

A [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH) plugin for the Web UI. In a long chat, the files the agent sends you scroll away. This plugin keeps them in one place: a **Sent files** list in the right sidebar, newest first, and each file opens in DSH's own document preview with one click.

- Open it from the session header's **More actions** menu (**Sent files (N)**). The item shows up only when the session has sent something. The list is also in the right sidebar's guide.
- Each row shows the file's name and type icon, when it was sent, and the line it came with (the `present` description, the message it was posted with, or the image's alt text). Click a row to open the file in the sidebar's preview. HTML, Office documents, PDF, Markdown, code and images all work, and the preview follows changes on disk.
- If a file is sent again, it moves back to the top. Files that are no longer on disk stay in the list, struck through.
- The list updates live when a new file arrives, in light and dark themes, at desktop and phone widths.

## What counts as a sent file

- Files the agent declared with the `present` tool.
- Files and images that a chat-channel plugin (Telegram, Matrix and the like) posted into the session when it sent them to you.
- Local images embedded in a reply (`![caption](/path/to/image.png)`).

Plain file links in replies are not listed, since they are mostly references rather than deliveries. Files you uploaded yourself are not listed either.

## Install

```bash
dsh plugin --profile <profile> add @soffits/dsh-session-files
```

It needs DSH 0.3 or 0.4 and has nothing to configure. The plugin adds one row, `session-files`.

## How it works

The Host half reads the session's log through DSH's `sessionQuery` and builds the list from the events that record a sent file. It keeps that list until a new such event lands, then tells open pages over a Server-Sent Events stream. The browser half adds the menu item, the sidebar tab and its guide entry. Files open through `sidebarRight.openResource` with the same session file address chat links use.

Stored image attachments have no file extension, so the Host keeps a hard link to each one under its own name and extension in `$DSH_HOME/cache/session-files`. That lets the preview pick the right viewer.

## Development

```bash
npm ci
npm run build   # src/client/ -> client.js
npm run check
npm test
```

## License

MIT
