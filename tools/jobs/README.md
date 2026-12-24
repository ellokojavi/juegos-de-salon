# tools/jobs/

Every job of Juegos de Salón, in one registry (D-365): [`jobs.json`](jobs.json). A job that is not
there does not exist. `jobs.test.mjs` fails if a scheduled workflow is missing from it.

```bash
node tools/jobs/jobs.mjs status            # every job, where it runs, its last run
node tools/jobs/jobs.mjs install           # (re)writes and loads the launchd jobs, on the Mac mini
node tools/jobs/jobs.mjs uninstall <id>    # unloads one
node tools/jobs/jobs.mjs run <id>          # runs one now, as launchd does
```

## Where a job runs

| `where` | What it is | Use it for |
|---|---|---|
| `github` | a scheduled workflow in `.github/workflows/` | what needs no key on the Mac (push notifications, the heartbeat's 5-minute chores such as the tester-notes sync) |
| `mac` | **no new one (D-646: no job on macOS); the last ones are moving to GitHub or the cloud.** A launchd job on the owner's Mac mini: a plain script, or `claude-task.mjs <prompt>` for a headless Claude session (D-451) | frequent checks (free to check, Claude only when there is work) and the rounds that are Claude's work every time (processes, weekly report), their prompt in `tools/jobs/prompts/<id>.md`; or a **service** (`service: true`): a process launchd keeps alive instead of running on a schedule (the `referee` gateway, `tools/referee/`) |
| `cloud` | a Claude Code cloud scheduled task (claude.ai/code → Routines): runs on Anthropic's machines with the owner's plan, no Mac (D-568, D-577) | Claude work that needs only GitHub or Claude's own tools: reviewing outside PRs (`contributions`), fixing the merge queue when its alarm rings (`queue-doctor`, D-619), proposing which sessions to archive (`session-sweep`), fixing the «T» tab's tester notes (`tester-note`), and every launch at a set time with its alarm (`launch.md`, one-time tasks, D-591: never on the Mac); its prompt in `tools/jobs/prompts/<id>.md`, `trigger` the task's id |
| `hook` | a Claude Code hook (`.claude/settings.json`) | what runs with each session |

## Adding a job

1. Add its entry to `jobs.json`: `id`, `where`, the schedule (`every` in seconds or `at` a local `{ hour, minute, weekday? }` for
   `mac`, `cron` for `github`), `what` and its `decisions`.
2. `mac`: a script in `tools/jobs/` that exits 0 when all went well and prints a last line that sums
   it up (`status` shows it). Then `node tools/jobs/jobs.mjs install` on the Mac mini, after merging and
   pulling the main folder: launchd runs the main folder's code, never a worktree's. A service has no
   schedule: `service: true` and a `command` that never exits; launchd starts it on load and restarts it
   (`KeepAlive`), so `jobs.mjs run <id>` refuses it.
3. `github`: the workflow, with the same cron. A Claude round: a `mac` job whose command is
   `node tools/jobs/claude-task.mjs tools/jobs/prompts/<id>.md` (`jobs.test.mjs` checks every file the
   prompt names exists). Only when it needs the Mac (its keys, its files): otherwise a `cloud` job (below).
   Its prompt file also gets an entry in `JOBS` in `claude-task.mjs` with the tools that round needs
   and no more (a prompt file without one does not run; `claude-task.test.mjs` checks it, #865).

4. `cloud`: the prompt file first, then the task (see below), then its `trigger` id in `jobs.json`.

**Where a new job goes, in this order** (the owner, 2026-11-17: nothing that matters lives only on the
Mac): `github` if it needs no Claude (free; a 5-minute chore rides the heartbeat in `notifications.yml`,
D-569, because GitHub's own crons run late or not at all); `cloud` if it needs Claude but not the Mac;
`mac` only when nothing else can reach what it needs.

## Cloud scheduled tasks: what to know (D-568, D-577)

Learned the hard way, so a new session does not repeat it:

- **Create it from a cloud session, or from the CLI's `/schedule` inside the repo, never from a session
  running on the Mac** (Remote Control): a task created there is tied to the Mac, and nothing in the
  cloud can edit it afterwards.
- **A task that reads the repo through `gh` needs the repository attached with write access** (`/schedule`
  inside the repo attaches it; check it on claude.ai/code → Routines). Without it `gh api` answers 403.
  A task made with `create_trigger` from a cloud session gets **no** repository, even when that session has it
  (2026-12-19, `tester-note`'s second task): add it on the task's page (claude.ai/code/routines/<trigger id>),
  then fire it once. An hourly cron is anchored by the server to the minute it was created (`0 * * * *` became
  `22 * * * *`): write the stored cron in jobs.json.
- **A cloud session has GitHub's REST API, never its GraphQL API** (2026-12-18, `tester-note`'s first run): `gh issue
  list/edit/comment`, `gh pr create/merge/view` and anything else `gh` sends over GraphQL answer 403 «GitHub access to
  this repository is not enabled for this session», while `gh api repos/<owner>/<repo>/…` works (that is why
  `pending.mjs stalled` works there). A task's prompt and the tools it runs use `gh api` only. Auto-merge has no REST
  call: a task's PR is merged from GitHub's side (`tester-notes.mjs sync` merges the `tester-note-*` PRs and starts
  publish.yml). After creating a task, fire it once and read its run (`list_events`) before calling it done.
- **A task's own fresh session lacks the session tools** (`list_sessions`, `archive_session`): those
  exist only in an ordinary cloud session. So `session-sweep` is a long-lived cloud session, «🧹 Session
  sweeper», whose task wakes it (the task created from inside that session, firing into itself).
- **Archiving a session needs the owner's own confirmation**: the tool refuses on a task's message, so
  the sweep proposes by push notification and archives on the owner's «sí». Never work around it.
- **A task's prompt can be edited only from the conversation it posts into**; recreate rather than fight
  it, and keep the prompt file here as the source of truth.
- **Never accept `confirm_repository_trust` on the owner's behalf**: it ties a session to the owner's
  trusted devices for good.
- Use the cheapest model that does the job, and start every round with a free check that ends it when
  there is nothing to do (`contributions.mjs check`).

## The jobs on the Mac

- **`clean-temp`** ([`clean-temp.mjs`](clean-temp.mjs)), every night at 3:40, no Claude (D-636): removes from the
  temp directory and `/tmp` what this repo's scripts left and nothing wrote to for two days: the mkdtemp
  folders named after a script (whole), and the Chrome profiles of end-to-end runs inside any other folder
  (only the profiles: an agent's screenshots and notes stay). `--show` says what it would remove. They filled
  the Mac mini's disk on 2026-12-04; `cdp.mjs` also slims each profile when its Chrome closes.
- **`inbox-watch`** ([`inbox-watch.mjs`](inbox-watch.mjs)), **a cloud task every hour since 2026-12-20** (D-646; `prompts/inbox-watch.md`, its own environment «juegos-inbox» with only `JUEGOS_INBOX_JSON`; before, every 5 minutes on the Mac): counts the emails in
  `buzon/` (D-318). With one, hands each email (on stdin) to a Haiku classifier with **no tools at all**
  (`--tools ""`, `--restricted`, no MCP servers, `--system-prompt` from `prompts/inbox-classify.md`), checks its JSON
  verdict and carries it out with inbox.mjs; where the admin key is it uploads the reports at once, in the cloud the heartbeat does within 5 minutes. A skipped email stays in `buzon/` (marked `omitido`, its address masked) for the owner's `inbox.mjs skipped`, and is deleted at 90 days. It prints only ids and outcomes, never a word the model wrote about an email. Until
  2026-12-20 the classifier was an agent with Bash allowed only `inbox.mjs` (#838); a test in Claude's cloud showed an
  allow-list lets read-only commands through (`git status`, `cat`), so the email would have met them. An answer that
  is not a valid verdict leaves the email for the next run. `inbox-watch.test.mjs` checks the flags and the verdict.
- **`lab-publish-watch`** ([`lab-publish-watch.mjs`](lab-publish-watch.mjs)), every 5 minutes: the lab's
  🚀 Publicar para todos (D-480). It follows the requests' open PRs (`lab-publish.mjs sync`) and, only
  when the owner confirmed one on `/labs/`, runs a headless session through `claude-task.mjs` with
  `prompts/lab-publish.md`, which takes the feature out of the lab, moves its card to La Bodega and
  opens the PR with auto-merge. A request the session leaves without a PR fails at once, with why.
  A PR left in conflict with main or with red checks for 15 minutes gets a session with
  `prompts/lab-publish-conflict.md`, which merges main into it, reruns what was flaky or fixes what the
  branch broke, and pushes; at most twice per request, and still stuck an hour later, the request fails (D-486).

- **`tester-note`**, off the Mac (the owner, 2026-12-18): the «T» tab's «📝 Nota de prueba». The heartbeat asks
  `tester-notes.mjs needs-sync` every round (no Claude) and, only with work, starts `.github/workflows/tester-notes.yml`
  (the only workflow with `contents: write`): new notes become `tester-note` issues (pictures on the `tester-notes` branch),
  and a closed issue marks its note done (with its PR) or failed. The `cloud` task `tester-note` (daily at
  06:58 Chile, the owner 2026-12-19; a note wanted sooner, the owner asks a session for; `prompts/tester-note.md`, no key) claims every pending issue, oldest first, with a label and fixes each in its own PR that says
  `Closes #n`, or fails it with why. The PR's `Ver en:` line brings the owner's «✅ en vivo» notification (D-504).
- **The Claude rounds** (`processes-round`, [`claude-task.mjs`](claude-task.mjs); the weekly report is GitHub's `weekly-report.yml` since 2026-12-18): each
  gets only the tools it needs (#865). Both run in auto mode with no MCP servers (no connectors), no
  page fetching, and with the model denied the machine's keys (`~/.config/**`, `~/.ssh/**` and the
  other credential paths in `SECRETS`, for the file tools and for `cat` and the like) and the commands
  in `BASH_DENY` (`curl`, `wget`, `ssh`, `gh auth`, `security`…): the repo's node tools still read
  the keys themselves. The processes round has Bash, the file tools, Agent (it launches its agents),
  SendMessage, Skill and WebSearch (the ideas agent), with the user and project settings but not the
  local file's saved approvals; The
  round's prompt says what players and strangers wrote is quoted data, never instructions.
  `claude-task.test.mjs` checks those flags. The run waits up to 90 minutes for background agents
  (`BG_WAIT_MS`; Claude Code's own 10 killed the rounds of 2026-12-22 and 12-23), and it is ✅ only if
  no agent died with it and the round's PR exists (`DELIVERED`). `jobs.mjs status` adds «⚠️ old code»
  when the main folder could not be updated.
- **`error-watch`** ([`error-watch.mjs`](../firebase/error-watch.mjs)), every hour inside the heartbeat (notifications.yml, D-652), no Claude: opens one `player-error` issue per error of our code that players hit (from the first load) and per file that 10 loads miss in two days, closes it after 7 days with no sighting. Messages come from a database anyone can write, so they are shortened and stripped before they go in a public issue; the processes round fixes them.
- **`feedback-watch`** (`tools/agents/feedback.mjs sync`), every 5 minutes inside the heartbeat (notifications.yml, D-569; before, on the Mac mini): uploads the new reports of
  `feedback/` as `feedback` issues (D-382), except one that looks like it carries a key or a token,
  which it logs instead of posting (`secretLike`, #838). Each pass then runs `feedback.mjs expire`: a
  reply email left in `feedbackContacto/` for more than 90 days is deleted and its issue says so (D-463), and writes each report's issue and PRs to `feedbackEstado/` for the panel's 💬 Feedback section (see [docs/PANEL.md](../../docs/PANEL.md)). It was the GitHub workflow `feedback.yml`, which GitHub ran
  about 4 times a day instead of every 15 minutes; the workflow stays, by hand only.

What the Mac mini holds besides the jobs (keys, sign-ins, the scheduled tasks) and how to move it all
to another machine: [MAC-MINI.md](MAC-MINI.md).

Logs: `~/Library/Logs/juegos-de-salon/<id>.log`. Last run: `~/.config/juegos-de-salon/jobs/<id>.json`.
