# Changelog

## 0.1.1

- The list kept showing what it had when it first opened after DSH restarted or reloaded the plugin: the page's live stream closed for good and was never reopened. It now reconnects and reloads, and a file that lands while the list is loading is no longer missed.
- Image previews carry the file's own name, and times show without a leading zero.

## 0.1.0

- Sent files: a right-sidebar list of every file the agent sent in a session, newest first, with when it came and the line it came with. Opened from the session header's More actions menu (shown only when the session has files) or from the sidebar guide; each file opens in DSH's own document preview.
- Counts files declared with `present`, files and images a channel plugin posted into the session, and local images embedded in replies. Repeat sends of one file show once, at its latest time.
- The list follows the session live: the Host reads the session log through `sessionQuery` and tells open pages when a new file lands.
