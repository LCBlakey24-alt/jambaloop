"""Jambaloop's illustrated party welcome, rendered with the existing film kit.

All art, typefaces, game performances and branding are existing project assets.
The film deliberately contains no live room code, scannable QR or baked captions.
Run scripts/build-welcome-film.py to export the finished movie and captions.
"""

from bisect import bisect_right
from functools import lru_cache
from math import sin, cos, pi
from pathlib import Path
import sys

from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts/show-films"))
import trivia
import action
import party
from filmkit import art, ease

W, H = 1280, 720
FPS = 24
DURATION = 59.0
NAVY = "#101226"
SURFACE = "#19243d"
WHITE = "#f7f8ff"
CREAM = "#fff2d7"
TEAL = "#26dfb8"
GOLD = "#ffd269"
MUTED = "#b4c4de"
PINK = "#ff8daf"

# Seconds match the existing recorded welcome, including its unhurried final handover.
CUTS = [0.0, 5.85, 11.7, 16.3, 22.89, 32.67, 39.19, 46.81, 51.7]


def clamp(x, lo=0.0, hi=1.0):
    return max(lo, min(hi, x))


def tween(s, begin, end):
    return ease((s - begin) / max(0.001, end - begin))


@lru_cache(maxsize=192)
def face(name, size, bold=True):
    f = ImageFont.truetype(str(ROOT / "public/fonts" / (name + ".woff2")), round(size))
    try:
        axes = f.get_variation_axes()
        values = [700 if a["name"] == b"Weight" and bold else a["default"] for a in axes]
        f.set_variation_by_axes(values)
    except (OSError, AttributeError):
        pass
    return f


def txt(im, xy, words, size=48, fill=WHITE, width=None, anchor="lm", font="spacegrotesk", stroke=0):
    d = ImageDraw.Draw(im)
    f = face(font, size)
    if width:
        n = d.textlength(words, font=f)
        if n > width:
            f = face(font, max(12, int(size * width / n)))
    d.text(tuple(round(v) for v in xy), words, font=f, fill=fill, anchor=anchor,
           stroke_width=stroke, stroke_fill=NAVY)


@lru_cache(maxsize=64)
def logo(width):
    im = Image.open(ROOT / "public/branding/jambaloop-logo-white.webp").convert("RGBA")
    return im.resize((width, round(im.height * width / im.width)), Image.Resampling.LANCZOS)


@lru_cache(maxsize=32)
def icon(width):
    im = Image.open(ROOT / "public/branding/jambaloop-icon.png").convert("RGBA")
    return im.resize((width, width), Image.Resampling.LANCZOS)


def paste(im, sprite, xy, alpha=1.0):
    if alpha < 1:
        sprite = sprite.copy()
        sprite.putalpha(sprite.getchannel("A").point(lambda x: round(x * alpha)))
    im.paste(sprite, tuple(round(p) for p in xy), sprite if sprite.mode == "RGBA" else None)


@lru_cache(maxsize=24)
def gradient(direction="left", strength=240):
    a = Image.new("L", (W, 1) if direction == "left" else (1, H))
    if direction == "left":
        a.putdata([round(strength * (1 - ease((x - 150) / 1030))) for x in range(W)])
    else:
        a.putdata([round(strength * ease((y - 505) / 215)) for y in range(H)])
    shade = Image.new("RGBA", (W, H), NAVY)
    shade.putalpha(a.resize((W, H)))
    return shade


def stage(t, mode="classic", plate=0, dark=.35):
    im = trivia.base(mode, plate, .5 + .5 * sin(t * .055), t)
    if dark:
        im = Image.blend(im.convert("RGB"), Image.new("RGB", (W, H), NAVY), dark)
    shade = gradient("bottom", 220)
    im.paste(shade, (0, 0), shade)
    return im


def glints(im, t, count=7):
    d = ImageDraw.Draw(im)
    for j in range(count):
        x = 805 + (j * 149) % 395
        y = 95 + (j * 113) % 480
        r = 2 + 7 * max(0, sin(t * 1.7 + j * 2.1)) ** 8
        trivia.spark(d, x, y, r, GOLD if j % 2 else CREAM)


def pill(im, x, y, w, text, color=TEAL, size=26, bg=NAVY):
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((round(x), round(y), round(x + w), round(y + 43)), radius=21,
                        fill=bg, outline=color, width=2)
    txt(im, (x + w / 2, y + 21), text, size, color, w - 25, "mm", "dmsans")


