"""Render an original blue/red energy convergence. Requires numpy, Pillow and ffmpeg."""
import math
import random
import subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

W, H, FPS, COUNT = 1280, 720, 30, 210
out = Path(__file__).resolve().parents[1] / 'public' / 'energy-intro.mp4'
out.parent.mkdir(exist_ok=True)
proc = subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo',
    '-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264',
    '-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',str(out)], stdin=subprocess.PIPE)
yy, xx = np.mgrid[0:H,0:W].astype(np.float32)
nx, ny = (xx-W/2)/(H/2), (yy-H/2)/(H/2)
rad, angle = np.sqrt(nx*nx+ny*ny), np.arctan2(ny,nx)
rng = random.Random(41)
stars = [(rng.random(),rng.random(),rng.uniform(.5,2),rng.random()*6.28) for _ in range(340)]
sparks = [(rng.random()*math.tau,rng.uniform(.2,1.5),rng.uniform(-.5,.5)) for _ in range(280)]
def smooth(a,b,x):
    q = max(0,min(1,(x-a)/(b-a)))
    return q*q*(3-2*q)
for f in range(COUNT):
    t = f/(COUNT-1)
    converge = smooth(.08,.57,t)
    impact = smooth(.49,.60,t)
    end = 1-smooth(.89,1,t)
    sep = .98*(1-converge)
    blue = np.exp(-((nx+sep)**2*3.4+ny**2*4.5))
    red = np.exp(-((nx-sep)**2*3.4+ny**2*4.5))
    waves = np.maximum(0,np.cos(23*rad-15*t+3*np.sin(angle*4+rad*3)))**22*np.exp(-rad*2)
    violet = np.exp(-rad**2*3)*impact
    base = np.zeros((H,W,3),np.float32)
    base[:,:,0] = 4 + 36*blue + 125*red + 69*violet + 18*waves*impact
    base[:,:,1] = 5 + 65*blue + 12*red + 22*violet + 13*waves
    base[:,:,2] = 15 + 150*blue + 41*red + 130*violet + 50*waves
    img = Image.fromarray(np.uint8(np.clip(base*max(.24,end),0,255)))
    fx = Image.new('RGB',(W,H)); d = ImageDraw.Draw(fx)
    for a,b,size,phase in stars:
        x,y = int(a*W),int(b*H)
        lum = int((.55+.35*math.sin(phase+t*9))*end*110)
        d.rectangle((x,y,x+size,y+size),fill=(lum//2,lum//2,lum))
    # Two distinct rotating energy spheres approach each other.
    if impact < .99:
        for side,col in [(-1,(44,155,255)),(1,(255,43,77))]:
            cx,cy = W/2+side*sep*H/2,H/2
            radius = (75+30*math.sin(t*math.pi))*(1-impact*.7)
            for n in range(17):
                pts=[]
                for j in range(100):
                    u=j/99*math.tau
                    r=radius*(.87+.12*math.sin(u*5+t*20+n))
                    a=u+n*.31+side*t*8
                    pts.append((cx+math.cos(a)*r,cy+math.sin(a)*r*math.cos(n*.17+t*3)))
                d.line(pts,fill=col,width=1 if n%3 else 2)
            d.ellipse((cx-7,cy-7,cx+7,cy+7),fill=(224,235,255))
    if impact > 0:
        # A violet core with twisted filaments and expanding shock rings.
        radius = 95+34*math.sin(t*18)
        for n in range(44):
            pts=[]
            for j in range(110):
                u=j/109
                a=u*math.tau*1.3+n*.145+t*10
                r=radius*(.06+u*1.2)*(1+.10*math.sin(7*a+n))
                pts.append((W/2+math.cos(a)*r*1.35,H/2+math.sin(a)*r*.76))
            col = [(100,112,255),(196,86,255),(255,92,190),(83,192,255)][n%4]
            d.line(pts,fill=col,width=1 if n%3 else 2)
        for k in range(3):
            phase=(t*2.5+k/3)%1
            r=45+phase*440
            d.ellipse((W/2-r,H/2-r*.49,W/2+r,H/2+r*.49),outline=(int(110*(1-phase)),int(90*(1-phase)),int(250*(1-phase))),width=2)
        r=10+7*math.sin(t*37)
        d.ellipse((W/2-r,H/2-r,W/2+r,H/2+r),fill=(236,205,255))
    for side,col in [(-1,(58,160,255)),(1,(255,55,94))]:
        for a,r,drift in sparks:
            aa=a+side*t*4
            rr=r*(.25+.8*t)
            x=W/2+side*sep*H*.5+math.cos(aa)*rr*H*.64
            y=H/2+math.sin(aa)*rr*H*.36+drift*18
            z=1+int(r*2)
            d.rectangle((x,y,x+z,y+z),fill=col)
    img=ImageChops.screen(img,fx.filter(ImageFilter.GaussianBlur(13)))
    img=ImageChops.screen(img,fx)
    proc.stdin.write(img.tobytes())
proc.stdin.close()
if proc.wait(): raise RuntimeError('ffmpeg failed')
print(out)
