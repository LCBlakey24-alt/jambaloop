"""Bank, an illustrated higher-or-lower lesson at the midnight counting desk.

render() follows the ten existing Max/Poppy guide cues. The actual playing deck
uses path-drawn ranks and pips, rasterised once with FFmpeg's librsvg decoder.
No video-build or SVG dependency is downloaded at playback.
"""
from functools import lru_cache
from io import BytesIO
from math import cos, pi, sin
import subprocess

from PIL import Image, ImageDraw, ImageOps

from filmkit import ROOT, SIZE, camera, ease, fit_text

NIGHT = "#0a1929"
PAPER = "#fff2d1"
BRASS = "#efc580"
COPPER = "#ae7952"
PALE = "#d2e3ed"
MINT = "#8ce2c5"
RUBY = "#ffa88c"
DISPLAY = "archivoblack"
MONO = "ibmplexmono"
BODY = "dmsans"


def progress(t, start, end):
    return ease((t - start) / (end - start))


@lru_cache(maxsize=3)
def backdrop(door):
    path = "prototypes/bank/art/masters/cover.webp" if door else "public/bank/counting-desk.webp"
    with Image.open(ROOT / path) as source:
        return ImageOps.fit(source.convert("RGB"), SIZE, centering=(.52, .48))


@lru_cache(maxsize=16)
def card_face(name):
    path = ROOT / "public/bank/cards" / (name + ".svg")
    data = subprocess.check_output([
        "ffmpeg", "-v", "error", "-nostdin", "-i", str(path),
        "-frames:v", "1", "-threads", "1", "-pix_fmt", "rgba",
        "-c:v", "png", "-f", "image2pipe", "pipe:1",
    ])
    with Image.open(BytesIO(data)) as image:
        return image.convert("RGBA")


@lru_cache(maxsize=2)
def side_ink(door):
    # Leave the engraved vault and tabletop in shot. The matte keeps type steady.
    ramp = Image.new("L", (SIZE[0], 1))
    ramp.putdata([round((235 if door else 210) * (1 - progress(x, 350, 748))) for x in range(SIZE[0])])
    matte = Image.new("RGBA", SIZE, NIGHT)
    matte.putalpha(ramp.resize(SIZE))
    return matte


def lettering(draw, x, y, text, size, width, colour=PAPER, family=DISPLAY, anchor="lm"):
    fit_text(draw, (x, y), text, family, size, width, colour, anchor=anchor)


def caption(draw, x, y, title, width=240, lit=False):
    fill, edge = ("#163735", MINT) if lit else ("#0c2030", COPPER)
    box = (round(x - width/2), y - 23, round(x + width/2), y + 23)
    draw.rounded_rectangle(box, radius=5, fill=fill, outline=edge, width=2)
    lettering(draw, x, y, title, 22, width-16, MINT if lit else PAPER, MONO, "mm")


def card(im, name, x, y, width=145, angle=0, flip=1):
    # Centre-pivoted physical flip. The inked back is visible until edge-on.
    sprite = card_face(name if flip >= .5 else "back")
    height = round(width * sprite.height / sprite.width)
    slim = max(2, round(width * abs(cos(pi * flip))))
    sprite = sprite.resize((slim, height), Image.Resampling.BICUBIC)
    if angle:
        sprite = sprite.rotate(angle, Image.Resampling.BICUBIC, expand=True)
    anchor = (round(x - sprite.width/2), round(y - sprite.height/2))
    shadow = sprite.getchannel("A").point(lambda a: a * .48)
    im.paste("#071320", (anchor[0]+4, anchor[1]+7, anchor[0]+4+sprite.width, anchor[1]+7+sprite.height), shadow)
    im.paste(sprite, anchor, sprite)


def deal(im, name, x, y, t, width=150, angle=0, start_x=1240, start_y=490):
    travel = progress(t, 0, 1)
    card(im, name, start_x+(x-start_x)*travel, start_y+(y-start_y)*travel-42*sin(pi*travel),
         width, angle+(1-travel)*-18, progress(t, .13, .87))


def fan(im, x, y, u, width=126, closing=False):
    spread = progress(u, 0, .61)
    if closing:
        spread *= 1 - .7 * progress(u, .65, .94)
    for i, name in enumerate(["clubs-1", "hearts-7", "spades-13"]):
        pos = i-1
        card(im, name, x+pos*85*spread, y+abs(pos)*13, width, -pos*11*spread,
             progress(u, i*.085, .45+i*.08))


