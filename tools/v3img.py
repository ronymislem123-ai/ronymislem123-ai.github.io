"""Bilder und Videos für das Design „Nacht & Papier“ aufbereiten.

Aufruf:  python3 tools/v3img.py <Quellordner>          echte Dateien (PNG/MP4 von Higgsfield)
         python3 tools/v3img.py --platzhalter          Platzhalter zum Testen des Layouts

Die Quelldateien werden über die Auftragskennung im Dateinamen zugeordnet (siehe MAP).
Ausgabe: src/static/assets/img/v3/<name>-<breite>.avif|webp und src/static/assets/media/<name>-<breite>.mp4
"""
import math
import re
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "src/static/assets/img/v3"
MEDIA = ROOT / "src/static/assets/media"

# Kennung (Anfang der Higgsfield-Auftragsnummer) -> Name, Seitenverhältnis, Breiten
MAP = {
    "eddfba86": ("hero", 16 / 9, (960, 1600, 2400)),
    "3f8c9795": ("hero-m", 3 / 4, (600, 900, 1200)),
    "8fdef7d1": ("websites", 3 / 2, (640, 1100)),
    "8a5bdc73": ("shops", 3 / 2, (640, 1100)),
    "097f9449": ("webapps", 3 / 2, (640, 1100)),
    "c203815a": ("sichtbarkeit", 3 / 2, (640, 1100)),
    "366cc709": ("betreuung", 3 / 2, (640, 1100)),
    "1caec452": ("tuer", 16 / 9, (960, 1600)),
    "8f3ff8ba": ("weg", 21 / 9, (1200, 2000)),
    "7c693497": ("buch", 4 / 5, (600, 1000)),
    "ced5587d": ("buehne", 16 / 9, (960, 1600)),
    "94793293": ("stufen", 16 / 9, (960, 1600)),
}
VIDEOS = {"50857d3b": "hero", "af84fddb": "tuer"}


def save(im, name, widths):
    IMG.mkdir(parents=True, exist_ok=True)
    for w in widths:
        h = round(w * im.height / im.width)
        r = im.resize((w, h), Image.LANCZOS)
        r.save(IMG / f"{name}-{w}.avif", quality=52, speed=6)
        r.save(IMG / f"{name}-{w}.webp", quality=74, method=6)


def fit(im, ratio):
    """Auf das Ziel-Seitenverhältnis zuschneiden (mittig)."""
    w, h = im.size
    if abs(w / h - ratio) < 0.01:
        return im
    if w / h > ratio:
        nw = round(h * ratio)
        x = (w - nw) // 2
        return im.crop((x, 0, x + nw, h))
    nh = round(w / ratio)
    y = (h - nh) // 2
    return im.crop((0, y, w, y + nh))


def placeholder(ratio, seed):
    """Dunkle Bühne mit leuchtendem Band – nur zum Testen von Layout und Ladezeit."""
    W = 2400
    H = round(W / ratio)
    im = Image.new("RGB", (W, H), (10, 15, 30))
    d = ImageDraw.Draw(im)
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(10 + 8 * t), int(15 + 10 * t), int(30 + 30 * (1 - t))))
    glow = Image.new("RGB", (W, H), (0, 0, 0))
    g = ImageDraw.Draw(glow)
    pts = []
    for i in range(200):
        t = i / 199
        x = W * (0.35 + 0.55 * t)
        y = H * (0.75 - 0.5 * math.sin(math.pi * t) + 0.05 * math.sin(seed + 6 * t))
        pts.append((x, y))
    for i in range(len(pts) - 1):
        t = i / len(pts)
        col = (int(61 + 194 * t), int(91 + 16 * t), int(255 - 194 * t))
        g.line([pts[i], pts[i + 1]], fill=col, width=int(W * 0.012))
    glow = glow.filter(ImageFilter.GaussianBlur(W * 0.01))
    im = Image.blend(im, Image.eval(glow, lambda v: v), 0.0)
    im.paste(glow, (0, 0), glow.convert("L"))
    return im


def video(src, name):
    MEDIA.mkdir(parents=True, exist_ok=True)
    for w, crf in ((1280, 27), (854, 29)):
        out = MEDIA / f"{name}-{w}.mp4"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-an", "-c:v", "libx264", "-preset", "veryfast",
                        "-crf", str(crf), "-vf", f"scale={w}:-2,fps=30", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)], check=True)
        print(f"  {out.name}: {out.stat().st_size // 1024} KB")


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    if sys.argv[1] == "--platzhalter":
        for i, (name, ratio, widths) in enumerate(MAP.values()):
            save(placeholder(ratio, i), name, widths)
        (IMG / "PLATZHALTER").write_text("Platzhalter – vor der Veröffentlichung durch echte Bilder ersetzen.\n")
        print("Platzhalter erzeugt.")
        return
    src = Path(sys.argv[1])
    files = [p for p in src.rglob("*") if p.is_file()]
    found = set()
    for p in files:
        m = re.search(r"([0-9a-f]{8})-[0-9a-f]{4}-", p.name)
        if not m:
            continue
        key = m.group(1)
        if key in MAP and p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"):
            name, ratio, widths = MAP[key]
            save(fit(Image.open(p).convert("RGB"), ratio), name, widths)
            found.add(key)
            print(f"Bild {name} ← {p.name}")
        elif key in VIDEOS and p.suffix.lower() in (".mp4", ".mov", ".webm"):
            print(f"Video {VIDEOS[key]} ← {p.name}")
            video(p, VIDEOS[key])
            found.add(key)
    missing = [MAP.get(k, (VIDEOS.get(k),))[0] for k in list(MAP) + list(VIDEOS) if k not in found]
    if not missing:
        (IMG / "PLATZHALTER").unlink(missing_ok=True)
    print("Fehlt noch:", ", ".join(missing) if missing else "nichts")


if __name__ == "__main__":
    main()
