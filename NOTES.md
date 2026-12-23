# Notes

## Problem shape

- Input: the single file `/input/<id>.in`; output `/output/<id>.out`,
  one decimal integer per input line, in order.
- Printable ASCII (codes 32-126), every line LF-terminated including the
  last; the empty piece after the final LF is not a line. Empty lines
  inside the file answer 0. At most 5,000 chars/line, 1-20,000 lines,
  1,000,000 bytes. Time caps 3s / 5s per test including Node start.
- Only the length is output, so palindrome tie-breaking never matters.
- Case-sensitive; spaces and punctuation are ordinary characters
  (`Abba` -> 2, ` aba ` -> 5, `A man, a plan, a canal: Panama` -> 3).

## Algorithm

Manacher's algorithm, two-radii form, directly over the input `Buffer`:

- `d1[i]` = odd radii count centred at `i` (palindrome length `2*d1[i]-1`)
- `d2[i]` = even radii count centred before `i` (length `2*d2[i]`)

This form needs no separator or sentinel characters. That is the main
correctness trap of this bounty: the textbook transformed-string form
uses markers such as `^`, `#`, `$`, and input lines may contain those
characters, which silently corrupts radii. The rules confirm a
marker-based Manacher passes only 6 of 12 hidden tests.

O(n) per line regardless of content, so the centre-expansion worst case
(5,000 identical characters) costs the same as any other line. Radius
`Int32Array`s are allocated once and reused across lines; line ends are
found with `Buffer.indexOf` (native memchr); answers are taken from a
prebuilt table of decimal strings `0..5000`. Each pass stops early when
the best length reaches its parity maximum, and the even pass is skipped
when the odd result cannot be beaten by any even length.

The input/output directories default to `/input` and `/output`;
`LPS_INPUT_DIR` / `LPS_OUTPUT_DIR` override them for local testing only
(the grader sets neither).

## Verification (local, Node 24 on a shared VM; grader runs Node 22)

Fuzzed end-to-end (subprocess, real input/output files) against two
independent references: brute force over every substring (small lines)
and centre expansion (medium/large lines). 45,192 lines checked,
0 failures:

- the 5 public examples (`3, 2, 10, 1, 0`) plus rule traps: `Abba`,
  ` aba `, Panama phrase, `^a$`, `^^`, `#a#`, `$#$`, `abcCBA`, symbol soup
- 18,000 random lines over alphabets `ab`, `abc`, `aA `, `ab `, `^#$`,
  `a` (lengths 0-60) vs brute force
- 3,000 random printable-ASCII lines (0-80) and 2,000 punctuation/space
  lines vs brute force
- structured lines up to 200 chars: all-same (letters/spaces/tildes),
  alternating, periodic `aab`/`abcb`, whole palindromes, palindromes
  with one character added/mutated, one different char among repeats,
  Fibonacci and Thue-Morse words, vs centre expansion
- 2,000 medium lines (61-200 chars, small alphabet + planted
  palindromes) vs centre expansion
- 20 large lines (1,000 / 3,000 / 4,999 / 5,000 chars: all-same,
  alternating, random `ab`, whole palindrome, one-diff-among-repeats)
  vs centre expansion
- one 20,000-line file with empty first/last lines and empty runs,
  vs brute force

## Benchmarks

Worst-case files at the 1 MB cap (199 lines x 5,000 chars; hidden tests
hold at most about a dozen long lines, so these are far beyond them).
In-process compute+IO on this shared VM: ~100 ms for all-`a`, ~130-270 ms
for random `ab` (noisy neighbours). Wall time including Node start
measured 0.41-0.70 s across shapes (all-`a`, alternating, whole
palindrome, random printable, random `ab`, 20,000 short lines) — the
spread is VM CPU contention; even the slowest run is ~4-7x inside the
3 s cap, on inputs much larger than any hidden test. The rules put the
Manacher reference at <= 0.07 s per hidden test on their test machine,
with graders roughly 3-4x slower; this entry is the same algorithm
class with less per-line overhead.
