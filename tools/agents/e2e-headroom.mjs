#!/usr/bin/env node
/**
 * The end-to-end groups' headroom (D-585): how many seconds the heaviest group has left before the alarm
 * that `tools/e2e/groups.test.mjs` asserts, 1.15 × the target or × the longest job when that is more.
 * Under WARN_S, `processes.mjs check` says READY, so the round cuts browser time or asks the owner for the
 * next TARGET_S before any game PR meets the alarm (pattern durations-over-target: the target was raised
 * by hand ten times since November, each time when a PR or the round's `measure` had already turned red).
 *
 *   node tools/agents/e2e-headroom.mjs        # the heaviest group, the alarm and the headroom
 *
 * It lives outside tools/e2e/ on purpose: a change there runs every end-to-end script (affected.mjs).
 */
import { fileURLToPath } from 'node:url';
import { group, duration, readDurations, TARGET_S, MAXIMUM } from '../e2e/groups.mjs';

/** Below this many seconds of headroom the processes round is warned: about three games' worth. */
export const WARN_S = 60;

/**
 * `{ groups, heaviest, longest, alarm, left, low }` for `jobs` with durations `dur`. Rounded: 400 × 1.15
 * is 459.99999999999994 in floating point, and a 460 s group failed main on it.
 */
export function headroom(jobs, dur, { target = TARGET_S, maximum = MAXIMUM, warn = WARN_S } = {}) {
  const groups = group(jobs, dur, { target, maximum });
  const longest = Math.max(0, ...jobs.map(t => duration(t, dur)));
  const alarm = Math.round(Math.max(target, longest) * 1.15);
  const heaviest = groups[0]?.s ?? 0;
  const left = Math.floor(alarm - heaviest);
  return { groups, heaviest, longest, alarm, left, low: left < warn };
}

/** The repo's, as main measured it (durations.json), in lines for processes.mjs check. */
export async function report() {
  const { jobs } = await import('../e2e/ci.mjs');
  const h = headroom(jobs(), readDurations());
  const lines = [`- the heaviest group ${h.heaviest} s, the alarm ${h.alarm} s (target ${TARGET_S} s, longest job ${h.longest} s): ${h.left} s of headroom`];
  if (h.left < 0) lines.push('- ❌ groups.test.mjs fails on main: cut browser time or ask the owner for the next TARGET_S, in this round (D-585).');
  else if (h.low) lines.push(`- ⚠️ READY: under ${WARN_S} s, the next game PR will meet the alarm. In this round, cut browser time (costs.mjs lists the slowest scripts) or ask the owner for the next TARGET_S as a one-tap decision, in its own PR (D-585).`);
  return lines;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) for (const line of await report()) console.log(line);
