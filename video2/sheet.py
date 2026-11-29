# Contact sheet with timestamps: py sheet.py <clip> <start> <end> <step> [width]
import subprocess, sys, pathlib
from PIL import Image, ImageDraw
clip, a, b, step = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4])
w = int(sys.argv[5]) if len(sys.argv) > 5 else 320
here = pathlib.Path(__file__).parent
src = here / 'px' / f'{clip}.mp4'
tiles = []
t = a
while t <= b + 1e-6:
    out = here / 'stills' / f'_{clip}_{t:06.1f}.png'
    out.parent.mkdir(exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t}', '-i', str(src), '-frames:v', '1', '-vf', f'scale={w}:-1', str(out)], check=True)
    im = Image.open(out).convert('RGB'); d = ImageDraw.Draw(im); d.rectangle([0, 0, 64, 18], fill='black'); d.text((4, 3), f'{t:.1f}s', fill='yellow')
    tiles.append(im); t += step
cols = 6 if w <= 320 else 4
rows = (len(tiles) + cols - 1) // cols
tw, th = tiles[0].size
sheet = Image.new('RGB', (tw * cols, th * rows), 'white')
for i, im in enumerate(tiles): sheet.paste(im, ((i % cols) * tw, (i // cols) * th))
sheet.save(here / 'stills' / f'sheet_{clip}.png'); print(here / 'stills' / f'sheet_{clip}.png', len(tiles))
