#!/usr/bin/env python3
"""
CERTO DESIGN — placeholder artwork generator.

Builds art-directed, poster-like SVGs so the site ships with real imagery
instead of grey boxes. Compositions use light, depth and grain rather than
flat clip-art, so they hold up next to the editorial layout.

Every file is deterministic (seeded by its slug), so regenerating never
reshuffles the page. Replace any file in assets/img/works/ with a real
photograph of the same aspect ratio and the site picks it up unchanged.

    python3 tools/make_artwork.py
"""

import math
import random
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "assets" / "img" / "works"

# --- palettes -------------------------------------------------------------
# ground, ink, [primary, secondary, tertiary], light
PALETTES = {
    "ember":    ("#EDE6DA", "#191919", ["#E2542F", "#F0B429", "#8C3A20"], "#FFF6E8"),
    "cobalt":   ("#E4E6F0", "#161622", ["#4A4FE0", "#A9AEF0", "#1B1B2E"], "#FFFFFF"),
    "bone":     ("#EFEAE0", "#1A1A1A", ["#C9BBA4", "#8C8271", "#1A1A1A"], "#FFFDF7"),
    "forest":   ("#0E211A", "#F2EDE2", ["#17402F", "#D8C48C", "#E2542F"], "#7FBF9B"),
    "burgundy": ("#25101A", "#F2EDE2", ["#4A1826", "#D8C48C", "#E2542F"], "#E8A0A8"),
    "ink":      ("#141414", "#F2EDE2", ["#242424", "#E2542F", "#F2EDE2"], "#FFFFFF"),
    "clay":     ("#E4D8C8", "#22201C", ["#B4553A", "#2E3A2F", "#E8A45C"], "#FFF4E2"),
    "sun":      ("#F2E9D6", "#1A1A1A", ["#F0B429", "#E2542F", "#7A5A16"], "#FFFBEF"),
    "steel":    ("#DEE1E3", "#14181A", ["#6E7A80", "#14181A", "#E2542F"], "#FFFFFF"),
    "plum":     ("#E8DDE5", "#1C141A", ["#6B3358", "#E2542F", "#C9A8BE"], "#FFF2FA"),
}


