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

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