def heading(im, label, s, sub=None):
    offset = 26 * (1 - tween(s, 0, .45))
    txt(im, (64, 83 + offset), label, 53, CREAM, 1135)
    d = ImageDraw.Draw(im)
    d.line((66, 123, 66 + round(150 * tween(s, .1, .7)), 123), fill=TEAL, width=4)
    if sub:
        txt(im, (64, 160 + offset), sub, 27, MUTED, 1120, font="dmsans")


@lru_cache(maxsize=48)
def rounded_mask(w, h, radius):
    m = Image.new("L", (w, h))
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), radius=radius, fill=255)
    return m


def screen(im, frame, box, radius=12):
    x, y, w, h = map(round, box)
    frame = frame.resize((w, h), Image.Resampling.LANCZOS)
    im.paste(frame, (x, y), rounded_mask(w, h, radius))


def television(im, frame, x, y, w=690):
    h = round(w * 9 / 16)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((x - 8, y + 5, x + w + 13, y + h + 40), 23, fill="#080b16")
    d.rounded_rectangle((x - 7, y - 9, x + w + 7, y + h + 25), 20,
                        fill="#243650", outline="#b5a36d", width=3)
    screen(im, frame, (x, y, w, h), 12)
    d = ImageDraw.Draw(im)
    cx = x + w / 2
    d.ellipse((cx - 3, y + h + 9, cx + 3, y + h + 15), fill=TEAL)
    d.polygon([(cx - 32, y + h + 26), (cx + 32, y + h + 26),
               (cx + 48, y + h + 59), (cx - 48, y + h + 59)], fill="#30425a")
    d.rounded_rectangle((cx - 102, y + h + 54, cx + 102, y + h + 66), 5,
                        fill="#a59b76")


def phone(im, x, y, w, h, content, angle=0, accent=TEAL):
    shell = Image.new("RGBA", (w + 22, h + 22))
    d = ImageDraw.Draw(shell)
    d.rounded_rectangle((7, 8, w + 17, h + 18), radius=31, fill="#080a15")
    d.rounded_rectangle((0, 0, w + 9, h + 9), radius=30,
                        fill="#26334d", outline=accent, width=3)
    content = content.resize((w - 17, h - 20), Image.Resampling.LANCZOS)
    shell.paste(content, (13, 13), rounded_mask(w - 17, h - 20, 22))
    d = ImageDraw.Draw(shell)
    d.rounded_rectangle((w / 2 - 27, 11, w / 2 + 35, 23), 6, fill="#0b0f21")
    d.rounded_rectangle((w / 2 - 23, h - 9, w / 2 + 30, h - 5), 2, fill="#aabdd4")
    if angle:
        shell = shell.rotate(angle, Image.Resampling.BICUBIC, expand=True)
    paste(im, shell, (x, y))


def answer_surface(p, w=260, h=420, question=False):
    im = Image.new("RGB", (w, h), NAVY)
    paste(im, logo(round(w * .76)), (round(w * .12), 36))
    txt(im, (w / 2, 110), "Your answer", 28, CREAM, w - 30, "mm")
    opts = ["Venus", "Mars", "Jupiter", "Saturn"]
    d = ImageDraw.Draw(im)
    for k, label in enumerate(opts):
        y = 155 + k * 51
        chosen = k == 1 and p > .54
        bg = TEAL if chosen else SURFACE
        d.rounded_rectangle((19, y, w - 19, y + 42), 9, fill=bg,
                            outline=TEAL if chosen else "#41516a", width=2)
        txt(im, (w / 2, y + 21), label, 25, NAVY if chosen else WHITE, w - 55, "mm")
    if p > .64:
        txt(im, (w / 2, 383), "LOCKED IN", 22, TEAL, w - 30, "mm")
    return im


@lru_cache(maxsize=6)
def thumbnail(mode, width=480):
    if mode == "classic":
        im = trivia.render("classic", 0, .8, 2)
    elif mode == "wheel":
        im = trivia.render("wheel", 0, .8, 2)
    elif mode in ("quizrace", "sketch", "potato"):
        im = action.render(mode, 0, .8, 2)
    elif mode == "bluff":
        im = party.render("bluff", 0, .8, 2)
    return im.resize((width, round(width * 9 / 16)), Image.Resampling.LANCZOS)


