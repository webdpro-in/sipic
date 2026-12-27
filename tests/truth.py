import cv2,numpy as np,subprocess,sys
from scipy.io import wavfile
S=sys.argv[1];FF=sys.argv[2];W,H,F=1280,720,30;
def scene(bg,tx,c,al,t):
    f=np.full((H,W,3),bg,np.uint8);p=1-(1-min(1,t/.8))**4
    x={'l':90,'c':W//2-14*len(tx)}[al];cv2.putText(f,tx,(x,int(H/2+140*(1-p))),cv2.FONT_HERSHEY_DUPLEX,2.0,c,5,cv2.LINE_AA);cv2.rectangle(f,(90,520),(90+int(500*p),540),c,-1);return f
A=[((245,245,245),'Every rupee counts',(30,30,30),'l'),((40,20,15),'Track it live',(240,240,240),'c'),((60,160,250),'Close in seconds',(20,20,20),'l'),((250,250,250),'Built for finance',(180,60,20),'c'),((25,25,25),'Start today',(255,255,255),'c')]
v=subprocess.Popen([FF,'-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(F),'-i','-','-i',S+'/a.wav','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-shortest',S+'/truth.mp4'],stdin=subprocess.PIPE)
sr=48000;a=np.zeros(15*sr);k=np.arange(int(.2*sr))/sr
for b in np.arange(0,15,.5):a[int(b*sr):int(b*sr)+len(k)]+=np.sin(2*np.pi*70*k)*np.exp(-k*20)*.8
wavfile.write(S+'/a.wav',sr,(a*32767*.8).clip(-32767,32767).astype(np.int16))
for i in range(15*F):
    t=i/F;n=min(4,int(t/3+1e-6));u=t-n*3;c=scene(*A[n],u)
    if n==2 and u<.6: o=scene(*A[1],3+u);c=cv2.addWeighted(o,1-u/.6,c,u/.6,0)
    if n==3 and u<.6: p=u/.6;p=p*p*(3-2*p);s=int(W*p);o=scene(*A[2],3+u);c=np.hstack([o,c])[:,s:s+W]
    if n==4 and u<.4: c=(c*(u/.4)).astype(np.uint8)
    if n==3 and u>2.6: c=(c*((3-u)/.4)).astype(np.uint8)
    v.stdin.write(c.tobytes())
v.stdin.close();v.wait()

# One take, no cuts: a word is replaced, a bar grows into a card and stays, then the card tilts away and a new word stands alone.
import math
v=subprocess.Popen([FF,'-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(F),'-i','-','-c:v','libx264','-crf','16','-pix_fmt','yuv420p',S+'/take.mp4'],stdin=subprocess.PIPE)
def word(f,t,o=1.):
    g=f.copy();cv2.putText(g,t,(W//2-22*len(t),H//2+20),cv2.FONT_HERSHEY_DUPLEX,2.2,(40,30,20),5,cv2.LINE_AA);return cv2.addWeighted(g,o,f,1-o,0)
e=lambda x:max(0,min(1,x))**2*(3-2*max(0,min(1,x)))
for i in range(8*F):
    t=i/F;f=np.full((H,W,3),(250,248,246),np.uint8)
    if t<2: f=word(f,'Orders',e((2-t)/.25) if t>1.75 else 1)
    elif t<6:
        p=e((t-3.9)/.5) ; w=int(120+260*e((t-2)/.4)+240*p);h=int(24+330*p);a=16*e((t-4.2)/.5);c=np.float32([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]);k=math.tan(math.radians(a));c[:,1]*=1+k*c[:,0]/max(1,w);o=e((6-t)/.3)
        g=f.copy();cv2.fillConvexPoly(g,(c+[W/2,H/2]).astype(np.int32),(230,120,40),cv2.LINE_AA);f=cv2.addWeighted(g,o,f,1-o,0)
    else: f=word(f,'Delivered',e((t-6)/.3))
    v.stdin.write(f.tobytes())
v.stdin.close();v.wait()
