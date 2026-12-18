# Changelog

## 0.1.0

- Sent files: a right-sidebar list of every file the agent sent in a session, newest first, with when it came and the line it came with. Opened from the session header's More actions menu (shown only when the session has files) or from the sidebar guide; each file opens in DSH's own document preview.
- Counts files declared with `present`, files and images a channel plugin posted into the session, and local images embedded in replies. Repeat sends of one file show once, at its latest time.
- The list follows the session live: the Host reads the session log through `sessionQuery` and tells open pages when a new file lands.