def game_frame(mode, p, t):
    if mode == "classic":
        return trivia.render("classic", 2, .08 + .82 * p, t)
    if mode == "quizrace":
        return action.render("quizrace", 4, .1 + .44 * p, t)
    if mode == "sketch":
        return action.render("sketch", 2, .03 + .97 * p, t)
    if mode == "bluff":
        return party.render("bluff", 3, .12 + .78 * p, t)
    if mode == "potato":
        return action.render("potato", 6, p, t)
    return trivia.render("wheel", 2, p, t)


def art_card(im, mode, x, y, w, angle=0, alpha=1):
    h = round(w * 9 / 16)
    layer = Image.new("RGBA", (w + 16, h + 16))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle((5, 6, w + 15, h + 15), 12, fill="#030916")
    d.rounded_rectangle((0, 0, w + 8, h + 8), 10, fill=GOLD)
    screen(layer, thumbnail(mode), (4, 4, w, h), 7)
    if angle:
        layer = layer.rotate(angle, Image.Resampling.BICUBIC, expand=True)
    paste(im, layer, (x, y), alpha)


def finger(im, x, y, p=1):
    """A simple illustrated pointer makes the phone action legible at TV distance."""
    d = ImageDraw.Draw(im)
    col, edge = "#f1c295", "#7c473a"
    d.rounded_rectangle((x - 8, y + 7, x + 31, y + 67), 16, fill=col, outline=edge, width=2)
    d.rounded_rectangle((x - 7, y - 28, x + 10, y + 34), 8, fill=col, outline=edge, width=2)
    d.rounded_rectangle((x + 6, y + 19, x + 24, y + 44), 8, fill=col)
    if p < 1:
        rr = 13 + 29 * p
        d.arc((x - rr, y - 25 - rr, x + rr, y - 25 + rr), 200, 340, fill=TEAL, width=3)


def arrow(im, start, end, t, color=TEAL):
    d = ImageDraw.Draw(im)
    x1, y1 = start; x2, y2 = end
    n = 15
    points = [(x1 + (x2 - x1) * k / n, y1 + (y2 - y1) * k / n - sin(pi*k/n)*24) for k in range(n+1)]
    d.line(points, fill="#638b95", width=3, joint="curve")
    for j in range(3):
        p = (t * .5 + j / 3) % 1
        x = x1 + (x2 - x1) * p
        y = y1 + (y2 - y1) * p - sin(pi * p) * 24
        d.ellipse((x-5, y-5, x+5, y+5), fill=color)


def intro(s):
    im = stage(s, dark=.12)
    sh = gradient("left", 250)
    im.paste(sh, (0, 0), sh)
    rise = 20 * (1 - tween(s, 0, .8))
    txt(im, (70, 192 + rise), "WELCOME TO GAME NIGHT", 35, GOLD, 720, font="dmsans")
    paste(im, logo(780), (60, 258 + rise), tween(s, 0, .6))
    d = ImageDraw.Draw(im)
    d.line((76, 465, 76 + round(620 * tween(s, .15, 1.25)), 465), fill=TEAL, width=4)
    if s >= 2.0:
        a = tween(s, 2, 2.4)
        pill(im, 75, 501 + 12 * (1-a), 156, "MAX", GOLD)
        if s >= 3.2:
            pill(im, 250, 501 + 12 * (1-tween(s, 3.2, 3.7)), 181, "POPPY", PINK)
        if s >= 4:
            txt(im, (455, 523), "Your hosts tonight", 27, CREAM, 430, font="dmsans")
    glints(im, s)
    return im


def devices(s):
    im = stage(s + 5.85, dark=.65)
    heading(im, "BIG SCREEN. LITTLE CONTROLLERS.", s)
    y = round(199 + 25 * (1 - tween(s, 0, .55)))
    frame = quiz_surface(clamp(s / 5.85))
    television(im, frame, 67, y, 660)
    arrow(im, (751, 340), (922, 375), s)
    surf = answer_surface(clamp(s / 5.85))
    phone(im, 936, round(210 + sin(s * 1.8)*4), 218, 353, surf, -4)
    pill(im, 218, 144, 358, "THE TV IS YOUR STAGE", GOLD, 24)
    pill(im, 907, 144, 291, "YOUR PHONE PLAYS", TEAL, 23)
    return im


