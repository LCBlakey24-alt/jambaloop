"""Jambaloop's illustrated party welcome, rendered with the existing film kit.

All art, typefaces, game performances and branding are existing project assets.
The film deliberately contains no live room code, scannable QR or baked captions.
Run scripts/build-welcome-film.py to export the finished movie and captions.
"""

from bisect import bisect_right
from functools import lru_cache
from math import sin, pi
import json
from io import BytesIO
from pathlib import Path
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts/show-films"))
import trivia
import action
import party
from filmkit import ease

W, H = 1280, 720
FPS = 24
DURATION = 78.65
NAVY = "#101226"
SURFACE = "#19243d"
WHITE = "#f7f8ff"
TEAL = "#26dfb8"
GOLD = "#ffd269"
MUTED = "#b4c4de"

SHOTS = json.loads(Path(__file__).with_name("shots.json").read_text())
CUTS = [shot[0] for shot in SHOTS]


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


# The guide is a moving illustrated programme. The surrounding game artwork,
# ticket covers and lettering all come from the same assets used on the shelf.
INK = "#10182e"
MANGO = "#ffbd43"
CORAL = "#ff7784"
VIOLET = "#a68aff"
PAPER = "#fff4db"
STEEL = "#46536c"
GAME = {
    "classic": ("Classic Quiz", "outfit", "#ffcf71"),
    "bloodmoon": ("Bloodmoon", "cinzel", "#ff979b"),
    "marble": ("Marble Race", "barlowcondensed", "#52e5b5"),
    "quizrace": ("Quiz Race", "orbitron", "#59e6ef"),
    "sketch": ("Sketch Sprint", "caveat", "#a6ceff"),
    "bluff": ("Spot the Bluff", "courierprime", "#daec7b"),
    "potato": ("Hot Potato", "lilitaone", "#ffc052"),
    "gridgambit": ("Grid Gambit", "youngserif", "#f6dd93"),
}


@lru_cache(maxsize=36)
def cover(mode, width):
    with Image.open(ROOT / "scripts/film-covers" / (mode + ".webp")) as src:
        return ImageOps.fit(src.convert("RGB"), (width, width), method=Image.Resampling.LANCZOS)


@lru_cache(maxsize=24)
def ticket(mode, width, angle=0):
    title, display, accent = GAME[mode]
    foot = round(width * .215)
    piece = Image.new("RGBA", (width + 12, width + foot + 13))
    d = ImageDraw.Draw(piece)
    d.rounded_rectangle((5, 8, width + 9, width + foot + 10), radius=10, fill=(2, 6, 17, 175))
    d.rounded_rectangle((0, 0, width, width + foot), radius=9, fill=INK, outline=accent, width=3)
    screen(piece, cover(mode, width), (5, 5, width - 9, width - 9), 5)
    d.line((8, width, width - 8, width), fill=accent, width=2)
    txt(piece, (width / 2, width + foot / 2), title, round(width * .121), accent, width - 20, "mm", display)
    return piece.rotate(angle, Image.Resampling.BICUBIC, expand=True) if angle else piece


@lru_cache(maxsize=24)
def scenic_plate(name):
    if name == "house":
        path = ROOT / "public/branding/fire-tv-home.webp"
    else:
        path = ROOT / "scripts/show-films/art" / (name + ".webp")
    with Image.open(path) as source:
        return ImageOps.fit(source.convert("RGB"), (W + 32, H + 18), method=Image.Resampling.LANCZOS)


def scenery(name, t, ink=180):
    # Optical pan, separate from the foreground devices. The strong scrim
    # holds the words on a steady field while leaving the artwork visible.
    x = round(16 + 15 * sin(t * .18))
    y = round(9 + 8 * sin(t * .11))
    im = scenic_plate(name).crop((x, y, x + W, y + H))
    shade = gradient("left", ink)
    im.paste(shade, (0, 0), shade)
    shade = gradient("bottom", 228)
    im.paste(shade, (0, 0), shade)
    return im


def copy_column(im, section, title, lines, color=TEAL, x=74, width=535):
    d = ImageDraw.Draw(im)
    d.line((x, 98, x + 50, 98), fill=color, width=4)
    txt(im, (x + 68, 97), section, 24, PAPER, width - 68, font="barlowcondensed")
    y = 205
    for line in title:
        txt(im, (x, y), line, 86, PAPER, width, font="bricolagegrotesque")
        y += 86
    y += 29
    for line in lines:
        txt(im, (x + 3, y), line, 32, WHITE, width - 8, font="dmsans")
        y += 45


