# Review guidelines

Read by `/code-review` in OpenCode and by other reviewers.

## What failure means here (always report as Important)

- API behavior is wrong or regresses: auth and sessions, posts and comments,
  likes/saves, notifications, search, uploads, or private posts visible to
  anyone other than their creator.
- Data loss, silently swallowed errors, wrong state updates, requests that
  mutate the wrong record, or partial writes that should be atomic.
- Missing or weak authorization: a route that trusts the caller's user id from
  the request body instead of the JWT, or skips a guard it should use.
- A secret or local env value (`.env`, `.env.development`, `.env.local`) is
  read, printed, or committed.
- A change changes what ships without bumping `package.json` version as
  `AGENTS.md` requires (patch, minor or major).
- The Nest app breaks at build or runtime: missing module import, provider not
  registered, circular dependency, wrong DTO validation, type error.

## Evidence

- Every finding needs a file and a line (for example `src/posts/posts.service.ts:42`)
  and the request or scenario that fails.
- Do not report something you have not confirmed by reading the code. Say when
  a concern is a guess.
- Reviews are read-only: report findings, do not edit files in the review.

## Skip

- Formatting, lint warnings, type errors and failing tests that `yarn check`
  covers. The OpenCode Stop hook and the pre-push hook handle those.
- Style preferences with no behavioral impact, and praise or summaries of the
  diff.

## Nits

- At most five Nits per review, each short and marked `Nit`, and never a
  blocker. Do not start another review round to fix Nits.
