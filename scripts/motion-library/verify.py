"""Decode the local sample pack. Similarity alerts require independent disposition."""
import hashlib, itertools, json, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

root=Path('dist/motion-library')
ids=sys.argv[1:] or [s['id'] for s in json.loads((root/'index.json').read_text())]
assert ids and len(set(ids))==len(ids)
hashes={}
report={}
for name in ids:
    assert name.isalnum()
    video=root/(name+'.mp4')
    receipt=json.loads((root/(name+'.json')).read_text())
    assert receipt['id']==name==receipt['scene']['id']
    for ext,key in [('mp4','videoHash'),('webp','posterHash')]:
        assert hashlib.sha256(video.with_suffix('.'+ext).read_bytes()).hexdigest()==receipt[key]
    meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',video]))['streams']
    v=next(s for s in meta if s['codec_type']=='video')
    assert (v['width'],v['height'],v['r_frame_rate'])==(1920,1080,'30/1')
    if (Path('skills/motion-director/recipes')/name/'beat.wav').exists():
        assert any(s['codec_type']=='audio' and float(s['duration'])>=5.9 for s in meta)
    data=subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',video,'-vf','scale=160:90','-pix_fmt','rgb24','-f','rawvideo','-'])
    frames=np.frombuffer(data,np.uint8).reshape(-1,90,160,3)
    assert len(frames)==receipt['scene']['durationFrames']
    assert frames.max(axis=(1,2,3)).min()>8
    times=np.linspace(0,len(frames)-1,24).astype(int)
    gray=frames[times].mean(axis=3)
    grid=gray.reshape(24,9,10,10,16).mean(axis=(2,4))[:,:8,:9]
    hashes[name]=grid[:,:,1:]>grid[:,:,:-1]
    motion=np.abs(np.diff(gray,axis=0)).mean(axis=(1,2))
    report[name]=dict(sha256=receipt['videoHash'],frames=len(frames),bytes=video.stat().st_size,lowMotionIntervals=np.where(motion<.05)[0].tolist())
    sheet=Image.new('RGB',(960,360))
    for j,i in enumerate(times):
        sheet.paste(Image.fromarray(frames[i]),(j%6*160,j//6*90))
    sheet.save(root/(name+'.strip.jpg'),quality=90)
assert len(set(v['sha256'] for v in report.values()))==len(ids)
pairs=[]
for a,b in itertools.combinations(ids,2):
    distance=np.count_nonzero(hashes[a]!=hashes[b],axis=(1,2))
    pairs.append(dict(a=a,b=b,mean=float(distance.mean()),alert=bool((distance<=6).sum()>=20)))
(root/'decode-report.json').write_text(json.dumps(dict(files=report,pairs=sorted(pairs,key=lambda p:p['mean'])),indent=2))
print(len(report),'videos',sum(r['frames'] for r in report.values()),'frames',len(pairs),'pairs',sum(p['alert'] for p in pairs),'alerts')