def button(im, box, label, color=TEAL, active=True, size=26):
    x, y, w, h = box
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((x, y, x + w, y + h), 11, fill=color if active else INK, outline=color, width=2)
    txt(im, (x + w / 2, y + h / 2), label, size, INK if active else color, w - 16, "mm", "outfit")


def press(im, xy, elapsed, color=TEAL):
    if 0 <= elapsed < .65:
        x, y = xy
        r = 9 + elapsed * 80
        d = ImageDraw.Draw(im)
        for i in range(3):
            d.arc((x-r, y-r, x+r, y+r), i * 120 - 35, i * 120 + 43, fill=color, width=3)


def tag_line(im, x, y, label, color=TEAL, width=500):
    txt(im, (x, y), label, 23, color, width, font="barlowcondensed")


def opening(s):
    im = scenery("house", s, 0)
    rise = round(30 * (1 - tween(s, 0, .65)))
    # The overlapping programme covers echo the printed game-film posters.
    def flight(mode, w, x, y, a, beat):
        slide = 70 * (1 - tween(s, beat, beat + .75))
        paste(im, ticket(mode, w, a), (x + slide, y - sin(s * .8 + beat) * 4), tween(s, beat, beat + .55))
    flight("bloodmoon", 250, 871, 87, -12, .04)
    flight("classic", 269, 686, 153, 9, .14)
    flight("marble", 258, 960, 282, -4, .24)
    tag_line(im, 77, 128 + rise, "THE GAMES NIGHT GUIDE", MANGO)
    paste(im, logo(614), (69, 171 + rise), tween(s, 0, .56))
    txt(im, (75, 360 + rise), "How to play", 91, PAPER, 595, font="bricolagegrotesque")
    txt(im, (78, 450 + rise), "One TV. Everyone’s phones.", 36, WHITE, 570, font="dmsans")
    if s >= 2.15:
        d = ImageDraw.Draw(im)
        d.line((78, 534, 251, 534), fill=TEAL, width=3)
        txt(im, (78, 569), "With Max" if s < 3.28 else "With Max & Poppy", 27, PAPER, 425, font="dmsans")
    return im


@lru_cache(maxsize=1)
def tv_home():
    im = scenic_plate("house").resize((640, 360), Image.Resampling.LANCZOS)
    paste(im, logo(258), (191, 20))
    for i, mode in enumerate(("bloodmoon", "classic", "marble")):
        paste(im, ticket(mode, 93), (154 + 112*i, 90 - (i == 1)*7))
    button(im, (188, 240, 264, 56), "Host a party", size=31)
    return im


def host(s):
    im = scenery("classic-0", s, 248)
    copy_column(im, "ON THE BIG SCREEN", ["Host a", "party."],
                ["Open Jambaloop on the TV", "or connect a laptop with HDMI."], MANGO)
    x, y, width = 599, 156 + round(27 * (1 - tween(s, 0, .55))), 595
    television(im, tv_home(), x, y, width)
    press(im, (x + 334, y + 237), s - 3.8, TEAL)
    return im


def join_screen(s, personal=False):
    im = Image.new("RGB", (290, 442), INK)
    d = ImageDraw.Draw(im)
    paste(im, logo(207), (40, 35))
    tag_line(im, 23, 122, "PLAYER TICKET", MANGO, 245)
    txt(im, (23, 170), "Room code", 24, MUTED)
    d.rounded_rectangle((21, 191, 269, 238), 8, fill=SURFACE, outline=STEEL, width=2)
    # Represent all six positions unambiguously; never show a made-up live code.
    for i in range(6):
        d.ellipse((49 + 35*i, 210, 58 + 35*i, 219), fill=TEAL)
    txt(im, (23, 270), "Your player name", 22, MUTED)
    d.rounded_rectangle((21, 293, 269, 340), 8, fill=SURFACE, outline=TEAL, width=2)
    name = "Rory"[:min(4, max(0, int(s*3)))] if personal else "Your name"
    txt(im, (37, 316), name, 27, WHITE, 214)
    button(im, (21, 360, 248, 53), "Join the room", size=29)
    return im


