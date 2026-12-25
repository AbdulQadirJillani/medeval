"""Turns what scripts/map-film.js saved into the map film's pictures and their measurements."""
import base64, io, json, sys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
shot = json.loads(Path(sys.argv[1]).read_text())
pictures = {name: Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))) for name, url in shot['pictures'].items()}

# The route's pictures are empty around the line, so only that part is kept
boxes = [pictures[f'map-route-{theme}'].getbbox() for theme in ('light', 'dark')]
box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))

for name, picture in pictures.items():
    if '-route-' in name:
        picture = picture.crop(box)
    file = root / f'public/homepage/{name}.webp'
    picture.save(file, quality=80, method=6)
    print(file.name, picture.size, f'{file.stat().st_size // 1024} KB')

pin, close = pictures['map-pin'], shot['close']
sharpness = pictures['map-close-light'].width / close['w']
(root / 'app/_Homepage/films/mapPicture.json').write_text(json.dumps({
    'width': shot['width'], 'height': shot['height'], 'tower': shot['tower'], 'end': shot['end'],
    'close': close,
    'route': {
        'x': round(close['x'] + box[0] / sharpness, 1), 'y': round(close['y'] + box[1] / sharpness, 1),
        'w': round((box[2] - box[0]) / sharpness, 1), 'h': round((box[3] - box[1]) / sharpness, 1),
    },
    'pin': {'w': pin.width, 'h': pin.height},
    'line': 'M' + ' L'.join(f'{x} {y}' for x, y in shot['line']),
}, indent=2) + '\n')
