"""Package editable draw bodies, scenes and audio, with no rendered video."""
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path('dist/motion-library')
archive = root.parent / 'Cutroom-374-sources.zip'
items = json.loads((root / 'index.json').read_text())
assert len({x['id'] for x in items}) == 374
with ZipFile(archive, 'w', ZIP_DEFLATED) as out:
    out.write('scripts/motion-library/README.md', 'README.md')
    out.write(root / 'index.json', 'index.json')
    for item in items:
        name = item['id']
        assert name.isalnum()
        data = json.loads((root / (name + '.json')).read_text())
        scene = data['scene']
        encoded = json.dumps(scene, ensure_ascii=False, separators=(',', ':')).encode()
        assert scene['id'] == name and hashlib.sha256(encoded).hexdigest() == data['sourceHash']
        out.writestr(name + '/scene.json', encoded)
        out.writestr(name + '/' + name + '.draw.js', scene['objects'][0]['draw'])
        track = Path('skills/motion-director/recipes') / name / 'beat.wav'
        if track.exists():
            out.write(track, name + '/beat.wav')
with ZipFile(archive) as out:
    assert out.testzip() is None
    print(archive, len(out.namelist()), archive.stat().st_size)