# --- svg scaffolding ------------------------------------------------------
def head(w, h, seed, ground, cols, light):
    """Open the document and declare the shared gradient / blur toolkit."""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" \
width="{w}" height="{h}" role="img" preserveAspectRatio="xMidYMid slice"><defs>\
<linearGradient id="gA{seed}" x1="0" y1="0" x2="0" y2="1">\
<stop offset="0" stop-color="{light}" stop-opacity="0.85"/>\
<stop offset="1" stop-color="{light}" stop-opacity="0"/></linearGradient>\
<linearGradient id="gB{seed}" x1="0" y1="0" x2="0.35" y2="1">\
<stop offset="0" stop-color="{cols[0]}"/>\
<stop offset="1" stop-color="{cols[2]}"/></linearGradient>\
<linearGradient id="gC{seed}" x1="0" y1="0" x2="0.6" y2="1">\
<stop offset="0" stop-color="{cols[1]}"/>\
<stop offset="1" stop-color="{cols[0]}"/></linearGradient>\
<radialGradient id="gR{seed}" cx="0.5" cy="0.42" r="0.62">\
<stop offset="0" stop-color="{light}" stop-opacity="0.75"/>\
<stop offset="1" stop-color="{light}" stop-opacity="0"/></radialGradient>\
<radialGradient id="gV{seed}" cx="0.5" cy="0.45" r="0.75">\
<stop offset="0.45" stop-color="#000" stop-opacity="0"/>\
<stop offset="1" stop-color="#000" stop-opacity="0.34"/></radialGradient>\
<filter id="bl{seed}" x="-40%" y="-40%" width="180%" height="180%">\
<feGaussianBlur stdDeviation="{max(6, min(w, h) * 0.05):.1f}"/></filter>\
<filter id="bs{seed}" x="-40%" y="-40%" width="180%" height="180%">\
<feGaussianBlur stdDeviation="{max(3, min(w, h) * 0.018):.1f}"/></filter>\
<filter id="gr{seed}" x="0" y="0" width="100%" height="100%">\
<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="{seed}"/>\
<feColorMatrix type="saturate" values="0"/></filter>\
<clipPath id="cp{seed}"><rect width="{w}" height="{h}"/></clipPath>\
</defs><g clip-path="url(#cp{seed})">\
<rect width="{w}" height="{h}" fill="{ground}"/>"""


def finish(w, h, seed, opacity=0.13):
    """Vignette + film grain, then close."""
    return (
        f'<rect width="{w}" height="{h}" fill="url(#gV{seed})"/>'
        f'<rect width="{w}" height="{h}" filter="url(#gr{seed})" opacity="{opacity}" '
        f'style="mix-blend-mode:multiply"/></g></svg>'
    )


def glow(cx, cy, r, color, seed, opacity=0.5):
    return (
        f'<circle cx="{cx:.0f}" cy="{cy:.0f}" r="{r:.0f}" fill="{color}" '
        f'opacity="{opacity}" filter="url(#bl{seed})"/>'
    )


def shadow(cx, cy, rx, ry, seed, opacity=0.3):
    return (
        f'<ellipse cx="{cx:.0f}" cy="{cy:.0f}" rx="{rx:.0f}" ry="{ry:.0f}" '
        f'fill="#000" opacity="{opacity}" filter="url(#bs{seed})"/>'
    )


# --- composition archetypes ----------------------------------------------
def art_character(w, h, rnd, seed, ground, ink, cols, light):
    """A sculpted creature — an art object, not a sticker."""
    s = []
    cx, cy = w * 0.5, h * 0.53
    r = min(w, h) * 0.29
    s.append(glow(cx, cy - r * 0.2, r * 1.35, cols[1], seed, 0.22))
    s.append(shadow(cx, cy + r * 1.06, r * 0.92, r * 0.14, seed, 0.28))
    # ears
    for sgn in (-1, 1):
        ex, ey = cx + sgn * r * 0.66, cy - r * 0.74
        s.append(
            f'<ellipse cx="{ex:.0f}" cy="{ey:.0f}" rx="{r*0.27:.0f}" ry="{r*0.38:.0f}" '
            f'fill="url(#gB{seed})" transform="rotate({sgn*20} {ex:.0f} {ey:.0f})"/>'
        )
    s.append(f'<circle cx="{cx:.0f}" cy="{cy:.0f}" r="{r:.0f}" fill="url(#gB{seed})"/>')
    # form light
    s.append(
        f'<ellipse cx="{cx - r*0.28:.0f}" cy="{cy - r*0.34:.0f}" rx="{r*0.52:.0f}" '
        f'ry="{r*0.42:.0f}" fill="{light}" opacity="0.22" filter="url(#bs{seed})"/>'
    )
    # eyes — narrow, calm, no cartoon cheeks
    for sgn in (-1, 1):
        ex = cx + sgn * r * 0.32
        s.append(
            f'<ellipse cx="{ex:.0f}" cy="{cy - r*0.06:.0f}" rx="{r*0.075:.0f}" '
            f'ry="{r*0.145:.0f}" fill="{ink}" opacity="0.92"/>'
        )
    # a single considered accent
    s.append(
        f'<path d="M{cx - r*0.14:.0f} {cy + r*0.42:.0f} h {r*0.28:.0f}" stroke="{ink}" '
        f'stroke-width="{max(2, r*0.045):.0f}" opacity="0.5" stroke-linecap="round"/>'
    )
    s.append(f'<rect width="{w}" height="{h}" fill="url(#gR{seed})" opacity="0.22"/>')
    return s


def art_space(w, h, rnd, seed, ground, ink, cols, light):
    """One-point perspective interior with directional light."""
    s = []
    vx, vy = w * 0.52, h * 0.5
    s.append(f'<rect width="{w}" height="{h}" fill="url(#gA{seed})" opacity="0.28"/>')
    # floor
    s.append(
        f'<path d="M0 {h} L{w} {h} L{vx + w*0.2:.0f} {vy:.0f} L{vx - w*0.2:.0f} {vy:.0f} Z" '
        f'fill="{cols[0]}" opacity="0.26"/>'
    )
    # perspective structure
    for i in range(7):
        t = i / 6
        for x0 in (0, w):
            s.append(
                f'<path d="M{x0} {h*t:.0f} L{vx:.0f} {vy:.0f}" stroke="{ink}" '
                f'stroke-width="1" opacity="0.16" fill="none"/>'
            )
    # lit back wall
    bw, bh = w * 0.36, h * 0.34
    bx, by = vx - bw / 2, vy - bh * 0.55
    s.append(glow(vx, vy - bh * 0.3, bw * 0.7, cols[1], seed, 0.25))
    s.append(f'<rect x="{bx:.0f}" y="{by:.0f}" width="{bw:.0f}" height="{bh:.0f}" fill="url(#gC{seed})"/>')
    s.append(
        f'<rect x="{bx:.0f}" y="{by:.0f}" width="{bw:.0f}" height="{bh:.0f}" '
        f'fill="none" stroke="{ink}" stroke-width="1.5" opacity="0.4"/>'
    )
    # plinths
    px, pw, ph = w * 0.13, w * 0.13, h * 0.24
    s.append(shadow(px + pw / 2, h * 0.83, pw * 0.9, h * 0.018, seed, 0.24))
    s.append(f'<rect x="{px:.0f}" y="{h*0.59:.0f}" width="{pw:.0f}" height="{ph:.0f}" fill="{cols[2]}" opacity="0.9"/>')
    s.append(f'<circle cx="{px + pw/2:.0f}" cy="{h*0.545:.0f}" r="{w*0.055:.0f}" fill="{cols[0]}"/>')
    s.append(
        f'<rect x="{w*0.78:.0f}" y="{h*0.36:.0f}" width="{w*0.09:.0f}" height="{h*0.46:.0f}" '
        f'fill="{light}" opacity="0.5"/>'
    )
    s.append(f'<rect width="{w}" height="{h}" fill="url(#gR{seed})" opacity="0.28"/>')
    return s


def _portal(s, seed, ground, light, cx, floor_y, aw, ah, inner_fill):
    """One arched opening standing on floor_y, centred on cx."""
    ax, ay = cx - aw / 2, floor_y - ah
    r = aw / 2
    s.append(
        f'<path d="M{ax:.0f} {floor_y:.0f} L{ax:.0f} {ay + r:.0f} '
        f'A {r:.0f} {r:.0f} 0 0 1 {ax+aw:.0f} {ay + r:.0f} '
        f'L{ax+aw:.0f} {floor_y:.0f} Z" fill="{ground}"/>'
    )
    inset = aw * 0.15
    ri = r - inset
    s.append(
        f'<path d="M{ax+inset:.0f} {floor_y:.0f} L{ax+inset:.0f} {ay + r:.0f} '
        f'A {ri:.0f} {ri:.0f} 0 0 1 {ax+aw-inset:.0f} {ay + r:.0f} '
        f'L{ax+aw-inset:.0f} {floor_y:.0f} Z" fill="{inner_fill}"/>'
    )
    # depth inside the opening
    s.append(
        f'<rect x="{ax+inset*2.1:.0f}" y="{floor_y - ah*0.4:.0f}" width="{aw - inset*4.2:.0f}" '
        f'height="{ah*0.4:.0f}" fill="{light}" opacity="0.2"/>'
    )


def art_arch(w, h, rnd, seed, ground, ink, cols, light):
    """Portal facade — the pop-up as an event you walk into.
    Wide crops become a three-bay elevation so the banner still has rhythm."""
    s = [f'<rect width="{w}" height="{h}" fill="url(#gB{seed})"/>']
    s.append(f'<rect width="{w}" height="{h}" fill="url(#gA{seed})" opacity="0.25"/>')
    floor_y = h * 0.76
    s.append(f'<rect y="{floor_y:.0f}" width="{w}" height="{h - floor_y:.0f}" fill="{ground}"/>')
    wide = w / h > 1.6

    if wide:
        bays = [(0.5, 0.2, 0.62), (0.19, 0.13, 0.42), (0.81, 0.13, 0.42)]
    else:
        bays = [(0.5, 0.44, 0.6)]

    for cxf, awf, ahf in bays:
        aw, ah = w * awf, h * ahf
        s.append(glow(w * cxf, floor_y - ah * 0.45, aw * 0.6, light, seed, 0.22))
        _portal(s, seed, ground, light, w * cxf, floor_y, aw, ah, f"url(#gC{seed})")

    # flanking totems
    for sgn in (-1, 1):
        cx = w * 0.5 + sgn * w * (0.44 if wide else 0.35)
        rad = min(w, h) * 0.062
        s.append(shadow(cx, floor_y + h * 0.02, rad * 0.9, h * 0.012, seed, 0.28))
        s.append(
            f'<rect x="{cx - rad*0.19:.0f}" y="{h*0.3:.0f}" width="{rad*0.38:.0f}" '
            f'height="{floor_y - h*0.3:.0f}" fill="{cols[2]}" opacity="0.85"/>'
        )
        s.append(f'<circle cx="{cx:.0f}" cy="{h*0.3:.0f}" r="{rad:.0f}" fill="{cols[1]}"/>')
        s.append(f'<circle cx="{cx - rad*0.31:.0f}" cy="{h*0.27:.0f}" r="{rad*0.31:.0f}" fill="{light}" opacity="0.4"/>')

    # ground markings
    n = 16 if wide else 10
    for i in range(n):
        s.append(
            f'<circle cx="{w*(0.04 + i*(0.92/(n-1))):.0f}" cy="{floor_y + h*0.13:.0f}" '
            f'r="{min(w, h)*0.009:.0f}" fill="{ink}" opacity="0.2"/>'
        )
    s.append(f'<rect width="{w}" height="{h}" fill="url(#gR{seed})" opacity="0.22"/>')
    return s


def _one_tree(s, w, h, rnd, seed, ink, cols, light, bx, base_y, scale, lights=18):
    """Draw a single conic landmark centred on bx with its base at base_y."""
    unit = h * scale
    tiers = 5
    tier_h = unit * 0.19
    s.append(shadow(bx, base_y + unit * 0.07, unit * 0.34, unit * 0.028, seed, 0.3))
    for i in range(tiers):
        half = unit * (0.34 - 0.058 * i)
        top = base_y - tier_h * (1.15 + i)
        bot = base_y - tier_h * i
        fill = f"url(#gB{seed})" if i % 2 else f"url(#gC{seed})"
        s.append(
            f'<path d="M{bx:.0f} {top:.0f} L{bx+half:.0f} {bot:.0f} L{bx-half:.0f} {bot:.0f} Z" '
            f'fill="{fill}" opacity="{0.96 - i*0.04:.2f}"/>'
        )
        s.append(
            f'<path d="M{bx:.0f} {top:.0f} L{bx+half:.0f} {bot:.0f} L{bx-half:.0f} {bot:.0f} Z" '
            f'fill="none" stroke="{light}" stroke-width="1" opacity="0.16"/>'
        )
    s.append(
        f'<rect x="{bx - unit*0.025:.0f}" y="{base_y:.0f}" width="{unit*0.05:.0f}" '
        f'height="{unit*0.09:.0f}" fill="{ink}" opacity="0.5"/>'
    )
    crown_y = base_y - tier_h * (1.15 + tiers - 1)
    s.append(glow(bx, crown_y, unit * 0.1, cols[1], seed, 0.45))
    s.append(f'<circle cx="{bx:.0f}" cy="{crown_y:.0f}" r="{unit*0.03:.0f}" fill="{light}"/>')
    for _ in range(lights):
        a = rnd.random() * math.tau
        rr = rnd.random() ** 0.55
        px = bx + math.cos(a) * unit * 0.3 * rr
        py = base_y - unit * 0.06 - rr * tier_h * 4.4
        rad = unit * rnd.uniform(0.006, 0.014)
        s.append(f'<circle cx="{px:.0f}" cy="{py:.0f}" r="{rad*2.1:.1f}" fill="{cols[1]}" opacity="0.22" filter="url(#bs{seed})"/>')
        s.append(f'<circle cx="{px:.0f}" cy="{py:.0f}" r="{rad:.1f}" fill="{light}" opacity="{rnd.uniform(0.65,1):.2f}"/>')


def art_tree(w, h, rnd, seed, ground, ink, cols, light):
    """Seasonal landmark — luxury holiday, not a christmas shop.
    Wide crops become a lit landscape of several trees so the composition
    still reads when the frame is 21:9."""
    s = []
    wide = w / h > 1.45
    floor = h * (0.86 if wide else 0.85)
    s.append(glow(w * 0.5, h * (0.5 if wide else 0.45), min(w, h) * 0.55, cols[1], seed, 0.22))
    s.append(f'<rect y="{floor:.0f}" width="{w}" height="{h - floor:.0f}" fill="{ink}" opacity="0.07"/>')

    if wide:
        # hero tree slightly off-centre, flanked by smaller ones
        for bx_f, sc, lights in ((0.2, 0.34, 8), (0.81, 0.29, 7), (0.5, 0.66, 18)):
            _one_tree(s, w, h, rnd, seed, ink, cols, light, w * bx_f, floor, sc, lights)
    else:
        _one_tree(s, w, h, rnd, seed, ink, cols, light, w * 0.5, floor, 0.62, 20)
    return s


def art_object(w, h, rnd, seed, ground, ink, cols, light):
    """Sculptural object — mass, weight, cast light."""
    s = [f'<rect width="{w}" height="{h}" fill="url(#gA{seed})" opacity="0.6"/>']
    s.append(f'<rect y="{h*0.66:.0f}" width="{w}" height="{h*0.34:.0f}" fill="{cols[0]}" opacity="0.14"/>')
    s.append(f'<path d="M0 {h*0.66:.0f} H{w}" stroke="{ink}" stroke-width="1" opacity="0.18"/>')

    cx = w * 0.5
    y = h * 0.8
    s.append(shadow(cx, y + h * 0.012, w * 0.24, h * 0.022, seed, 0.34))
    sizes = [0.185, 0.14, 0.1]
    for i, sz in enumerate(sizes):
        rr = min(w, h) * sz
        fill = f"url(#gB{seed})" if i % 2 == 0 else f"url(#gC{seed})"
        if i % 2 == 0:
            s.append(f'<circle cx="{cx:.0f}" cy="{y - rr:.0f}" r="{rr:.0f}" fill="{fill}"/>')
            s.append(
                f'<ellipse cx="{cx - rr*0.34:.0f}" cy="{y - rr*1.32:.0f}" rx="{rr*0.42:.0f}" '
                f'ry="{rr*0.3:.0f}" fill="{light}" opacity="0.22" filter="url(#bs{seed})"/>'
            )
        else:
            rot = rnd.uniform(-12, 12)
            s.append(
                f'<rect x="{cx-rr:.0f}" y="{y - rr*2:.0f}" width="{rr*2:.0f}" height="{rr*2:.0f}" '
                f'fill="{fill}" transform="rotate({rot:.0f} {cx:.0f} {y-rr:.0f})"/>'
            )
        y -= rr * 2 + h * 0.008
    s.append(glow(cx, h * 0.34, w * 0.28, light, seed, 0.2))
    s.append(f'<rect width="{w}" height="{h}" fill="url(#gR{seed})" opacity="0.25"/>')
    return s


def art_grid(w, h, rnd, seed, ground, ink, cols, light):
    """Graphic system board — a brand language laid out."""
    s = []
    cols_n = 4
    rows_n = max(3, round(4 * h / w))
    cw, ch = w / cols_n, h / rows_n
    # A brand board should read as a dense system, not a sparse checkerboard —
    # most cells carry a mark, and every third one is a full colour field.
    for r in range(rows_n):
        for c in range(cols_n):
            roll = rnd.random()
            x, y = c * cw, r * ch
            fill = rnd.choice([cols[0], cols[1], cols[2], cols[2], f"url(#gB{seed})", f"url(#gC{seed})"])
            if roll < 0.34:
                s.append(f'<rect x="{x:.0f}" y="{y:.0f}" width="{cw:.0f}" height="{ch:.0f}" fill="{fill}"/>')
            elif roll < 0.54:
                s.append(f'<circle cx="{x+cw/2:.0f}" cy="{y+ch/2:.0f}" r="{min(cw,ch)*0.42:.0f}" fill="{fill}"/>')
            elif roll < 0.7:
                q = rnd.choice([(0, 0, 1, 1), (1, 0, 0, 1)])
                s.append(
                    f'<path d="M{x + cw*q[0]:.0f} {y + ch*q[1]:.0f} A {cw:.0f} {ch:.0f} 0 0 1 '
                    f'{x + cw*q[2]:.0f} {y + ch*q[3]:.0f} L{x + cw*q[0]:.0f} {y + ch*q[3]:.0f} Z" fill="{fill}"/>'
                )
            elif roll < 0.86:
                s.append(
                    f'<rect x="{x + cw*0.5 - cw*0.07:.0f}" y="{y + ch*0.14:.0f}" width="{cw*0.14:.0f}" '
                    f'height="{ch*0.72:.0f}" fill="{fill}"/>'
                )
    # fine registration grid on top
    for c in range(1, cols_n):
        s.append(f'<path d="M{c*cw:.0f} 0 V{h}" stroke="{ink}" stroke-width="0.75" opacity="0.12"/>')
    for r in range(1, rows_n):
        s.append(f'<path d="M0 {r*ch:.0f} H{w}" stroke="{ink}" stroke-width="0.75" opacity="0.12"/>')
    s.append(f'<rect width="{w}" height="{h}" fill="url(#gR{seed})" opacity="0.2"/>')
    return s


def art_event(w, h, rnd, seed, ground, ink, cols, light):
    """Stage / exhibition — beams, horizon, atmosphere."""
    s = []
    horizon = h * 0.72
    s.append(glow(w * 0.5, horizon, w * 0.34, cols[1], seed, 0.3))
    for i in range(6):
        x0 = w * (0.12 + i * 0.15)
        spread = w * 0.05
        s.append(
            f'<path d="M{x0:.0f} 0 L{x0 + spread:.0f} 0 L{x0 + spread*3.4:.0f} {horizon:.0f} '
            f'L{x0 - spread*1.8:.0f} {horizon:.0f} Z" fill="{light}" '
            f'opacity="{rnd.uniform(0.07,0.15):.2f}"/>'
        )
    s.append(f'<rect y="{horizon:.0f}" width="{w}" height="{h-horizon:.0f}" fill="{cols[0]}"/>')
    s.append(f'<circle cx="{w*0.5:.0f}" cy="{horizon:.0f}" r="{w*0.15:.0f}" fill="{light}" opacity="0.92"/>')
    s.append(f'<path d="M0 {horizon:.0f} H{w}" stroke="{ink}" stroke-width="1.5" opacity="0.35"/>')
    # audience silhouettes
    for i in range(26):
        bw = w * 0.022
        bx = w * (i / 26) + rnd.uniform(-w * 0.006, w * 0.006)
        bh = h * rnd.uniform(0.035, 0.085)
        s.append(f'<rect x="{bx:.0f}" y="{horizon + h*0.03:.0f}" width="{bw:.0f}" height="{bh:.0f}" fill="{ink}" opacity="0.2"/>')
    s.append(f'<rect width="{w}" height="{h}" fill="url(#gR{seed})" opacity="0.18"/>')
    return s


def art_type(w, h, rnd, seed, ground, ink, cols, light):
    """Typographic poster — campaign / concept work."""
    s = [f'<rect width="{w}" height="{h}" fill="url(#gB{seed})"/>']
    s.append(glow(w * 0.72, h * 0.22, w * 0.3, light, seed, 0.4))
    s.append(f'<circle cx="{w*0.74:.0f}" cy="{h*0.24:.0f}" r="{w*0.15:.0f}" fill="{cols[1]}"/>')

    band_h = h * 0.2
    band_y = h * 0.46
    s.append(f'<rect y="{band_y:.0f}" width="{w}" height="{band_h:.0f}" fill="{ground}"/>')
    fs = band_h * 0.72
    s.append(
        f'<text x="{w*0.055:.0f}" y="{band_y + band_h*0.5 + fs*0.36:.0f}" fill="{ink}" '
        f'font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="{fs:.0f}" '
        f'font-weight="700" letter-spacing="{-fs*0.045:.1f}">CERTO</text>'
    )
    s.append(f'<rect x="{w*0.055:.0f}" y="{h*0.74:.0f}" width="{w*0.3:.0f}" height="{h*0.014:.0f}" fill="{ground}" opacity="0.85"/>')
    s.append(f'<rect x="{w*0.055:.0f}" y="{h*0.79:.0f}" width="{w*0.19:.0f}" height="{h*0.014:.0f}" fill="{ground}" opacity="0.55"/>')
    s.append(f'<circle cx="{w*0.86:.0f}" cy="{h*0.84:.0f}" r="{w*0.05:.0f}" fill="{cols[2]}"/>')
    s.append(f'<rect width="{w}" height="{h}" fill="url(#gR{seed})" opacity="0.16"/>')
    return s


ARCHETYPES = {
    "character": art_character,
    "space": art_space,
    "arch": art_arch,
    "tree": art_tree,
    "object": art_object,
    "grid": art_grid,
    "event": art_event,
    "type": art_type,
}

# slug, archetype, palette, width, height
PIECES = [
    # hero collage
    ("hero-popup",      "arch",      "ember",    1200, 1500),
    ("hero-character",  "character", "sun",       900,  900),
    ("hero-tree",       "tree",      "forest",    900, 1350),
    ("hero-space",      "space",     "bone",     1400,  900),
    ("hero-object",     "object",    "cobalt",    900,  900),
    ("hero-exhibition", "event",     "ink",      1600,  900),
    # discipline previews (WHAT WE CREATE hover)
    ("d-character",     "character", "ember",     900, 1100),
    ("d-popup",         "arch",      "cobalt",    900, 1100),
    ("d-space",         "space",     "steel",     900, 1100),
    ("d-seasonal",      "tree",      "burgundy",  900, 1100),
    ("d-installation",  "object",    "clay",      900, 1100),
    ("d-branding",      "grid",      "plum",      900, 1100),
    ("d-event",         "event",     "ink",       900, 1100),
    ("d-experience",    "type",      "sun",       900, 1100),
    # selected works
    ("w-01",            "arch",      "ember",    1600, 1100),
    ("w-02",            "character", "cobalt",    900, 1300),
    ("w-03",            "tree",      "forest",    900, 1200),
    ("w-04",            "object",    "clay",      900,  900),
    ("w-05",            "grid",      "cobalt",    900,  900),
    ("w-06",            "space",     "bone",     2100,  900),
    ("w-07",            "event",     "ink",      1200, 1000),
    ("w-08",            "type",      "sun",       900, 1200),
    ("w-09",            "arch",      "steel",    1200,  900),
    ("w-10",            "character", "plum",      900,  900),
    ("w-11",            "tree",      "burgundy", 1600, 1000),
    ("w-12",            "object",    "ink",       900, 1250),
    # section features
    ("f-popup",         "arch",      "ember",    2100,  900),
    ("f-seasonal",      "tree",      "burgundy", 2100,  900),
    ("f-seasonal-2",    "tree",      "forest",    900, 1200),
    ("f-seasonal-3",    "object",    "burgundy",  900, 1200),
    ("f-about",         "grid",      "bone",     1050, 1400),
    # character journey: character -> object -> space -> experience
    ("j-character",     "character", "ember",    1000,  800),
    ("j-object",        "object",    "sun",      1000,  800),
    ("j-space",         "space",     "cobalt",   1000,  800),
    ("j-experience",    "event",     "ink",      1000,  800),
    # process: sketch -> 3d -> production -> installation -> experience
    ("p-01",            "grid",      "bone",      800,  600),
    ("p-02",            "object",    "steel",     800,  600),
    ("p-03",            "space",     "cobalt",    800,  600),
    ("p-04",            "arch",      "ember",     800,  600),
    ("p-05",            "event",     "ink",       800,  600),
    ("p-06",            "tree",      "forest",    800,  600),
]


def build(slug, kind, palette, w, h):
    seed = zlib.crc32(slug.encode()) % 9999  # stable across interpreter runs
    rnd = random.Random(slug)
    ground, ink, cols, light = PALETTES[palette]
    parts = [head(w, h, seed, ground, cols, light)]
    parts += ARCHETYPES[kind](w, h, rnd, seed, ground, ink, cols, light)
    parts.append(finish(w, h, seed))
    return "".join(parts)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for slug, kind, palette, w, h in PIECES:
        (OUT / f"{slug}.svg").write_text(build(slug, kind, palette, w, h), encoding="utf-8")
    print(f"wrote {len(PIECES)} artworks to {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
