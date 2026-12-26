import numpy as np, wave
SR=44100; INTRO,L1,LD,END=1.6,1.8,2.1,2.4; N=10
starts=[INTRO]+[INTRO+L1+(i-1)*LD for i in range(1,N)]; T=INTRO+L1+(N-1)*LD+END
n=int(T*SR); t=np.arange(n)/SR; out=np.zeros(n)
rng=np.random.default_rng(3)
bpm=96; beat=60/bpm
def env(x,a,d): return np.minimum(x/a,1)*np.exp(-np.maximum(x-a,0)/d)
# akorlar: Am F C G (frekans kökleri)
ch=[[220,261.6,329.6],[174.6,220,261.6],[261.6,329.6,392],[196,246.9,293.7]]
bar=beat*4
for k in range(int(T/bar)+1):
    s=int(k*bar*SR); e=min(n,int((k+1)*bar*SR)); tt=t[s:e]-k*bar
    for f in ch[k%4]:
        out[s:e]+=0.05*(np.sin(2*np.pi*f*tt)+0.3*np.sin(2*np.pi*2*f*tt))*np.minimum(tt/0.3,1)*np.minimum((bar-tt)/0.2,1)
    # arpej
    for j in range(8):
        f=ch[k%4][j%3]*2; st=int((k*bar+j*beat/2)*SR); ln=int(0.35*SR)
        if st+ln<n: x=np.arange(ln)/SR; out[st:st+ln]+=0.045*np.sin(2*np.pi*f*x)*np.exp(-x/0.12)
# davul: intro'dan sonra
b=0
while b*beat<T:
    tb=b*beat; s=int(tb*SR)
    if tb>INTRO-0.05:
        ln=int(0.25*SR); x=np.arange(min(ln,n-s))/SR
        out[s:s+len(x)]+=0.5*np.sin(2*np.pi*(50+80*np.exp(-x/0.03))*x)*np.exp(-x/0.12)
        hs=int((tb+beat/2)*SR); hl=int(0.05*SR)
        if hs+hl<n: out[hs:hs+hl]+=0.06*rng.standard_normal(hl)*np.exp(-np.arange(hl)/SR/0.012)
        if b%2==1:
            sl=int(0.18*SR); x=np.arange(min(sl,n-s))/SR
            out[s:s+len(x)]+=0.14*rng.standard_normal(len(x))*np.exp(-x/0.06)
    b+=1
# geçiş "vuuş"
for st in starts[1:]:
    s=int((st-0.25)*SR); ln=int(0.6*SR); x=np.arange(ln)/SR
    if s+ln<n:
        no=rng.standard_normal(ln); k=np.cumsum(no); k-=np.convolve(k,np.ones(40)/40,'same'); 
        out[s:s+ln]+=0.12*no*np.sin(np.pi*x/0.6)**2
# son vurgu
s=int(starts[-1]*SR); ln=int(1.5*SR); x=np.arange(ln)/SR
out[s:s+ln]+=0.35*np.sin(2*np.pi*55*x)*np.exp(-x/0.5)
out*=np.minimum(1,(T-t)/1.0)
out=out/np.max(np.abs(out))*0.85
st=np.stack([out,out],1)
with wave.open(__import__('sys').argv[1],'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st*32767).astype(np.int16).tobytes())
print(T)