def browser(s):
    im = stage(s + 11.7, dark=.46)
    sh = gradient("left", 215); im.paste(sh,(0,0),sh)
    heading(im, "EVERYONE CAN JOIN IN.", s)
    txt(im, (73, 270), "No app", 88, WHITE, 630)
    txt(im, (73, 370), "to download.", 88, TEAL, 635)
    txt(im, (77, 463), "Open Jambaloop in your phone’s browser.", 29, CREAM, 630, font="dmsans")
    surf = Image.new("RGB", (280, 450), NAVY)
    d = ImageDraw.Draw(surf)
    d.rounded_rectangle((18, 39, 262, 76), 17, fill="#34415b")
    txt(surf, (140, 58), "Jambaloop", 20, WHITE, 210, "mm", "dmsans")
    paste(surf, logo(225), (28, 110))
    txt(surf, (140, 211), "Join the party", 29, WHITE, 240, "mm")
    d.rounded_rectangle((25, 254, 255, 304), 10, fill=SURFACE, outline="#647089", width=2)
    txt(surf, (140, 279), "Room code", 23, MUTED, 204, "mm", "dmsans")
    d.rounded_rectangle((25, 323, 255, 375), 10, fill=TEAL)
    txt(surf, (140, 349), "JOIN PARTY", 23, NAVY, 207, "mm")
    phone(im, 840, round(161 - 10*tween(s, 0, .7) + sin(s*1.6)*3), 273, 439, surf, -3)
    if s > 2.1:
        p=tween(s,2.1,2.65)
        finger(im, 1024 - 65*p, 584 - 64*p, (s-2.1)%1)
    return im


def scan_brackets(d, x, y, w, color, length=32, thick=5):
    for xx, yy, dx, dy in [(x,y,1,1),(x+w,y,-1,1),(x,y+w,1,-1),(x+w,y+w,-1,-1)]:
        d.line((xx+dx*length,yy,xx,yy,xx,yy+dy*length),fill=color,width=thick,joint="curve")


def join(s):
    im = stage(s + 16.3, dark=.66)
    heading(im, "JOIN THE PARTY.", s)
    txt(im, (71, 229), "Scan the QR code", 57, CREAM, 610)
    txt(im, (75, 293), "or enter the room code.", 35, MUTED, 625, font="dmsans")
    # A clearly illustrative scanner; the website supplies the actual QR.
    surf = Image.new("RGB", (200, 292), NAVY)
    d = ImageDraw.Draw(surf)
    txt(surf,(100,63),"SCAN ON YOUR TV",17,CREAM,165,"mm","dmsans")
    scan_brackets(d, 34, 99, 132, TEAL, 20, 3)
    paste(surf, icon(81), (59, 123))
    scan_y = round(110 + (sin(s * 2.0)*.5+.5)*110)
    d.line((36,scan_y,164,scan_y),fill=TEAL,width=3)
    phone(im, 139, round(343+sin(s*1.8)*4), 162, 239, surf, 6)
    arrow(im, (360, 432), (783, 359), s)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((804, 184, 1124, 573), 26, fill=NAVY, outline=GOLD, width=3)
    # Reserved live overlay: QR x842,y224,w244,h244; code x804,y492,w320,h66.
    scan_brackets(d, 858, 239, 212, TEAL, 35, 5)
    paste(im, icon(133), (897, 278))
    txt(im, (964, 525), "ON YOUR TV", 27, CREAM, 270, "mm")
    pill(im, 381, 534, 320, "YOU’RE IN!", TEAL, 28)
    glints(im, s, 3)
    return im


def crown(im, x, y, size, s):
    d = ImageDraw.Draw(im)
    yy = y + sin(s*2)*3
    pts=[(x-size,yy+size*.55),(x-size*1.1,yy-size*.5),(x-size*.42,yy),
         (x,yy-size*.85),(x+size*.42,yy),(x+size*1.1,yy-size*.5),(x+size,yy+size*.55)]
    d.polygon(pts, fill=GOLD, outline="#c17d35")
    d.rounded_rectangle((x-size,yy+size*.42,x+size,yy+size*.7),5,fill="#e4a73f")
    for xx in [x-size*.62,x,x+size*.62]:
        d.ellipse((xx-4,yy+size*.48-4,xx+4,yy+size*.48+4),fill=PINK if xx==x else TEAL)


