"""Create anonymized frame strips from previously rendered catalog samples."""
from pathlib import Path
import subprocess,json
d=Path('dist/reuse-qa/blind')
rows=json.loads((d/'keys.json').read_text())
def frames(key):
    return subprocess.check_output(['ffmpeg','-v','error','-i',f'dist/motion-library/{key}.mp4','-vf','fps=2/3,scale=224:126','-frames:v','4','-f','rawvideo','-pix_fmt','rgb24','-'])
for row in rows:
    choices=[row['old'][0],row['next'][0]]
    if row['flip']:choices.reverse()
    subprocess.run(['ffmpeg','-v','error','-f','rawvideo','-s','224x126','-pixel_format','rgb24','-i','-','-vf','tile=4x2:padding=2','-frames:v','1','-y',d/f"{row['i']}.jpg"],input=b''.join(map(frames,choices)),check=True)
(d/'lines.json').write_text(json.dumps([x['goal'] for x in rows],ensure_ascii=False))
