// SPDX-License-Identifier: MIT
// Longest palindromic substring length, one answer per input line.
//
// Reads the single file in /input/<id>.in and writes one integer per line
// to /output/<id>.out: the length of the longest palindromic substring
// (contiguous, case-sensitive; spaces and punctuation are ordinary
// characters) of each input line. An empty line answers 0.
//
// Algorithm: Manacher's algorithm in its two-radii form (d1 for odd-length
// palindromes, d2 for even-length), run directly over the input bytes.
// This form needs no separator or sentinel characters, which matters here:
// the classic transformed-string form uses markers such as ^, # and $, and
// printable-ASCII input lines may legitimately contain those characters
// (a marker-based Manacher fails exactly those lines). Manacher is O(n)
// per line, so a 5,000-character line of one repeated character (the
// worst case for centre expansion) costs the same as any other line of
// that length. Both passes stop early once the best length reaches the
// maximum its parity allows, and the even pass is skipped entirely when
// the odd pass already reached a length no even palindrome can beat.
//
// Input shape (per the brief): printable ASCII (codes 32-126), every line
// terminated by LF including the last, at most 5,000 characters per line,
// 1-20,000 lines, at most 1,000,000 bytes. The empty piece after the final
// LF is not a line and gets no answer; empty lines inside the file do.
//
// The input/output directories default to /input and /output and can be
// overridden with LPS_INPUT_DIR / LPS_OUTPUT_DIR for local testing; the
// grader sets neither.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.LPS_INPUT_DIR ?? "/input";
const outputDir = process.env.LPS_OUTPUT_DIR ?? "/output";

// Reusable radius arrays, grown on demand to the longest line seen.
// Lines are at most 5,000 characters, so these settle at that size and
// no per-line allocation happens after the first long line.
let d1 = new Int32Array(1024); // d1[i]: odd radii count centred at i
let d2 = new Int32Array(1024); // d2[i]: even radii count centred before i

// Prebuilt decimal strings for every possible answer (0..5000), so the
// output stage never formats a number. Grown if a longer line ever shows.
const NUM_STRINGS: string[] = [];
for (let i = 0; i <= 5000; i++) NUM_STRINGS.push(String(i));

function numString(value: number): string {
  if (value >= NUM_STRINGS.length) {
    for (let i = NUM_STRINGS.length; i <= value; i++) {
      NUM_STRINGS.push(String(i));
    }
  }
  return NUM_STRINGS[value];
}

function longestPalindrome(buf: Buffer, start: number, n: number): number {
  if (n === 0) return 0;
  if (n === 1) return 1;
  if (n > d1.length) {
    d1 = new Int32Array(n);
    d2 = new Int32Array(n);
  }
  const odd = d1;
  const even = d2;
  const oddMax = n % 2 === 1 ? n : n - 1; // longest odd length possible
  const evenMax = n % 2 === 0 ? n : n - 1; // longest even length possible
  let best = 1;

  // Odd lengths: odd[i] = k means buf[start+i-k+1 .. start+i+k-1] is a
  // palindrome of length 2k-1, and k is maximal.
  let l = 0;
  let r = -1;
  for (let i = 0; i < n; i++) {
    let k = i > r ? 1 : Math.min(odd[l + r - i], r - i + 1);
    while (
      i - k >= 0 &&
      i + k < n &&
      buf[start + i - k] === buf[start + i + k]
    ) {
      k++;
    }
    odd[i] = k;
    const len = 2 * k - 1;
    if (len > best) {
      best = len;
      if (best === oddMax) break; // no odd palindrome can be longer
    }
    if (i + k - 1 > r) {
      l = i - k + 1;
      r = i + k - 1;
    }
  }
  // Skip the even pass when nothing even can beat the odd result
  // (covers best === n, and best === n-1 on an odd-length line).
  if (best >= evenMax) return best;

  // Even lengths: even[i] = k means buf[start+i-k .. start+i+k-1] is a
  // palindrome of length 2k, and k is maximal.
  l = 0;
  r = -1;
  for (let i = 0; i < n; i++) {
    let k = i > r ? 0 : Math.min(even[l + r - i + 1], r - i + 1);
    while (
      i - k - 1 >= 0 &&
      i + k < n &&
      buf[start + i - k - 1] === buf[start + i + k]
    ) {
      k++;
    }
    even[i] = k;
    const len = 2 * k;
    if (len > best) {
      best = len;
      if (best === evenMax) break; // no even palindrome can be longer
    }
    if (i + k - 1 > r) {
      l = i - k;
      r = i + k - 1;
    }
  }
  return best;
}

function main(): void {
  // Exactly one .in file per the brief; sorting keeps the choice
  // deterministic across the grader's two runs regardless.
  const names = readdirSync(inputDir)
    .filter((name) => name.endsWith(".in"))
    .sort();
  if (names.length === 0) {
    throw new Error(`no .in file in ${inputDir}`);
  }
  const inName = names[0];
  const id = inName.slice(0, -3);
  const buf = readFileSync(join(inputDir, inName));

  const answers: string[] = [];
  let pos = 0;
  while (pos < buf.length) {
    // Native memchr for the next LF; the segment [pos, lf) is one line.
    // The file ends with LF (as specified), so the loop ends exactly at
    // buf.length and the empty piece after the final LF never becomes a
    // line. A defensive final segment without LF is still answered.
    let lf = buf.indexOf(10, pos);
    if (lf === -1) lf = buf.length;
    answers.push(numString(longestPalindrome(buf, pos, lf - pos)));
    pos = lf + 1;
  }

  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, `${id}.out`), answers.join("\n") + "\n");
}

main();
