# Writes styles/brand-tokens.css from styles/design/tokens.json (the Designer's design system,
# QA-passed). Dark is the default; light applies when the device prefers light (unless the learner
# picked a theme: data-theme on <html>) and under [data-theme="light"].
# Run: python3 scripts/make-tokens.py   (then npm test checks contrast in both themes)
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
t = json.loads((ROOT / "styles/design/tokens.json").read_text())
C = {x["name"]: x["value"] for x in t["color"]["tokens"]}
S = {x["name"]: x["value"] for x in t["shadow"]["tokens"]}

def theme(m):
    c = lambda n: C[n][m]
    s = lambda n: S[n][m]
    # Existing names (used across the app) keep working, mapped onto the design system.
    return {
        "background": c("bg"), "foreground": c("ink"),
        "card": c("surface"), "card-foreground": c("ink"),
        "muted": c("surface-sunken"), "muted-foreground": c("ink-muted"),
        "border": c("line"), "input": c("line-strong"),
        "primary": c("brand"), "primary-foreground": c("on-brand"),
        "secondary": c("xp-soft"), "secondary-foreground": c("xp"),
        "ring": c("focus"),
        "progress": c("gold-fill"), "progress-foreground": c("on-gold"), "progress-soft": c("gold-soft"),
        "success": c("success"), "success-soft": c("success-soft"),
        "success-foreground": "#06231D" if m == "dark" else "#FFFFFF",
        "retry": c("retry"), "retry-soft": c("retry-soft"),
        "retry-foreground": "#1F1027" if m == "dark" else "#FFFFFF",
        # New in the redesign.
        "surface-raised": c("surface-raised"), "surface-sunken": c("surface-sunken"),
        "line-strong": c("line-strong"), "ink-faint": c("ink-faint"),
        "brand-soft": c("brand-soft"), "brand-ink": c("brand-ink"),
        "xp": c("xp"), "xp-soft": c("xp-soft"),
        "streak": c("streak"), "streak-soft": c("streak-soft"),
        "gold": c("gold"), "on-gold": c("on-gold"),
        "navy": c("navy"), "navy-2": c("navy-2"),
        "shadow-card": s("shadow-card"), "shadow-raised": s("shadow-raised"),
        "glow-brand": s("glow-brand"), "glow-gold": s("glow-gold"), "ring-focus": s("ring-focus"),
        # Fidelity pass (Dec 2): decoration only; soft shadows in light.
        "grid-line": c("grid-line"), "highlight": c("highlight"), "gold-fill": c("gold-fill"),
        "glow-xp": s("glow-xp"), "glow-streak": s("glow-streak"), "glow-path": s("glow-path"),
        "glow-bucket-learn": s("glow-bucket-learn"), "glow-bucket-rule": s("glow-bucket-rule"),
        # Safety stop (Itai, Dec 2 2:05pm): only for "stop and ask a human first", e.g. the 4.2 agent diagram.
        "dg-stop": c("dg-stop"), "dg-stop-soft": c("dg-stop-soft"),
        # Lesson diagrams (units 3-4) read the design system's own names; give them our values so an inlined
        # diagram follows the app's Dark/Light switch, not just the device. dg-sh*/dg-gl*: shadow and glow.
        "ink": c("ink"), "ink-muted": c("ink-muted"), "surface": c("surface"), "line": c("line"),
        "brand": c("brand"), "gold-soft": c("gold-soft"), "on-brand": c("on-brand"),
        "dg-shc": "#000000" if m == "dark" else "#172033", "dg-sho": ".75" if m == "dark" else ".22",
        "dg-glc": c("brand"), "dg-glo": ".55" if m == "dark" else ".30",
        # SVG glows (rings, the map path) as a blur size: none in light, per the design system.
        "svg-glow": "6px" if m == "dark" else "0px",
        # Header logo (Brief #31, Itai's choice Dec 8): in dark, the fox sits on his dark tile colour (#080F24)
        # with his teal glow (feDropShadow stdDeviation 5, #2DD4BF at 0.45 on a 256 tile), scaled to the
        # 28 px header mark: CSS blur radius = 2 x 5 x 28/224 = 1.25px. In light: no tile, no glow.
        "logo-tile": "#080F24" if m == "dark" else "transparent",
        "logo-glow": "drop-shadow(0 0 1.25px rgb(45 212 191 / 0.45))" if m == "dark" else "none",
    }

def block(sel, m, indent=""):
    lines = [f"{indent}{sel} {{", f"{indent}  color-scheme: {m};"]
    lines += [f"{indent}  --{k}: {v};" for k, v in theme(m).items()]
    return "\n".join(lines + [f"{indent}}}"])

R = {x["name"]: x["value"] for x in t["radius"]["tokens"]} if isinstance(t["radius"], dict) else {x["name"]: x["value"] for x in t["radius"]}
D = {x["name"]: x["value"] for x in (t["duration"]["tokens"] if isinstance(t["duration"], dict) else t["duration"])}
E = {x["name"]: x["value"] for x in (t["easing"]["tokens"] if isinstance(t["easing"], dict) else t["easing"])}

css = f"""/* ==========================================================================
   BRAND TOKENS. Made by scripts/make-tokens.py from styles/design/tokens.json
   (the design system). Don't edit colours here by hand: change the
   design tokens and run the script. The product name lives in lib/brand.ts.
   --------------------------------------------------------------------------
   Dark is the default. Light applies when the device prefers light, unless the
   learner picked a theme (data-theme on <html>), and under [data-theme="light"].
   npm test checks text and border contrast (WCAG AA) in both themes.
   ========================================================================== */

{block(":root", "dark")}

@media (prefers-color-scheme: light) {{
{block(':root:not([data-theme="dark"])', "light", "  ")}
}}

{block(':root[data-theme="light"]', "light")}

:root {{
  /* ---- Typography ---- */
  --font-body: "Atkinson Hyperlegible Next Variable", ui-sans-serif, system-ui, sans-serif;
  --font-display: "Bricolage Grotesque Variable", "Atkinson Hyperlegible Next Variable", ui-sans-serif, system-ui, sans-serif;

  /* Type scale. Body is 18px on phones; never under 13px. */
  --text-xs: 0.8125rem;   /* 13px meta */
  --text-sm: 0.9375rem;   /* 15px label */
  --text-base: 1.125rem;  /* 18px body-l */
  --text-lg: 1.3125rem;   /* 21px heading */
  --text-xl: 1.625rem;    /* 26px title */
  --text-2xl: 2rem;       /* 32px display-l */
  --text-3xl: 2.625rem;   /* 42px display-xl */
  --leading-body: 1.6;
  --measure: 66ch;

  /* ---- Spacing (base unit 4px) ---- */
  --spacing: 0.25rem;
  --space-section: 3rem;
  --space-page: 1.25rem;  /* 20px page padding at 375px */
  --tap-min: 44px;

  /* ---- Corner rounding ---- */
  --radius-sm: {R['radius-sm']};
  --radius-md: {R['radius-md']};
  --radius-lg: {R['radius-lg']};
  --radius-pill: {R['radius-pill']};

  /* ---- Motion ---- */
  --dur-fast: {D['dur-fast']};
  --dur-base: {D['dur-base']};
  --dur-slow: {D['dur-slow']};
  --ease-out: {E['ease-out']};
  --ease-spring: {E['ease-spring']};
}}
"""
(ROOT / "styles/brand-tokens.css").write_text(css)
print("wrote styles/brand-tokens.css")
