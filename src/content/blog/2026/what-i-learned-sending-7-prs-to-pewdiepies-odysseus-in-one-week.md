---
title: "What I Learned Sending 7 PRs to PewDiePie's Odysseus in One Week"
description: "Notes from contributing to Odysseus, a large self-hosted AI workspace — CSS flex sizing bugs, stale session headers, and why field-level PRs are the fastest way to learn a big codebase."
pubDatetime: 2026-06-03
tags: ["open-source", "contribution", "javascript", "python"]
draft: false
---

[Odysseus](https://github.com/pewdiepie-archdaemon/odysseus) is a self-hosted AI workspace — chat, agents, tool calling, model serving, email triage, research, the works — started by PewDiePie and now sitting at tens of thousands of stars with hundreds of contributors. I spent a week in early June sending pull requests to it, and it turned out to be one of the fastest ways I've learned a large, unfamiliar codebase: pick real bugs, fix them small, and let the review process teach you the parts of the project you didn't touch.

Here's what came out of it — seven PRs, a mix of merged, closed, and still open.

## The bugs that actually shipped

**[#1191](https://github.com/pewdiepie-archdaemon/odysseus/pull/1191) — scroll the Cookbook serve panel into view (merged)**
Small but satisfying one. Expanding the model-serve panel in Cookbook injected new content into a scrollable list, but the existing JS called `list.scrollTop = 0` on expand — which actively scrolled *away* from the panel that had just opened. The fix replaced that with:

```js
requestAnimationFrame(() =>
  panel.scrollIntoView({ block: "nearest", behavior: "smooth" })
);
```

`scrollIntoView({ block: "nearest" })` only moves the viewport the minimum distance needed, and deferring one frame with `requestAnimationFrame` let the panel settle into its final layout before the scroll calculation ran. Two files, four lines changed total.

**[#1196](https://github.com/pewdiepie-archdaemon/odysseus/pull/1196) — clear Speech-to-Text settings on endpoint delete (merged)**
Deleting a model endpoint already reset Text-to-Speech if it pointed at that endpoint — but Speech-to-Text was missed, leaving the mic transcription pointed at an endpoint ID that no longer existed. The fix ran both speech providers through the same cleanup path instead of just one, and updated the delete-confirmation warning to mention both.

## The bugs that surfaced real design issues (closed, not merged)

**[#1210](https://github.com/pewdiepie-archdaemon/odysseus/pull/1210) — Cookbook and Memory modals wouldn't scroll**
This one taught me something about flexbox I hadn't internalized: `max-height` alone does *not* give a flex container a definite size. The modal's body used `flex: 1; overflow-y: auto` expecting to scroll inside its parent, but the parent only had `max-height`, not `height`. Without a concrete size to work against, the flex child just expanded to fit all its content, `overflow-y: auto` never triggered, and the modal clipped invisibly once it hit `max-height`. Setting an explicit `height: 85vh` (matching the existing `max-height`) fixed it in one line per modal — closed rather than merged, but it was a useful bug to have chased down.

**[#1195](https://github.com/pewdiepie-archdaemon/odysseus/pull/1195) — stale auth headers when switching models mid-session**
This was the trickiest of the batch. The `PATCH /session/{sid}` handler updated `session.model` and `session.endpoint_url` on a model switch, but only refreshed `session.headers` if `endpoint_id` was included in the request — and there was a perfectly valid call path where it wasn't. Miss that path, and the session kept sending the *previous* provider's API key to the *new* endpoint, producing confusing 401 errors on the very next message. The fix was small, but the bug only showed up on a specific call path, which is exactly the kind of thing that's hard to catch without actually reading the session-handling code end to end.

**[#2138](https://github.com/pewdiepie-archdaemon/odysseus/pull/2138) — `/todo` slash command created plain notes**
Two bugs stacked in one command: `/todo` created notes with `note_type: 'note'` instead of `'todo'` (so they rendered without a checkbox), and `/todo list` ignored its own `note_type` filter, returning every note instead of just todos. Both were the kind of bug that's invisible unless you actually use the feature the way a real user would.

## Still open

**[#1268](https://github.com/pewdiepie-archdaemon/odysseus/pull/1268) — inline rename for admin model endpoints**
A feature rather than a fix: adding a pencil icon next to each endpoint name in Admin > Services > Endpoints so renaming doesn't require deleting and recreating it.

**#1227 — field length limits and upsert support on the skills PUT endpoint**
Tightening validation limits and adding upsert behavior to an existing skills update route.

## What contributing to something this size actually teaches you

The pattern across all of these: almost every bug traced back to an assumption that held in the common case and quietly broke in an edge case — a missing `endpoint_id`, a modal that usually had little enough content to never need scrolling, a slash command nobody had stress-tested. None of these needed deep architectural knowledge to fix. They needed reading the actual code path involved, end to end, before touching anything — which, on a codebase this size, is the only way in.

If you want to see the whole review history, the [repo's PR list](https://github.com/pewdiepie-archdaemon/odysseus/pulls) has all of these plus everyone else's.