def captain(s):
    im=stage(s+22.89,dark=.67)
    heading(im, "CAPTAIN, PICK YOUR NEXT GAME.", s)
    games=["wheel","quizrace","sketch","potato"]
    seg=2.2
    p=clamp((s-.6)/seg,0,3)
    idx=min(3,int(p));u=p-idx
    # The TV follows the tile occupying the phone's centre, including the swipe.
    travel=idx+tween(u, .55, .88) if idx<3 else 3
    selected=min(3, int(travel+.5))
    active=games[selected]
    frame=thumbnail(active,480)
    television(im,frame,66,205,688)
    # A thumbnail carousel travels through the phone; the TV follows the selection.
    surf=Image.new("RGB",(250,405),NAVY)
    paste(surf,logo(201),(25,43))
    txt(surf,(125,119),"Choose a game",25,CREAM,215,"mm")
    for j,mode in enumerate(games):
        x=round(21+(j-travel)*223)
        thumb=thumbnail(mode,208)
        screen(surf,thumb,(x,154,208,117),10)
    d=ImageDraw.Draw(surf)
    for j in range(4):
        x=89+j*24
        d.ellipse((x-4,299,x+4,307),fill=TEAL if j==selected else "#54647e")
    d.rounded_rectangle((32,330,218,375),10,fill=TEAL)
    txt(surf,(125,353),"PLAY",23,NAVY,150,"mm")
    phone(im,924,207,225,365,surf,-3)
    if 1<s<7:
        swipe=clamp((s-.3)%seg/1.3)
        finger(im,1100-92*ease(swipe),490,swipe)
    arrow(im,(905,386),(790,373),s)
    txt(im,(65,163),"Swipe on your phone. The TV follows along.",29,CREAM,818,"lm","dmsans")
    if s>=5.18:
        crown(im,1040,176,32*tween(s,5.18,5.65),s)
    return im


def quiz_surface(p):
    im = Image.new("RGB", (720,405), NAVY)
    d=ImageDraw.Draw(im)
    for j in range(4):
        d.line((0,80+j*80,720,10+j*80),fill="#1b2a41",width=1)
    txt(im,(360,57),"CLASSIC QUIZ",27,GOLD,640,"mm")
    txt(im,(360,143),"Which planet is known",43,WHITE,638,"mm")
    txt(im,(360,198),"as the Red Planet?",43,WHITE,638,"mm")
    # A revolving red planet is a visual clue, not an extra rule or score promise.
    cx,cy=360,295
    d.ellipse((cx-50,cy-50,cx+50,cy+50),fill="#d26945",outline="#ffba7e",width=3)
    for j in range(4):
        yy=cy-27+j*17
        xx=cx-27+sin(p*5+j*2)*12
        d.arc((xx-20,yy-8,xx+25,yy+13),10,140,fill="#8c3e36",width=6)
    if p>.67:
        d.rounded_rectangle((210,249,510,346),17,fill=TEAL)
        txt(im,(360,297),"MARS ✓",49,NAVY,260,"mm")
    txt(im,(360,378),"TIMED SCORING",18,MUTED,650,"mm","dmsans")
    return im


def play(s):
    im=stage(s+32.67,dark=.67)
    heading(im,"WATCH THE TV. ANSWER ON YOUR PHONE.",s)
    p=clamp(s/6.52)
    television(im,quiz_surface(p),66,222,688)
    phone(im,938,190,236,403,answer_surface(p),-2)
    if .39<p<.82:
        a=tween(p,.39,.55)
        finger(im,1167-104*a,539-116*a,clamp((p-.55)/.16))
    if p>.68:
        pill(im,195,150,441,"CORRECT!",TEAL,26)
    else:
        txt(im,(66,168),"A quick quiz example",27,MUTED,610,"lm","dmsans")
    return im


MONTAGE=[
    (0.0,1.35,"classic","QUIZZES",GOLD),
    (1.35,2.75,"quizrace","RACES",TEAL),
    (2.75,4.0,"sketch","DRAWING",PINK),
    (4.0,5.15,"bluff","BLUFFING","#cbea42"),
    (5.15,7.62,"potato","AND ONE VERY HOT POTATO",GOLD),
]


def showcase(s):
    item=next((e for e in MONTAGE if e[0]<=s<e[1]),MONTAGE[-1])
    begin,end,mode,label,color=item
    p=clamp((s-begin)/(end-begin))
    im=game_frame(mode,p,s-begin)
    shade=gradient("bottom",245);im.paste(shade,(0,0),shade)
    # All category lettering stays above the subtitle-safe lower edge.
    d=ImageDraw.Draw(im)
    w=760 if mode=="potato" else 345
    d.rounded_rectangle((54,504,54+w,573),13,fill=NAVY,outline=color,width=2)
    txt(im,(76,540),label,41,color,w-45)
    return im


