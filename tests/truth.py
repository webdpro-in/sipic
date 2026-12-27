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
