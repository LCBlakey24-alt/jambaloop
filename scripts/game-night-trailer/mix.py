"""Rebuild the Game Night stereo mix from the project's existing recordings."""
from pathlib import Path
import subprocess
import sys

import numpy as np

rate = 48000
samples = 855 * (rate // 24)
work = Path(sys.argv[1])
def load(path):
    data = subprocess.check_output(['ffmpeg','-v','error','-i','public/audio/'+path+'.mp3',
                                    '-ar',str(rate),'-ac','2','-f','f32le','-'])
    return np.frombuffer(data,dtype='<f4').reshape(-1,2)

def gain(db):
    return 10 ** (db/20)

def rms(a):
    return np.mean(a*a)**.5

def normalise(a, db):
    # Derive active level from the loudest 30% of 40 ms blocks. Room tone,
    # breaths and the tails of sound effects should not raise the whole clip.
    block = rate // 25
    chunks = a[:len(a)//block*block].reshape(-1,block*2)
    active = np.percentile(np.sqrt(np.mean(chunks**2,axis=1)),70)
    return a * (gain(db)/max(active,rms(a),1e-6))

def put(target,a,offset,db,pan=0,tail=.025):
    n=round(offset*rate)
    wave = normalise(a[:samples-n], db)
    wave *= [1-max(pan,0),1+min(pan,0)]
    fade=round(.004*rate)
    wave[:fade]*=np.linspace(0,1,fade)[:,None]
    end=min(len(wave),round(tail*rate))
    wave[-end:]*=np.linspace(1,0,end)[:,None]
    target[n:n+len(wave)]+=wave
    return len(wave)/rate

voice=np.zeros((samples,2),np.float32)
fx=voice.copy()
bed=normalise(load('music/game-quizrace')[:samples],-15)
host=load('duo/welcome')
time=np.arange(samples)/rate
duck=np.ones(samples)
def speak(at,clip):
    duration=put(voice,clip,at,-16.5,tail=.012)
    # Short, gradual sidechain duck with no pumping between words.
    dip=np.interp(time,[at-.13,at,at+duration-.07,at+duration+.22],[1,.275,.275,1])
    np.minimum(duck,dip,out=duck)
def line(at,first,last):
    speak(at,host[round(first*rate):round(last*rate)])
line(.14,0,2.45)
line(2.90,7.35,13.55)
line(9.45,23.11,24.93)
line(11.36,39.41,47.09)
speak(19.81,load('duo/react-wheel-spin-3'))
speak(22.24,load('duo/react-race-start-2'))
line(29.91,54.40,57.56)
# Drop the music on the last ticking beat, then release it through the roll.
bed *= (duck*np.interp(time,[0,.08,16.18,17.5,18.89,19.55,19.77,33.9,34.23,35.5],
                        [.75,1,.93,.055,.025,.1,.9,1,.34,0]))[:,None]
for at,name,db,pan in [
    (.01,'card-slide',-26,.25),(.32,'card-place-2',-31,-.18),
    (2.64,'whoosh',-27,.18),(5.02,'ui-switch',-28,.4),
    (6.5,'lockin',-26,.35),(7.5,'card-slide',-29,.18),
    (9.40,'card-place-1',-26,-.4),(9.77,'card-place-2',-29,.2),
    (10.32,'card-place-1',-28,-.1),(11.14,'whoosh',-28,.25),
    (12.18,'ui-switch',-29,-.32),(14.17,'card-slide',-26,.2),
    (16.33,'tick',-26,-.4),(17.17,'tick',-24,.4),(18.0,'tick',-22,-.4),
    (18.8,'bank-bust',-19,0),(19.50,'whoosh',-26,.45),
    (20.63,'dice-throw-1',-25,.22),(21.60,'dice-throw-2',-25,-.28),
    (22.02,'whoosh',-27,-.22),(24.31,'whoosh',-22,.5),
    (26.66,'bank-coins',-26,.15),(27.60,'blood-night',-26,.15),
    (28.48,'whoosh',-22,-.2),(29.88,'card-place-2',-28,.15),
    (31.77,'whoosh',-26,0),(32.95,'cheer',-24,-.12),(33.13,'fanfare',-23,.1)
]:
    put(fx,load('sfx/'+name),at,db,pan,.08)

mix=voice+bed+fx
mix[-rate//2:]*=np.linspace(1,0,rate//2)[:,None]
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-',
    '-af','alimiter=limit=0.83:level=false:latency=true,loudnorm=I=-15:TP=-1.8:LRA=9,aresample=48000',
    '-c:a','pcm_s24le',str(work/'trailer-mix.wav')],input=mix.astype('<f4').tobytes(),check=True)
