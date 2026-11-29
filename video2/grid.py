# Half-size frames with a 100 px source grid, to read UI coordinates.  py grid.py clip:t clip:t ...
import subprocess, sys, pathlib
from PIL import Image, ImageDraw
here = pathlib.Path(__file__).parent
tiles = []
for arg in sys.argv[1:]:
    clip, t = arg.split(':')
    out = here / 'stills' / f'_g_{clip}_{t}.png'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', t, '-i', str(here / 'px' / f'{clip}.mp4'), '-frames:v', '1', '-vf', 'scale=952:-1', str(out)], check=True)
    im = Image.open(out).convert('RGB'); d = ImageDraw.Draw(im)
    for x in range(0, 1904, 100): d.line([(x / 2, 0), (x / 2, im.height)], fill=(255, 0, 0) if x % 500 == 0 else (255, 160, 160), width=1); d.text((x / 2 + 2, 2), str(x), fill='red')
    for y in range(0, 910, 100): d.line([(0, y / 2), (im.width, y / 2)], fill=(255, 0, 0) if y % 500 == 0 else (255, 160, 160), width=1); d.text((2, y / 2 + 2), str(y), fill='red')
    d.rectangle([800, 0, 952, 16], fill='black'); d.text((804, 2), f'{clip} {t}s', fill='yellow')
    tiles.append(im)
w, h = tiles[0].size
cols = 2
sheet = Image.new('RGB', (w * cols, h * ((len(tiles) + 1) // cols)), 'white')
for i, im in enumerate(tiles): sheet.paste(im, ((i % cols) * w, (i // cols) * h))
sheet.save(here / 'stills' / 'grid.png'); print('ok', len(tiles))
