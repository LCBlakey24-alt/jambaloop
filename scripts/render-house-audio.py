#!/usr/bin/env python3
"""Synthesize original Rookie Quest instrumentals; no samples, accounts or API.
Run from the repository root with Python 3 and FFmpeg.
"""
import math
import random
import subprocess
import sys
from array import array
from pathlib import Path

SR=24000
TAU=2*math.pi
# Hand-arranged eight-bar loops. Harmonic centre, texture and tempo differ.
PROGRAMS={
    'strike': (112, (45,50,43,48,45,50,52,52), (0,3,7,10), 'lounge'),
    'offer': (84, (43,43,46,41,43,39,46,41), (0,3,7,14), 'mystery'),
    'edge': (122, (48,45,41,43,48,45,43,43), (0,4,7,12), 'boardwalk'),
    'slamdeck': (130, (40,40,43,45,40,40,38,38), (0,7,12,15), 'arena'),
}

def hz(midi):
    return 440.0*2**((midi-69)/12)

def mix(mode):
    bpm, roots, chord, style=PROGRAMS[mode]
    beat=60/bpm
    end=len(roots)*4*beat
    buffer=[0.0]*round(SR*end)
    rng=random.Random('rookie-quest-house-'+mode)
    spacing={'lounge':0.62,'mystery':0.54,'boardwalk':0.53,'arena':0.50}[style]

    def note(at, duration, midi, gain, timbre):
        start=round(at*beat*SR)
        count=round(duration*beat*SR)
        phase_inc=TAU*hz(midi)/SR
        for i in range(count):
            t=i/SR
            p=i*phase_inc
            progress=i/count
            env=min(1,t/.012)*min(1,(1-progress)*7)
            if timbre=='bass':
                wave=math.sin(p)+.2*math.sin(2*p)
                env*=math.exp(-progress*1.7)
            elif timbre=='keys':
                wave=math.sin(p)+.22*math.sin(2*p)+.13*math.sin(3*p+.11*math.sin(p/3))
                env*=math.exp(-progress*2.1)
            elif timbre=='bell':
                wave=math.sin(p)+.22*math.sin(p*2.01)+.08*math.sin(p*3.98)
                env*=math.exp(-progress*3)
            else:
                wave=math.sin(p)+.31*math.sin(3*p)+.095*math.sin(5*p)
                env*=math.exp(-progress*.8)
            buffer[(start+i)%len(buffer)]+=gain*env*wave

    def drums(at, kind, gain):
        start=round(at*beat*SR)
        count=int(SR*({'kick':.18,'brush':.12,'hat':.058}[kind]))
        previous=0.0
        for i in range(count):
            t=i/SR
            noise=rng.uniform(-1,1)
            if kind=='kick':
                sample=math.sin(TAU*(47*t+7*(1-math.exp(-t*24))))*math.exp(-t*23)
            elif kind=='brush':
                sample=(.55*noise+.45*previous)*math.exp(-t*24)
            else:
                sample=(noise-previous)*math.exp(-t*74)
            previous=noise
            buffer[(start+i)%len(buffer)]+=gain*sample*min(1,t/.005)*min(1,(1-i/count)*7)

    for bar,root in enumerate(roots):
        base=4*bar
        if style=='lounge':
            for k,interval in enumerate((0,7,10,7)): note(base+k,.78,root+interval,.16,'bass')
            for hit in (.6,1.6,2.6,3.25):
                for i in chord[1:]: note(base+hit,.67,root+12+i,.047,'keys')
        elif style=='mystery':
            for k in (0,2): note(base+k,1.57,root,.16,'bass')
            for k,i in enumerate((7,14,3,7)): note(base+(.25,1.1,2.4,3.3)[k],.8,root+24+i,.062,'bell')
        elif style=='boardwalk':
            for k,interval in enumerate((0,7,0,7)): note(base+k,.63,root+interval,.13,'bass')
            for k,i in enumerate((0,7,4,12,7,4)):
                note(base+(.0,spacing,1.2,2.0,2+spacing,3.25)[k],.6,root+12+i,.116,'bell')
        else:
            for k,interval in enumerate((0,0,7,0,12,7,0,0)):
                note(base+k*.5,.36,root+interval,.095,'pulse')
            for k in (0,2.5):
                for i in chord[1:]: note(base+k,.67,root+12+i,.041,'pulse')

        drums(base,'kick',.11 if style=='arena' else .07)
        if style!='mystery': drums(base+2,'kick',.085)
        for k in (1,3): drums(base+k,'brush',.048 if style=='lounge' else .057)
        for k in range(4): drums(base+k+spacing,'hat',.014 if style=='mystery' else .022)

    # Offline level match, with headroom for the host's speech and gameplay FX.
    rms=math.sqrt(sum(x*x for x in buffer)/len(buffer))
    scale=min(.73/max(map(abs,buffer)), .072/rms)
    pcm=array('h',(round(32767*x*scale) for x in buffer))
    if sys.byteorder!='little':pcm.byteswap()
    return pcm

def main():
    out=Path(__file__).resolve().parent.parent/'public/audio/music'
    for mode in (sys.argv[1:] or PROGRAMS):
        target=out/f'game-{mode}.mp3'
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-',
                        '-c:a','libmp3lame','-b:a','64k','-metadata',f'title=Jambaloop {mode} instrumental',str(target)],
                        input=mix(mode).tobytes(),check=True)
        print(mode,target.stat().st_size)
if __name__=='__main__': main()
