# Queue

- Image thumbnails in rows instead of the type icon.
- A forked session inherits its parent's events, so its list repeats the parent's files; consider marking or hiding inherited entries (`inheritedEventCount`).
- The cached image links under `$DSH_HOME/cache/session-files` are never pruned; they are hard links, so they cost little, but a copy (cross-device store) does take space.
