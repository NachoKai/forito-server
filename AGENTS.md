# AGENTS.md

Notes for coding agents in this repository. Rules that a hook, lint rule or
permission can enforce live there instead of here.

## Project

Forito server — a NestJS + TypeScript API backed by MongoDB (Mongoose), with
JWT auth and ImageKit uploads. Package manager: yarn. Source lives in `src/`,
unit tests are `*.spec.ts` files next to the source, and extra tests live in
`test/`.

## Commands

- `yarn start:dev` — run the dev server with watch (port 5000 by default)
- `yarn build` — compile the NestJS app to `dist/` (also used by Vercel)
- `yarn start:prod` — run the compiled app
- `yarn lint` — ESLint over `src`, `test` and other TS folders
- `yarn format` / `yarn format:check` — Prettier over `src`
- `yarn test` — run unit tests (`yarn test -- --watchAll=false` for a single run)

## Checks before finishing

- Run `yarn run check` (or `yarn run check:changed` to run only the Jest tests
  related to uncommitted files) before saying a change is done. Use `run`
  because `yarn check` is a built-in Yarn command. It runs ESLint without
  `--fix`, `tsc --noEmit` and Jest, and exits 1 if any of them fails.
- Why: a pre-push hook runs the same checks, but by then the agent has already
  reported the work as finished.
- Format files you edit with Prettier before finishing (the config lives in
  `.prettierrc` and in the ESLint config). OpenCode formats each file
  automatically after an edit; other agents must run
  `yarn prettier --write <file>` on the files they changed. Do not run
  `yarn format` over the whole repo when unrelated changes are in progress.
- In OpenCode, when a turn ends with changed source files, the plugin in
  `.opencode/plugins/agent-checks/` runs `scripts/check.mjs --changed` and sends
  failures back to the agent (up to three retries). Tools without that Stop hook
  (for example the Freebuff CLI) must run `yarn run check` themselves.

## Versioning

The app version lives in the root `package.json` (`version`), so every change
that ships must bump it in the same change or pull request. No git tags are
needed.

- patch (`x.y.Z`): bug fixes, small tweaks, copy/style changes, refactors,
  tests, docs, dependency or tooling updates.
- minor (`x.Y.0`): a new API feature or notable backwards-compatible
  enhancement.
- major (`X.0.0`): breaking API changes, major redesigns, significant removals,
  or incompatible changes to the data model.

Use `npm version patch --no-git-tag-version` (or edit `package.json` directly)
once per change. Do not bump again for follow-up commits in the same change.

## Safety rules

- Do not read or edit `.env` or `.env.*` files (`.env.example` is fine). They
  hold local configuration and are not meant to be shared. OpenCode deny rules
  block this; other agents must follow it themselves.
- Do not run git commands that throw away uncommitted work (`reset --hard`,
  `clean`, `restore`, `checkout --`, `checkout .`, `stash drop`, `stash clear`,
  force push). Ask the user first if you think one is needed.
- Do not run publish, release, hotfix, tag, docker or migration-undo commands.
- Do not edit `.opencode/plugins/*`, `.opencode/opencode.json` or
  `scripts/check.mjs`. They enforce these checks; if a check is wrong, say so
  instead of weakening it.
- Do not commit build output, coverage or logs (`dist/`, `coverage/`, `*.log`).

## Verifying changes

When a change affects API behavior, use the `verify` skill
(`.opencode/skills/verify/SKILL.md`) to check it against the running server, not
only in unit tests. For code review, follow `REVIEW.md` (OpenCode command
`/code-review`).