def scene(im, title, lines, deck, intro=1):
    d = ImageDraw.Draw(im)
    x = 81 + round((1-intro)*-18)
    d.line((x, 164, x+50, 164), fill=BRASS, width=3)
    lettering(d,x+63,164,deck.upper(),20,407,BRASS,MONO)
    for i, line in enumerate(title):
        lettering(d, x, 236+i*61, line, 62, 495)
    y = 249+len(title)*61
    for i, line in enumerate(lines):
        lettering(d, x, y+i*40, line, 31, 500, PALE, BODY)
    return d


def coin(draw, x, y, radius=25):
    # An engraved coin edge and a diamond press die, also seen on the vault door.
    draw.ellipse((x-radius,y-radius+7,x+radius,y+radius+7),fill="#83502b",outline="#321f1d",width=2)
    draw.ellipse((x-radius,y-radius,x+radius,y+radius),fill="#e6b668",outline="#ffdd96",width=3)
    draw.ellipse((x-radius+5,y-radius+5,x+radius-5,y+radius-5),outline="#9b612e",width=2)
    draw.polygon([(x,y-radius*.54),(x+radius*.4,y),(x,y+radius*.54),(x-radius*.4,y)], fill="#77502b")


def ledger(draw, x, y, label, amount, highlight=False):
    width, height = 168, 119
    draw.rounded_rectangle((x-width//2,y,x+width//2,y+height),radius=9,
                           fill="#0d2335",outline=MINT if highlight else COPPER,width=3)
    draw.line((x-width//2+9,y+41,x+width//2-9,y+41),fill="#416070",width=1)
    lettering(draw, x, y+24, label, 19, width-18, BRASS, MONO, "mm")
    lettering(draw, x, y+80, str(amount), 58, width-20, MINT if highlight else PAPER, DISPLAY, "mm")


def title_card(im, u, closing):
    d = ImageDraw.Draw(im)
    reveal = progress(u, 0, .32)
    x = 79 + round((1-reveal)*-16)
    lettering(d,x,191,"THE MIDNIGHT CARD ROOM",21,472,BRASS,MONO)
    lettering(d,x,290,"BANK",132,495)
    d.line((x,371,x+round(414*reveal),371),fill=COPPER,width=3)
    if closing:
        lettering(d,x,434,"Fresh deck. Next turn.",36,500,PAPER,BODY)
    else:
        lettering(d,x,434,"Higher or lower?",41,480,PAPER,BODY)
    fan(im, 934, 464, u, width=150, closing=closing)


def setup(im, u):
    d = scene(im, ["Pick the", "winning score."], [], "Set the table")
    for i, value in enumerate([20,30,40]):
        caption(d,145+i*117,405,str(value),97,lit=i==0)
    left, right = 750, 997
    deal(im, "clubs-1", left, 304, u*2.45, width=154, angle=5)
    deal(im, "spades-13", right, 304, (u-.16)*2.6, width=154, angle=-5)
    caption(d,left,467,"Ace · 1",183)
    caption(d,right,467,"King · 13",183)


def starter(im, u):
    d = scene(im, ["Keep it", "or swap."], ["One replacement.", "No starter points."], "Your opening card")
    swap = progress(u,.40,.68)
    if swap < 1:
        card(im,"hearts-7",861+380*swap,302+127*swap,185,-15*swap)
    if u>.44:
        deal(im,"clubs-4",861,302,(u-.44)/.30,width=185,start_x=625,start_y=512)
    caption(d,861,501,"Replacement · final" if u>=.61 else "First card",288,lit=u>=.61)


def prediction(im,u):
    d = scene(im, ["Call it.", "Higher? Lower?"], ["Choose on your phone."], "Make a prediction")
    # A phone in the shot shows which physical action produces the turn on the TV.
    d.rounded_rectangle((595,172,756,484),radius=20,fill="#071420",outline=BRASS,width=4)
    d.rounded_rectangle((605,185,746,470),radius=14,fill="#173345",outline="#487283",width=2)
    d.rounded_rectangle((651,193,700,198),radius=3,fill="#81939b")
    lettering(d,675,239,"YOUR TURN",19,124,BRASS,MONO,"mm")
    pressed=progress(u,.20,.42)-progress(u,.52,.72)
    for name,y,active in [("Higher",299,True),("Lower",368,False)]:
        shift=round(4*pressed) if active else 0
        rect=(615,y-22+shift,736,y+22+shift)
        d.rounded_rectangle(rect,5,fill="#286255" if active else "#132a3b",
                            outline=MINT if active else COPPER,width=3)
        lettering(d,675,y+shift,name,23,106,PAPER,BODY,"mm")
    if 0<pressed<1:
        radius=round(13+13*pressed)
        d.ellipse((719-radius,317-radius,719+radius,317+radius),outline=MINT,width=2)
    card(im,"clubs-4",865,303,132,5)
    deal(im,"hearts-9",1044,302,(u-.25)/.38,width=137,angle=-4)
    caption(d,865,449,"Starter",142)
    caption(d,1044,449,"Run +1" if u>=.55 else "Next card",151,lit=u>=.55)


def save(im,u):
    d=scene(im,["Bank the run."],["Save the point and pass,", "or risk another call."],"After one correct call")
    moved=progress(u,.23,.70)
    ledger(d,748,266,"RUN",0 if moved>=.85 else 1)
    ledger(d,1010,266,"SAVED",7 if moved>=.85 else 6,moved>=.85)
    coin(d,round(748+262*moved),round(418-80*sin(pi*moved)),27)
    caption(d,878,504,"1 point banked" if moved>=.85 else "Bank 1 point",270,lit=True)


def miss(im,u):
    second=u>=.50
    d=scene(im,["Wrong or equal?","Turn ends."],["Your run is lost.", "Saved points stay."],"Two ways to miss")
    card(im,"hearts-7",755,310,149,4)
    period=(u-.5)*2 if second else u*2
    deal(im,"clubs-7" if second else "spades-3",994,310,(period+.05)*2.2,width=149,angle=-4)
    caption(d,755,483,"Call: Higher",189)
    caption(d,994,483,"Equal pair" if second else "Lower card",184)


def joker(im,u):
    d=scene(im,["A Joker wipes","both totals."],["An opening Joker can", "be replaced once."],"Watch the deck")
    flip=progress(u,.10,.58)
    card(im,"joker-1",770,315,158,3-6*flip,flip)
    for y,name,previous in [(169,"RUN",2),(323,"SAVED",7)]:
        ledger(d,1012,y,name,0 if flip>=.69 else previous)
    caption(d,868,525,"Run 0  ·  Saved 0" if flip>=.69 else "Draw a card",292)


def finish_line(im,u):
    d=scene(im,["Last chance","to bank."],["At 15, you can stop.", "At 16, keep playing."],"Example · target 20")
    at=progress(u,.24,.58)
    y=339
    d.line((648,y,1094,y),fill="#764f37",width=11)
    for i,value in enumerate(range(15,21)):
        x=653+i*87
        d.line((x,y-15,x,y+15),fill=BRASS,width=3)
        lettering(d,x,y+51,str(value),29,68,PAPER,MONO,"mm")
    coin(d,round(653+87*at),round(y-29-13*sin(pi*at)),20)
    caption(d,868,466,"Push on" if at>=.86 else "Bank or play",249,lit=at<.86)


def victory(im,u):
    d=scene(im,["Hit the target.","You win."],["Saved points plus your run.", "No final Bank press."],"Reach twenty")
    gained=progress(u,.08,.58)
    ledger(d,745,199,"SAVED",15)
    ledger(d,1006,199,"RUN",5 if gained>=.85 else 4,gained>=.85)
    lettering(d,876,262,"+",51,61,BRASS,DISPLAY,"mm")
    total=20 if gained>=.85 else 19
    caption(d,878,429,f"{total} / 20"+(" · Winner" if total==20 else ""),334,lit=total==20)
    coin(d,round(1011-133*gained),round(352+30*gained-28*sin(pi*gained)),18)


SHOTS=(None,setup,starter,prediction,save,miss,joker,finish_line,victory,None)


def render(mode, cue, u, seconds):
    if mode!="bank" or not 0<=cue<len(SHOTS):
        raise ValueError(f"Unknown Bank shot: {mode}, {cue}")
    bookend=cue in (0,len(SHOTS)-1)
    im=camera(backdrop(bookend),u,zoom=.045 if bookend else .024,pan=(-18,2) if bookend else (12,0))
    matte=side_ink(bookend)
    im.paste(matte,(0,0),matte)
    if bookend:
        title_card(im,u,cue!=0)
    else:
        SHOTS[cue](im,u)
    return im