def controller(s):
    im = scenery("house", s + 2, 70)
    copy_column(im, "ON EACH PHONE", ["Your phone", "plays."],
                ["Use the browser on your phone.", "The TV stays with the whole room."], TEAL)
    phone(im, 814, 99 + round((1-tween(s,0,.55))*26), 301, 454, join_screen(s - 1.2, personal=True), -4)
    return im


def join(s):
    im = scenery("house", s + 6, 45)
    d = ImageDraw.Draw(im)
    tag_line(im,75,87,"IN THE LOBBY",MANGO)
    txt(im,(72,169),"Scan or type",67,PAPER,670,font="bricolagegrotesque")
    txt(im,(74,241),"the six digits.",64,PAPER,660,font="bricolagegrotesque")
    txt(im,(76,337),"Enter your player name.",34,WHITE,635,font="dmsans")
    txt(im,(76,392),"Add a selfie if you like.",30,MUTED,625,font="dmsans")
    button(im,(76,458,283,63),"Join the room",size=29)
    arrow(im,(391,490),(735,361),s)
    d.rounded_rectangle((804,184,1124,573),26,fill=INK,outline=GOLD,width=3)
    # The lobby composites the real QR and code precisely into these areas.
    for x,y,dx,dy in ((854,236,1,1),(1074,236,-1,1),(854,456,1,-1),(1074,456,-1,-1)):
        d.line((x+dx*28,y,x,y,x,y+dy*28),fill=TEAL,width=4)
    paste(im,icon(124),(902,280))
    txt(im,(964,525),"ON YOUR TV",28,PAPER,280,"mm")
    return im


def shelf_screen(s, handheld=False):
    modes = ["bloodmoon", "marble", "classic"]
    idx = min(2, int((s + .55) / 2.55))
    target = (1 if s >= 2.20 else 0) + (1 if s >= 4.80 else 0)
    offset = tween(s, 2.20, 2.65) + tween(s, 4.80, 5.25)
    mode = modes[target]
    if handheld:
        im = Image.new("RGB", (245, 395), INK)
        tag_line(im, 21, 54, "CAPTAIN’S PHONE", MANGO, 208)
        for i, key in enumerate(modes):
            paste(im, ticket(key, 157), (round(43 + (i-offset)*170), 88))
        button(im, (13, 307, 219, 50), "Choose this game", size=23)
    else:
        im = Image.new("RGB", (600,337), INK)
        for i, key in enumerate(modes):
            paste(im,ticket(key, 153),(round(220+(i-offset)*170),68 if i==idx else 81))
        txt(im,(300,297),GAME[mode][0],31,GAME[mode][2],516,"mm",GAME[mode][1])
    return im


def picker(s):
    im = scenery("house",s,40)
    tag_line(im,74,83,"THE CAPTAIN’S TURN",MANGO)
    txt(im,(72,151),"Swipe to choose a show.",60,PAPER,1100,font="bricolagegrotesque")
    television(im,shelf_screen(s),71,233,652)
    arrow(im,(882,387),(763,373),s)
    phone(im,925,190,226,373,shelf_screen(s,True),-3)
    if 2.1<s<2.76 or 4.75<s<5.41:
        travel = tween(s,2.1,2.76) if s<3 else tween(s,4.75,5.41)
        finger(im, 1095-92*travel, 425,travel)
    return im


def settings(s):
    im = scenery("classic-1",s,236)
    copy_column(im,"CLASSIC QUIZ  /  GAME SETTINGS",["Set the", "rules."],
                ["Pick a length, question", "format and scoring style."],GOLD,width=520)
    # A large illustrated control board with the actual setting categories.
    panel = Image.new("RGB",(622,350),INK)
    d = ImageDraw.Draw(panel)
    tag_line(panel,26,37,"GAME SETTINGS", GOLD)
    for j,(label,value) in enumerate((("Questions","10"),("Format","Mixed"),("Answer timer","On"))):
        y=79+j*82
        d.line((26,y-8,595,y-8), fill=STEEL,width=2)
        txt(panel,(27,y+28),label,27,PAPER,214,font="outfit")
        d.rounded_rectangle((375,y+5,595,y+51),8,fill="#304259" if j!=int(s*1.1)%3 else "#394d66")
        txt(panel,(485,y+28),value,28,TEAL,128,"mm","outfit")
    television(im,panel,605,197,560)
    return im


