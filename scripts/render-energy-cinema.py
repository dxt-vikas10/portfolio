"""Render a character-free volumetric energy intro with NumPy, Pillow and ffmpeg."""
import math, random, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageChops, ImageFilter

W,H,FPS,N=960,540,60,420
root=Path(__file__).resolve().parents[1]
def smooth(a,b,t):
    x=max(0,min(1,(t-a)/(b-a)))
    return x*x*(3-2*x)
def screen_at(img, patch, x, y):
    x,y=int(x),int(y)
    box=(max(0,x),max(0,y),min(W,x+patch.width),min(H,y+patch.height))
    if box[2]>box[0] and box[3]>box[1]:
        crop=patch.crop((box[0]-x,box[1]-y,box[2]-x,box[3]-y))
        img.paste(ImageChops.screen(img.crop(box),crop),box[:2])

def volume(radius,color,t,seed):
    r=max(3,int(radius))
    y,x=np.mgrid[-r:r+1,-r:r+1].astype(np.float32)/r
    rr=x*x+y*y
    zmax=np.sqrt(np.maximum(0,1-rr))
    density=np.zeros_like(x)
    emission=np.zeros_like(x)
    # Integrate moving, warped density through the volume.
    for z in np.linspace(-.94,.94,13):
        inside=(abs(z)<zmax)
        u=x*4+z*2+t*1.3+seed
        v=y*4-z*1.8-t*.7
        warp=np.sin(v*1.8+np.cos(u*1.4))*1.1
        n=(np.sin(u*2+warp)+np.sin(v*2.6+u*.8)+
           .5*np.sin(u*5-v*3+z*4+t*2)+.25*np.sin(v*11+u*7-z*6))
        cloud=np.clip(.42+n*.19,0,1)**2*inside
        density+=cloud*.095
        emission+=cloud**3*.12
    rim=np.exp(-np.maximum(0,1-rr)*13)*(rr<1)
    lum=np.clip(density*.72+emission*.9+rim*.85,0,1.7)
    lum*=rr<1
    arr=np.stack([np.clip(c*lum+np.maximum(0,lum-.8)*130,0,255) for c in color],axis=2)
    return Image.fromarray(arr.astype('uint8'))

rng=random.Random(81)
dust=[(rng.random(),rng.random(),rng.uniform(.5,2),rng.random()*6.28) for _ in range(360)]
sparks=[(rng.random()*math.tau,rng.uniform(.1,1),rng.random()) for _ in range(230)]
y,x=np.mgrid[-135:135,-240:240].astype(np.float32)
x,y=x/135,y/135
proc=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',str(root/'public/energy-cinema-v5.mp4')],stdin=subprocess.PIPE)
for f in range(N):
    t=f/(N-1)
    merge=smooth(.10,.59,t)
    burst=smooth(.48,.62,t)
    fade=1-.75*smooth(.89,1,t)
    sep=.94*(1-merge)
    blue=np.exp(-((x+sep)**2*3.5+y*y*5))
    red=np.exp(-((x-sep)**2*3.5+y*y*5))
    rad=np.sqrt(x*x+y*y)
    ang=np.arctan2(y,x)
    mist=(.5+.5*np.sin(rad*16-t*18+2*np.sin(ang*3+t*4)))**5*np.exp(-rad*2)*burst
    violet=np.exp(-rad*rad*3)*burst
    base=np.stack([3+30*blue+130*red+90*violet+32*mist,
                   4+75*blue+13*red+25*violet+15*mist,
                   13+180*blue+45*red+150*violet+70*mist],axis=2)
    img=Image.fromarray(np.uint8(np.clip(base*fade,0,255))).resize((W,H),Image.Resampling.BICUBIC)
    glow=Image.new('RGB',(W,H)); d=ImageDraw.Draw(glow)
    for a,b,s,p in dust:
        l=int((.5+.35*math.sin(p+t*8))*100*fade)
        d.ellipse((a*W,b*H,a*W+s,b*H+s),fill=(l//2,l//2,l))
    img=ImageChops.screen(img,glow)
    if burst<1:
        for side,col,seed in [(-1,(48,159,255),1),(1,(255,38,75),4)]:
            cx=W/2+side*sep*H/2
            r=(65+24*math.sin(t*math.pi))*(1-burst*.65)
            patch=volume(r,col,t*8,seed)
            if burst>0: patch=Image.blend(Image.new('RGB',patch.size),patch,1-burst)
            screen_at(img,patch,cx-r,H/2-r)
    if burst>0:
        r=(20+80*smooth(.49,.73,t))*(1-.35*smooth(.88,1,t))
        patch=volume(r,(165,65,255),t*11,7)
        patch=Image.blend(Image.new('RGB',patch.size),patch,burst*fade)
        screen_at(img,patch,W/2-r,H/2-r)
    particles=Image.new('RGB',(W,H)); d=ImageDraw.Draw(particles)
    for side,col in [(-1,(55,155,255)),(1,(255,50,85))]:
        for a,r,k in sparks:
            aa=a+side*t*(3+k*2)
            rr=(.25+r)*H*(.19+.26*burst)
            xx=W/2+side*sep*H/2+math.cos(aa)*rr*1.5
            yy=H/2+math.sin(aa)*rr*.8
            sz=.7+k*2
            c=tuple(int(v*fade*(.35+.65*k)) for v in col)
            d.ellipse((xx,yy,xx+sz,yy+sz),fill=c)
    img=ImageChops.screen(img,particles.filter(ImageFilter.GaussianBlur(3)))
    img=ImageChops.screen(img,particles)
    proc.stdin.write(img.tobytes())
proc.stdin.close()
if proc.wait(): raise RuntimeError('ffmpeg failed')
