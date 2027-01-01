"""Render the original portfolio energy sequence. Requires numpy, Pillow and ffmpeg."""
import math
import random
import subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

W, H, FPS, COUNT = 960, 540, 30, 105
root = Path(__file__).resolve().parents[1]
out = root / 'public' / 'energy-intro.mp4'
out.parent.mkdir(exist_ok=True)
proc = subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo',
    '-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264',
    '-preset','fast','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart',str(out)], stdin=subprocess.PIPE)
yy, xx = np.mgrid[0:H,0:W].astype(np.float32)
nx, ny = (xx-W/2)/(H/2), (yy-H/2)/(H/2)
rad = np.sqrt(nx*nx+ny*ny)
angle = np.arctan2(ny,nx)
rng = random.Random(41)
stars = [(rng.random(),rng.random(),rng.uniform(.5,2),rng.random()*6.28) for _ in range(260)]
sparks = [(rng.random()*math.tau,rng.uniform(.2,1.4),rng.uniform(-.5,.5)) for _ in range(230)]
for f in range(COUNT):
    t = f/(COUNT-1)
    fade = min(1, t*9, (1-t)*8)
    blue = np.exp(-((nx + .95*(1-t)**1.7)**2*2.2 + ny**2*2.8))
    red = np.exp(-((nx - .95*(1-t)**1.7)**2*2.2 + ny**2*2.8))
    wave = np.maximum(0, np.cos(18*rad - 9*t + 3*np.sin(angle*3+rad*2)))**18
    texture = wave * np.exp(-rad*1.9) * (.35+.65*t)
    base = np.zeros((H,W,3),np.float32)
    base[:,:,0] = 5 + 45*red + 36*texture
    base[:,:,1] = 5 + 21*blue + 10*texture
    base[:,:,2] = 17 + 71*blue + 30*red + 65*texture
    img = Image.fromarray(np.uint8(np.clip(base*max(.25,fade),0,255)))
    fx = Image.new('RGB',(W,H)); d = ImageDraw.Draw(fx)
    for k in range(-12,13):
        x = W/2+k*45
        d.line([(x,H*.55),(W/2+k*110,H)],fill=(15,17,39),width=1)
    for k in range(1,8):
        y = H*.55+(k/8)**2*H*.45
        d.line([(0,y),(W,y)],fill=(15,17,39))
    for a,b,size,phase in stars:
        x,y = int(a*W),int(b*H)
        lum = int((.55+.35*math.sin(phase+t*5))*fade*95)
        d.rectangle((x,y,x+size,y+size),fill=(lum//2,lum//2,lum))
    for side,col in [(-1,(53,152,255)),(1,(255,48,91))]:
        for strand in range(13):
            pts=[]
            for j in range(130):
                u=j/129
                a= u*math.tau*1.35 + t*5 + strand*.115 + (0 if side<0 else math.pi)
                r=(.12+u*1.12)*(1-.22*t)
                cx=W/2+side*W*.24*(1-t)**1.6
                x=cx+math.cos(a)*r*H*.70
                y=H/2+math.sin(a)*r*H*.35+side*math.cos(a)*H*.08
                pts.append((x,y))
            d.line(pts,fill=tuple(int(c*(.35+.45*fade)) for c in col),width=1 if strand%3 else 2)
        for a,r,drift in sparks:
            aa=a+side*t*2
            rr=r*(.3+.7*t)
            x=W/2+side*W*.17*(1-t)+math.cos(aa)*rr*H*.66
            y=H/2+math.sin(aa)*rr*H*.39+drift*15
            z=1+int(r*2)
            d.rectangle((x,y,x+z,y+z),fill=col)
    # Short jagged arcs near the point of convergence.
    for n in range(5):
        pts=[]
        a0=n*math.tau/5+t*3
        for j in range(18):
            u=j/17
            r=18+u*(105+30*math.sin(t*8+n))
            a=a0+u*.8+math.sin(j*4.1+n+t*18)*.055
            pts.append((W/2+math.cos(a)*r,H/2+math.sin(a)*r*.7))
        d.line(pts,fill=(170,152,255),width=2)
    glow=fx.filter(ImageFilter.GaussianBlur(9))
    img=ImageChops.screen(img,glow)
    img=ImageChops.screen(img,fx)
    proc.stdin.write(img.tobytes())
proc.stdin.close()
if proc.wait(): raise RuntimeError('ffmpeg failed')
print(out)
