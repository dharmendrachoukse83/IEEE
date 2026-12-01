#!/usr/bin/env python3
"""Makes favicon.ico and the 1200x630 social-sharing image (assets/img/og-image.jpg).
Needs Pillow and the Manrope / Inter variable fonts (TTF, from Google Fonts, OFL):
    python3 tools/make_images.py path/to/Manrope[wght].ttf path/to/Inter[opsz,wght].ttf
Re-run it if the dates or wording change (edit the text below)."""
import os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "assets", "img")
MANROPE, INTER = sys.argv[1], sys.argv[2]

TITLE = "ETIESF-2027"
LINES = ["International Conference on Emerging Technologies and", "Innovations in Engineering for a Sustainable Future"]
META = "23–24 September 2027  ·  SKITM, Indore, India  ·  Hybrid"
SPONSOR = "Technically Sponsored by"
SECTION = "Madhya Pradesh Section"

def font(path, size, wght):
    f = ImageFont.truetype(path, size)
    try: f.set_variation_by_axes([wght] if "Manrope" in path else [14 if size < 30 else 32, wght])
    except Exception: pass
    return f

# ---- favicon.ico (16/32/48) from the existing PNG icon ----
fav = Image.open(os.path.join(IMG, "favicon.png")).convert("RGBA")
fav.save(os.path.join(ROOT, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])

# ---- social image ----
W, H = 1200, 630
im = Image.new("RGB", (W, H), (246, 248, 255))
photo = Image.open(os.path.join(IMG, "skitm-campus-960.jpg")).convert("RGB")
pw = 520; ph = H; scale = max(pw / photo.width, ph / photo.height)
photo = photo.resize((int(photo.width * scale) + 1, int(photo.height * scale) + 1), Image.LANCZOS)
left = (photo.width - pw) // 2; photo = photo.crop((left, 0, left + pw, ph))
im.paste(photo, (W - pw, 0))
# fade from the text panel into the photo
fade = Image.new("L", (W, H), 0); fd = ImageDraw.Draw(fade)
for x in range(W - pw, W - pw + 260):
    fd.line([(x, 0), (x, H)], fill=int(255 * (1 - (x - (W - pw)) / 260) ** 1.6))
for x in range(0, W - pw): fd.line([(x, 0), (x, H)], fill=255)
panel = Image.new("RGB", (W, H), (246, 248, 255))
glow = Image.new("RGB", (W, H), (246, 248, 255)); gd = ImageDraw.Draw(glow)
gd.ellipse((-200, 380, 500, 900), fill=(214, 244, 250)); gd.ellipse((300, -300, 900, 250), fill=(226, 234, 255))
glow = glow.filter(ImageFilter.GaussianBlur(90)); panel.paste(glow)
im = Image.composite(panel, im, fade)
d = ImageDraw.Draw(im)
# accent bar
for x in range(0, W):
    t = x / W; c = (int(31 + (34 - 31) * t), int(91 + (211 - 91) * t), int(255 + (238 - 255) * t))
    d.line([(x, 0), (x, 8)], fill=c)
logo = Image.open(os.path.join(IMG, "skitm-logo.png")).convert("RGBA"); logo = logo.resize((int(logo.width * 84 / logo.height), 84), Image.LANCZOS)
im.paste(logo, (64, 52), logo)
d.text((64, 176), TITLE, font=font(MANROPE, 92, 800), fill=(11, 21, 48))
y = 296
for ln in LINES:
    d.text((64, y), ln, font=font(MANROPE, 29, 700), fill=(36, 48, 79)); y += 42
d.text((64, y + 22), META, font=font(INTER, 24, 600), fill=(26, 79, 230))
# sponsor chip
cy = 510
d.rounded_rectangle((64, cy, 64 + 520, cy + 76), radius=16, fill=(255, 255, 255), outline=(220, 230, 250), width=2)
d.text((88, cy + 14), SPONSOR, font=font(INTER, 17, 500), fill=(74, 88, 120))
d.text((88, cy + 40), SECTION, font=font(INTER, 20, 600), fill=(11, 21, 48))
ieee = Image.open(os.path.join(IMG, "ieee-logo.png")).convert("RGBA"); ieee = ieee.resize((int(ieee.width * 46 / ieee.height), 46), Image.LANCZOS)
im.paste(ieee, (64 + 520 - ieee.width - 22, cy + 15), ieee)
im.save(os.path.join(IMG, "og-image.jpg"), quality=86, optimize=True, progressive=True)
print("favicon.ico and assets/img/og-image.jpg written")
