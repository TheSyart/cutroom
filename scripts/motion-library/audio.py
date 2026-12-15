"""Create local speech and synthesised cues for the library."""
import math,struct,subprocess,tempfile,wave
from pathlib import Path
from random import Random
rate=24000
root=Path('skills/motion-director/recipes')
def voice(word):
 with tempfile.TemporaryDirectory() as tmp:
  a=Path(tmp)/'word.aiff'
  subprocess.run(['say','-v','Tingting','-r','200','-o',a,word],check=True)
  data=subprocess.check_output(['ffmpeg','-v','error','-i',a,'-af','silenceremove=start_periods=1:start_threshold=-46dB','-ar',str(rate),'-ac','1','-f','s16le','-'])
  return [s[0] for s in struct.iter_unpack('<h',data)]
def track(id,words,notes):
 samples=[0.]*(6*rate)
 rng=Random(913)
 for at,word in words:
  for i,v in enumerate(voice(word)[:min(len(samples)-int(at*rate),int(.57*rate))]):samples[int(at*rate)+i]=v*.76
 for at,freq in notes:
  for i in range(min(int(rate*.8),len(samples)-int(rate*at))):
   t=i/rate
   samples[int(rate*at)+i]+=math.exp(-t*(8 if freq else 17))*8200*(math.sin(2*math.pi*freq*t) if freq else rng.uniform(-1,1))
 with wave.open(str(root/id/'beat.wav'),'wb') as out:
  out.setparams((1,2,rate,0,'NONE','NONE'))
  out.writeframes(struct.pack('<%dh'%len(samples),*(int(v) for v in samples)))
track('M8',[(i*.62+.15,v) for i,v in enumerate('每一次呼吸都有节奏')],[])
track('M26',[],[(i*.5,82 if i%2==0 else 327) for i in range(12)])
track('M27',[],[(.36,0),(.82,0),(1.32,0),(2.1,659),(2.47,496),(4,392),(4.24,494),(4.52,587),(4.86,784)])
track('A3',[],[(i*.75,86+i*26) for i in range(8)])
track('L58',[],[(i*.5,262*2**((i%7)/7)) for i in range(12)])
