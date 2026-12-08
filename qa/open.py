# Brief #15: /about public (no age question), robots.txt, sitemap, noindex on course pages.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import os, re, sys
from playwright.sync_api import sync_playwright
B = os.environ.get("BASE", "http://localhost:8788"); NAME = "Glimzu"
res = []
def check(n, c): res.append(bool(c)); print(("PASS " if c else "FAIL ") + n)
GATED = ["/", "/lessons/01-rules-vs-learning", "/lessons/13-meet-the-data", "/units/1", "/vault", "/badges"]
NOINDEX = ["/lessons/01-rules-vs-learning", "/units/1", "/vault", "/badges"]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for W in (375, 1280):
        ctx = b.new_context(viewport={"width": W, "height": 900}); pg = ctx.new_page(); errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        # Fresh device: /about has no age question
        pg.goto(B + "/about"); pg.wait_for_load_state("networkidle")
        check(f"@{W} /about on a fresh device: no age question, content shown", pg.get_by_text("How old are you?").count() == 0 and pg.get_by_role("heading", level=1).inner_text() == f"About {NAME}" and pg.get_by_role("heading", name="The six units").is_visible())
        check(f"@{W} /about: title and description", pg.title() == f"About {NAME}" and len(pg.locator("meta[name=description]").get_attribute("content") or "") > 40)
        rb = pg.locator("meta[name=robots]")
        check(f"@{W} /about: indexable", rb.count() == 0 or "noindex" not in (rb.get_attribute("content") or ""))
        check(f"@{W} /about: nothing saved on the device", pg.evaluate("Object.keys(localStorage)") == [])
        w = pg.evaluate("[document.documentElement.scrollWidth, window.innerWidth]"); check(f"@{W} /about: no sideways scroll {w}", w[0] <= w[1])
        if W == 375: pg.screenshot(path=SHOTS_DIR + "/about-375.png", full_page=True)
        # Every other page shows the first-visit intro (Brief #27) with the page hidden
        for path in GATED:
            pg.goto(B + path); pg.wait_for_load_state("networkidle")
            hidden = pg.evaluate("getComputedStyle(document.getElementById('site-content')).display === 'none' || document.documentElement.dataset.age === 'ask'")
            check(f"@{W} {path}: intro shown, page hidden", pg.get_by_role("heading", name="Learn how AI works").is_visible() and hidden)
        # The intro's age screen links to /privacy, and it opens without answering; footer links About
        pg.goto(B + "/"); pg.wait_for_load_state("networkidle")
        pg.get_by_role("button", name="Start", exact=True).click(); pg.wait_for_timeout(300)
        link = pg.get_by_role("link", name="Privacy: what we save and why")
        check(f"@{W} intro age screen links to /privacy", link.get_attribute("href") == "/privacy")
        link.click(); pg.wait_for_url(re.compile("/privacy$")); pg.wait_for_timeout(300)
        check(f"@{W} ...and it opens without answering", pg.get_by_role("heading", level=1).inner_text() == "Privacy" and pg.evaluate("Object.keys(localStorage)") == [])
        pg.goto(B + "/about"); pg.wait_for_load_state("networkidle")
        check(f"@{W} footer links About", pg.locator("footer").get_by_role("link", name="About").get_attribute("href") == "/about")
        # noindex on course pages (after answering)
        pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+')")
        for path in NOINDEX:
            pg.goto(B + path); pg.wait_for_load_state("networkidle")
            check(f"@{W} {path}: noindex", "noindex" in (pg.locator("meta[name=robots]").get_attribute("content") or ""))
        pg.goto(B + "/"); pg.wait_for_load_state("networkidle")
        check(f"@{W} home page: indexable", pg.locator("meta[name=robots]").count() == 0 or "noindex" not in pg.locator("meta[name=robots]").get_attribute("content"))
        check(f"@{W} no console errors {errs[:2]}", not errs)
        ctx.close()
    # robots.txt and sitemap
    ctx = b.new_context(); pg = ctx.new_page()
    r = pg.request.get(B + "/robots.txt"); t = r.text()
    check(f"/robots.txt served as text ({r.status}, {r.headers.get('content-type')})", r.status == 200 and r.headers.get("content-type", "").startswith("text/plain"))
    check("/robots.txt: Content-Signal, Google-Extended group, GPTBot, sitemap", "Content-Signal: search=yes, ai-input=yes, ai-train=no" in t and "User-agent: Google-Extended" in t and "User-agent: GPTBot" in t and "Sitemap: https://glimzu.com/sitemap.xml" in t and t.count("Allow: /sitemap.xml") == 2)
    s = pg.request.get(B + "/sitemap.xml").text()
    locs = re.findall(r"<loc>([^<]+)</loc>", s)
    check(f"/sitemap.xml: public pages only {locs}", locs == ["https://glimzu.com", "https://glimzu.com/about", "https://glimzu.com/privacy"])
    # Brief #32 (Itai, Dec 8): the old address ai-academy.itaidadon.workers.dev (and www) → 301 to https://glimzu.com, same path and query.
    # Sent to this server with a Host header; the live host and local hosts must not redirect.
    import http.client, urllib.parse
    _u = urllib.parse.urlsplit(B)
    def head_as(host, path):
        c = http.client.HTTPConnection(_u.hostname, _u.port or 80, timeout=30); c.request("GET", path, headers={"Host": host}); r = c.getresponse(); r.read(); c.close()
        return r.status, r.getheader("location")
    for host, path, want in [
        ("ai-academy.itaidadon.workers.dev", "/", "https://glimzu.com/"),
        ("ai-academy.itaidadon.workers.dev", "/lessons/01-rules-vs-learning?x=1&y=2", "https://glimzu.com/lessons/01-rules-vs-learning?x=1&y=2"),
        ("ai-academy.itaidadon.workers.dev", "/robots.txt", "https://glimzu.com/robots.txt"),
        ("www.glimzu.com", "/about", "https://glimzu.com/about"),
    ]:
        st, loc = head_as(host, path); check(f"redirect: {host}{path} -> 301 {loc}", st == 301 and loc == want)
    # Cloudflare preview links (other *.workers.dev hosts) must stay viewable (QA fix, Dec 8).
    for host in ["glimzu.com", _u.netloc, "localhost", "127.0.0.1", "a1b2c3d4-ai-academy.itaidadon.workers.dev", "brand-logo-ai-academy.itaidadon.workers.dev"]:
        st, loc = head_as(host, "/about"); check(f"no redirect for {host}/about ({st}, {loc})", st == 200 and loc is None)
    # Without JavaScript (like a simple fetcher), /about is fully readable
    ctx2 = b.new_context(java_script_enabled=False); p2 = ctx2.new_page(); p2.goto(B + "/about")
    check("no-JS: /about readable", "The six units" in p2.locator("body").inner_text())
    ctx2.close(); ctx.close(); b.close()
print(f"\n{sum(res)}/{len(res)} passed"); sys.exit(0 if all(res) else 1)
