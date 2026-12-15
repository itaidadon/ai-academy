#!/usr/bin/env bash
# Runs every browser suite in order against $BASE (default http://localhost:8788) and prints one line each.
# Usage: qa/run_all.sh            (all suites)
#        qa/run_all.sh dnd me     (just these)
cd "$(dirname "$0")"
SUITES=${*:-"newunits units locks polish l12 vault l11_intro rewards brand open streak home course lab builds sheet sheet2 extras coursenav trainfix qafix fidelity slider14 dnd photos me theme sweep done nextword room shuffle onboarding milestones prebeta adult day2 spoiler"}
fail=0
for s in $SUITES; do
  out=$(timeout 600 python3 "$s.py" 2>&1)
  echo "$s: $(echo "$out" | tail -1)"
  echo "$out" | grep -E "^FAIL|Error" | head -6
  echo "$out" | tail -1 | grep -Eq '^([0-9]+)/\1 passed$' || fail=1
done
exit $fail
