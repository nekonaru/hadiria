# Hadiria

QR attendance and guest book for campus events.

# Project

| Variable | Value |
| --- | --- |
| PROJECT_NAME | Hadiria |
| REPO | nekonaru/hadiria |
| AUTHOR_NAME | Nicolas Dwi Dharma |
| AUTHOR_GITHUB | nekonaru |
| PROJECT_KIND | web |
| STACK | Next.js (TypeScript) |
| PLATFORMS | Web (Vercel) |
| MIN_OS | n/a |
| DEFAULT_BRANCH | main |
| LICENSE | MIT |
| UI_LANGUAGES | Bahasa Indonesia |
| VERIFICATION | local-and-ci |
| PIPELINE | pr |

## Notes

- UI copy is Indonesian. Code, comments, identifiers and commit messages are English.
- Local development runs on the built-in SQLite driver (`node:sqlite`), so no external service is needed. When `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set, the Supabase driver is used instead.
- Production hosting is Vercel. The Supabase cloud project still needs account access.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes, APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev`, verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
