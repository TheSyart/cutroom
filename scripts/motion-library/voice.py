"""Build a beat and six Mandarin spoken cues using the local macOS voice."""
import math,struct,subprocess,tempfile,wave
from pathlib import Path
rate=24000
with tempfile.TemporaryDirectory() as tmp, wave.open('dist/motion-library/beat.wav','wb') as output:
 output.setparams((1,2,rate,0,'NONE','NONE'))
 for word,f in zip('风起云开天亮',[262,330,392,440,494,523]):
  a=Path(tmp)/'word.aiff'
  subprocess.run(['say','-v','Tingting','-r','175','-o',a,word],check=True)
  data=subprocess.check_output(['ffmpeg','-v','error','-i',a,'-af','silenceremove=start_periods=1:start_threshold=-46dB','-ar',str(rate),'-ac','1','-f','s16le','-'])
  v=[s[0] for s in struct.iter_unpack('<h',data)]
  assert len(v)>100
  for i in range(rate):
   t=i/rate
   s=math.sin(2*math.pi*f*t)*2300*math.exp(-4*t)+4100*math.sin(2*math.pi*74*t)*math.exp(-21*t)
   output.writeframesraw(struct.pack('<h',int(s+(v[i]*.77 if i<len(v) else 0))))
