# TEST-ONLY: adds 8 units (keys 9-16, shown as units 7-14, one lesson each, lessons 33-40) in content-fixtures/
# so /course can be checked with 14 units. Keys 5-6 are the real new units; 7-8 are kept for the robot units.
# Read only with AI_ACADEMY_FIXTURES=1; remove with: python3 fixtures12.py clean
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import os, shutil, sys
R = REPO + "/content-fixtures"
if len(sys.argv) > 1 and sys.argv[1] == "clean":
    shutil.rmtree(R, ignore_errors=True); sys.exit(0)
os.makedirs(f"{R}/units", exist_ok=True); os.makedirs(f"{R}/lessons", exist_ok=True)
for u in range(9, 17):
    order = 24 + u  # 33..40
    pos = u - 2  # shown as units 7..14
    sf = "\nsuggestedFirst: [9]" if u == 10 else ""
    open(f"{R}/units/unit-{u}.md", "w").write(f'---\nunit: {u}\nposition: {pos}\nslug: test-unit-{pos}\ntitle: "Test unit {pos}"\nlessons: [{order}, {order}]\npremium: true{sf}\nblurb: "Test-only unit for the 14-unit check."\n---\n')
    req = "[]" if u == 9 else "[33]"
    open(f"{R}/lessons/{order}-test-unit-{u}.md", "w").write(f'---\ntitle: "Test lesson {u}"\nminutes: 5\norder: {order}\nunit: {u}\nrequires: {req}\nsummary: "Test-only lesson."\nquiz:\n  - question: "Test 1?"\n    type: choice\n    options:\n      - {{ text: "Yes", correct: true, why: "Test." }}\n      - {{ text: "No", correct: false, why: "Test." }}\n  - question: "Test 2?"\n    type: choice\n    options:\n      - {{ text: "Yes", correct: true, why: "Test." }}\n      - {{ text: "No", correct: false, why: "Test." }}\n  - question: "Type test"\n    type: text\n    answers: ["test", "tests"]\n    explanation: "Test."\n---\n\n## Core idea\n\nTest only.\n')
print("fixtures: keys 9-16 (units 7-14)")