def quiz_screen(revealed=False):
    im = ImageOps.fit(scenic_plate("classic-2"),(660,371))
    shade = Image.new("RGB",im.size,INK)
    im = Image.blend(im,shade,.67)
    tag_line(im,32,52,"CLASSIC QUIZ",GOLD)
    txt(im,(330,142),"Which planet is known",43,PAPER,603,"mm","outfit")
    txt(im,(330,195),"as the Red Planet?",43,PAPER,598,"mm","outfit")
    if revealed:
        button(im,(170,240,320,67),"Mars",TEAL,size=39)
    else:
        txt(im,(330,277),"Answers open",24,TEAL,450,"mm","dmsans")
    return im


def answer_screen(locked):
    im = Image.new("RGB",(249,392),INK)
    tag_line(im,21,54,"YOUR PHONE",GOLD,208)
    labels = ("Venus","Mars","Jupiter","Saturn")
    for j,label in enumerate(labels):
        button(im,(20,91+j*59,209,49),label,TEAL if j==1 and locked else "#cebec0",
               j==1 and locked,size=23)
    txt(im,(124,351),"Answer locked" if locked else "Tap your answer",21,TEAL,219,"mm","outfit")
    return im


def play(s):
    im = scenery("house",s+2,65)
    tag_line(im,74,79,"CLASSIC QUIZ  /  AN EXAMPLE",MANGO)
    txt(im,(73,149),"Watch together. Answer privately.",56,PAPER,1140,font="bricolagegrotesque")
    television(im,quiz_screen(),72,235,645)
    phone(im,915,183,238,394,answer_screen(s>3.38),-3)
    arrow(im,(749,382),(881,382),s)
    if 2.52<s<4.18:
        finger(im,1127-88*tween(s,2.52,3.38),424-19*tween(s,2.52,3.38),tween(s,3.38,4.18))
    return im


def reveal(s):
    im = scenery("classic-2",s,237)
    copy_column(im,"AFTER THE ANSWERS LOCK",["See the", "answer."],
                ["The leaderboard returns", "at the host’s chosen interval."],MANGO)
    television(im,quiz_screen(True),606,192,565)
    return im


def results_board(s):
    im = Image.new("RGB",(620,348),INK)
    tag_line(im,33,44,"FINAL RESULTS",GOLD)
    for i,(name,num,color) in enumerate((("Rory",1200,GOLD),("Sam",1000,TEAL),("Kit",850,VIOLET))):
        y=90+75*i+round(13*(1-tween(s,.1*i,.1*i+.44)))
        ImageDraw.Draw(im).rounded_rectangle((22,y-12,597,y+43),8,fill=SURFACE)
        txt(im,(42,y+15),str(i+1),30,color,50,font="outfit")
        txt(im,(114,y+15),name,32,PAPER,222,font="outfit")
        txt(im,(554,y+15),f"{num:,}",32,color,176,"rm","outfit")
    return im


def winner(s):
    im = scenery("classic-3",s,235)
    copy_column(im,"CLASSIC QUIZ  /  FINAL RESULTS",["Count the", "points."],
                ["Highest score wins.", "Pace breaks a points tie."],GOLD)
    television(im,results_board(s),605,195,560)
    return im


MONTAGE = [
    (0.,1.4,"classic","Quizzes"), (1.4,2.85,"quizrace","Racing"),
    (2.85,4.15,"sketch","Drawing"), (4.15,5.52,"bluff","Bluffing"),
    (5.52,7.62,"potato","Against the clock")
]


def montage(s):
    begin,end,mode,label=next((row for row in MONTAGE if row[0]<=s<row[1]),MONTAGE[-1])
    im = game_frame(mode,clamp((s-begin)/(end-begin)),s-begin)
    shade = gradient("bottom",230); im.paste(shade,(0,0),shade)
    title,font,accent=GAME[mode]
    d=ImageDraw.Draw(im)
    d.rounded_rectangle((68,470,640,583),12,fill=INK,outline=accent,width=2)
    tag_line(im,91,500,label.upper(),accent)
    txt(im,(91,550),title,47,PAPER,510,font=font)
    return im


def instructions(s):
    im = scenery("bloodmoon-set-0",s,241)
    copy_column(im,"BEFORE EACH GAME",["Learn the", "show."],
                ["Open the game guide.", "Watch the rules before you play."],CORAL)
    paste(im,ticket("bloodmoon",327,-5),(781,106+sin(s)*3))
    return im