def promise(s):
    im=stage(s+46.81,dark=.64)
    heading(im,"A DIFFERENT SHOW EVERY TIME.",s)
    txt(im,(67,176),"We’ll explain each game before you play.",31,CREAM,1095,font="dmsans")
    cards=[("classic",69,232), ("quizrace",675,232), ("sketch",69,423), ("bluff",675,423)]
    for j,(mode,x,y) in enumerate(cards):
        off=round(25*(1-tween(s,j*.09,.6+j*.09)))
        w=531;h=168
        # Each window shows a true moving example from the newer film renderer.
        sample=game_frame(mode,clamp((s+.3*j)/4.89),s+.3*j)
        # Crop to the windows' cinema-wide ratio; do not stretch the source art.
        sample=sample.crop((0,100,1280,505))
        d=ImageDraw.Draw(im)
        d.rounded_rectangle((x-3,y-3+off,x+w+3,y+h+3+off),13,fill=GOLD if j%2==0 else TEAL)
        screen(im,sample,(x,y+off,w,h),10)
    return im


def confetti(im,s):
    d=ImageDraw.Draw(im)
    for j in range(48):
        x=(j*127+sin(s*1.2+j)*28)%W
        y=(-80+j*63+s*(42+(j%5)*13))%(H+120)-60
        if y>645:
            continue
        a=s*(1+j%3)+j
        dx=cos(a)*5;dy=sin(a)*5
        color=[TEAL,GOLD,PINK,CREAM][j%4]
        d.polygon([(x-dx,y-dy),(x+dx,y+dy),(x+dx-dy*.65,y+dy+dx*.65),(x-dx-dy*.65,y-dy+dx*.65)],fill=color)


def handover(s):
    im=stage(s+51.7,dark=.56)
    # Centre the end card inside the same painted proscenium as the opener.
    shade=Image.new("RGBA",(W,H),(16,18,38,90));im.paste(shade,(0,0),shade)
    paste(im,logo(574),(353,84))
    if s<4.45:
        txt(im,(640,286),"CAPTAIN…",71,GOLD,1040,"mm")
        txt(im,(640,380),"OVER TO YOU.",92,WHITE,1090,"mm")
    else:
        p=tween(s,4.45,4.78)
        size=round(108+13*p)
        txt(im,(640,335+10*(1-p)),"LET’S PLAY!",size,TEAL,1140,"mm",stroke=2)
        confetti(im,s)
    for j,mode in enumerate(["wheel","quizrace","sketch","potato"]):
        y=456+sin(s*1.7+j)*6
        art_card(im,mode,84+j*286,y,244,(-1 if j%2 else 1)*3)
    return im


SCENES=[intro,devices,browser,join,captain,play,showcase,promise,handover]


@lru_cache(maxsize=12)
def previous_last(index):
    return SCENES[index-1](CUTS[index]-CUTS[index-1]-.001).convert("RGB")


def render(t):
    t=clamp(float(t),0,DURATION-1/FPS)
    idx=min(len(CUTS)-1,bisect_right(CUTS,t)-1)
    local=t-CUTS[idx]
    im=SCENES[idx](local).convert("RGB")
    if idx>0 and local<.2:
        im=Image.blend(previous_last(idx),im,ease(local/.2))
    return im


if __name__=="__main__":
    import argparse
    p=argparse.ArgumentParser(description="Render review stills from the welcome film.")
    p.add_argument("--contact-sheet",action="store_true")
    p.add_argument("--time",type=float)
    p.add_argument("--output",type=Path)
    a=p.parse_args()
    if a.time is not None:
        dest=a.output or ROOT/".tmp/welcome-film/welcome-frame.jpg"
        dest.parent.mkdir(parents=True,exist_ok=True)
        render(a.time).save(dest,quality=92)
    else:
        times=[1.2,4.5,8.8,14.4,19.0,25.8,30.4,36.6,39.9,41.3,42.7,43.9,45.8,49.2,53.8,57.1]
        sheet=Image.new("RGB",(1280,4*205),NAVY)
        for i,t in enumerate(times):
            frame=render(t).resize((320,180),Image.Resampling.LANCZOS)
            sheet.paste(frame,((i%4)*320,(i//4)*205))
            ImageDraw.Draw(sheet).text(((i%4)*320+8,(i//4)*205+184),f"{t:04.1f}s",fill=WHITE)
        dest=a.output or ROOT/".tmp/welcome-film/welcome-contact-sheet.jpg"
        dest.parent.mkdir(parents=True,exist_ok=True)
        sheet.save(dest,quality=94)
        print(dest)
