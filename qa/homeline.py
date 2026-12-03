# The home page's rewards, read from the header chips and the Badges tile (the redesign removed the
# one-line summary). Returns the old line's text, e.g. "12 XP · 2 badges · 1-day streak".
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import re
def home_summary(pg):
    pg.wait_for_timeout(200)
    xp = int(re.match(r"(\d+) XP", pg.locator("header").first.get_by_role("link", name=re.compile(r"^\d+ XP\.")).get_attribute("aria-label")).group(1))
    days = int(re.match(r"(\d+) day streak", pg.locator("header").first.get_by_role("link", name=re.compile(r"^\d+ day streak")).get_attribute("aria-label")).group(1))
    got = int(re.search(r"(\d+) of \d+ earned", pg.locator("#main").get_by_role("link", name=re.compile(r"^Badges")).inner_text()).group(1))
    parts = [f"{xp} XP", f"{got} {'badge' if got == 1 else 'badges'}"]
    if days > 0: parts.append(f"{days}-day streak")
    return " · ".join(parts)
