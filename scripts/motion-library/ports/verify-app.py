"""Check exported 6-frame samples. Pass built-in matrix ordinary.json file(s) as arguments."""
import hashlib,json,shutil,subprocess,sys
from pathlib import Path
from PIL import Image,ImageDraw

root=Path('dist/motion-ports')
out=root/'app-acceptance'
out.mkdir(exist_ok=True)
index=json.loads(Path('packages/core/src/editing/reuse/port-lock.json').read_text())
matrix={}
for filename in sys.argv[1:]:
    for item in json.loads(Path(filename).read_text()):
        assert item['frames']>=2 and item['scene'] and item['revision']>0
        matrix[item['id']]=item
sheet=Image.new('RGB',(10*160,11*108),'#141414')
draw=ImageDraw.Draw(sheet)
rows={}
files=[]
for batch in range(6):
    src=root/f'P{batch}-app.json'
    receipt=json.loads(src.read_text())
    ids=receipt['ids']
    assert receipt['output']['kind']=='done' and ids==receipt['posters']
    assert len(set(receipt['scenes']))==len(ids)==len(receipt['version'])
    movie=Path(receipt['output']['path'])
    target=out/f'P{batch}.mp4'
    shutil.copyfile(movie,target)
    shutil.copyfile(src,out/src.name)
    files.append({'name':target.name,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()})
    data=subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',str(target),'-vf','scale=160:90','-pix_fmt','rgb24','-f','rawvideo','-'])
    stride=160*90*3
    assert len(data)==len(ids)*6*stride
    for i,key in enumerate(ids):
        ref=receipt['version'][i]
        assert ref['id']==key and key not in rows
        if key in matrix: assert matrix[key]['ref']==ref
        start=i*6*stride
        frames=[data[start+j*stride:start+(j+1)*stride] for j in range(6)]
        x,y=len(rows)%10*160,len(rows)//10*108
        sheet.paste(Image.frombytes('RGB',(160,90),frames[3]),(x,y))
        draw.text((x+4,y+91),key,fill='white')
        rows[key]=dict(batch=batch,firstFrame=i*6,unique=len(set(frames)),scene=receipt['scenes'][i],ref=ref,pack=index[key]['digest'],internal=matrix.get(key))
assert len(rows)==101 and rows.keys()==index.keys()
sheet.save(out/'sheet.jpg',quality=92)
(out/'files.txt').write_text(''.join("file '"+f['name']+"'\n" for f in files))
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-i',str(out/'files.txt'),'-an','-c:v','copy',str(out/'all.mp4')],check=True)
(out/'results.json').write_text(json.dumps(dict(exports=files,effects=rows),indent=2))
print('exported',len(rows),'internal',len(matrix),'static',[k for k,v in rows.items() if v['unique']==1])
assert all(v['unique'] > 1 for v in rows.values())
if sys.argv[1:]: assert rows.keys()==matrix.keys()