def again(s):
    im = scenery("house",s,52)
    copy_column(im,"AFTER THE FINAL SCORES",["Keep your", "room."],
                ["Replay, pick another game", "or load the next in your playlist."],TEAL,width=592)
    d=ImageDraw.Draw(im)
    d.rounded_rectangle((745,130,1162,566),19,fill=INK,outline=STEEL,width=2)
    tag_line(im,777,177,"YOUR NEXT GAME",MANGO)
    for i,(mode,label) in enumerate((("classic","Replay this game"),("bloodmoon","Choose another game"),("sketch","Load next game"))):
        y=216+i*103
        paste(im,cover(mode,73),(778,y))
        txt(im,(872,y+37),label,27,PAPER,268,font="outfit")
        if i<2:d.line((777,y+86,1128,y+86),fill=STEEL,width=1)
    return im


def curtain(s):
    im = scenery("house",s,0)
    paste(im,logo(581),(70,163))
    if s >= 4.45:
        txt(im,(75,392),"Let’s play!",95,TEAL,605,font="bricolagegrotesque")
    else:
        txt(im,(75,367),"Over to you,",72,PAPER,600,font="bricolagegrotesque")
        txt(im,(74,463),"captain.",82,TEAL,590,font="bricolagegrotesque")
    for i,(mode,x,y,a) in enumerate((("gridgambit",899,95,-10),("sketch",725,181,8),("marble",991,294,-3))):
        paste(im,ticket(mode,232,a),(x+18*(1-tween(s,i*.12,i*.12+.6)),y+3*sin(s+i)))
    return im


SCENES = {f.__name__: f for f in (opening,host,controller,join,picker,settings,play,reveal,winner,montage,instructions,again,curtain)}


@lru_cache(maxsize=14)
def previous_last(index):
    return SCENES[SHOTS[index-1][1]](CUTS[index]-CUTS[index-1]-.001).convert("RGB")


def render(t):
    t = clamp(float(t), 0, DURATION - 1/FPS)
    idx = bisect_right(CUTS,t)-1
    local = t-CUTS[idx]
    im = SCENES[SHOTS[idx][1]](local).convert("RGB")
    if idx and local<.20:
        im=Image.blend(previous_last(idx),im,tween(local,0,.20))
    return im


def board_frames():
    """Show several cuts in the fast game-film montage on a single proof sheet."""
    frames = []
    for i, (start, scene, title) in enumerate(SHOTS):
        end = CUTS[i + 1] if i + 1 < len(CUTS) else DURATION
        if scene == "montage":
            for offset, label in ((2.1, "Quiz Race"), (3.5, "Sketch Sprint"), (6.7, "Hot Potato")):
                frames.append((start + offset, label))
        else:
            frames.append((start + (end - start) * .61, title))
    return frames


def decoded_picture(movie, second):
    png = subprocess.check_output([
        "ffmpeg", "-v", "error", "-threads", "1", "-ss", str(second), "-i", str(movie),
        "-frames:v", "1", "-vf", "scale=400:225", "-threads", "1", "-filter_threads", "1",
        "-f", "image2pipe", "-vcodec", "png", "pipe:1",
    ])
    with Image.open(BytesIO(png)) as frame:
        return frame.convert("RGB")


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Render a frame or a storyboard of the welcome film.")
    parser.add_argument("--contact-sheet", action="store_true")
    parser.add_argument("--time", type=float)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--movie", type=Path, help="Decode the storyboard from the delivered MP4.")
    args = parser.parse_args()
    filename = "welcome-frame.jpg" if args.time is not None else "welcome-contact-sheet.jpg"
    dest = args.output or ROOT / ".tmp/welcome-film" / filename
    dest.parent.mkdir(parents=True, exist_ok=True)
    if args.time is not None:
        render(args.time).save(dest, quality=92)
    else:
        frames = board_frames()
        sheet = Image.new("RGB", (1200, 266 * ((len(frames) + 2) // 3)), INK)
        for i, (second, title) in enumerate(frames):
            shot = decoded_picture(args.movie, second) if args.movie else render(second)
            x, y = i % 3 * 400, i // 3 * 266
            sheet.paste(shot.resize((400, 225), Image.Resampling.LANCZOS), (x, y))
            timestamp = f"{int(second) // 60}:{int(second) % 60:02d}"
            txt(sheet, (x + 10, y + 245), timestamp + "   " + title, 19, PAPER, 378, font="outfit")
        sheet.save(dest, quality=90)
    print(dest)
