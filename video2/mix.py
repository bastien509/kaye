"""Mixes narration (voice/*.mp3 at the offsets in timeline.js) + soft whooshes on scene changes, normalises to -16 LUFS,
muxes with out/video.mp4 and writes the English .srt.   usage: py mix.py"""
import json, pathlib, re, subprocess

HERE = pathlib.Path(__file__).parent
TL = (HERE / 'timeline.js').read_text(encoding='utf-8')
VO = [(m[0], float(m[1]), float(m[2]), m[3]) for m in re.findall(r"\['(v\d_\w+)', ([\d.]+), ([\d.]+), [\"'](.+?)[\"']\],", TL)]
END = float(re.search(r'const END = ([\d.]+)', TL).group(1))
SCENES = [float(a) for a in re.findall(r's\d+: \[([\d.]+), [\d.]+\]', TL)][1:]  # scene starts after the first
assert len(VO) == 9, VO
(HERE / 'audio').mkdir(exist_ok=True)

# soft pink-noise whoosh (0.7 s, swelling then fading)
whoosh = HERE / 'audio' / 'whoosh.wav'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'anoisesrc=color=pink:amplitude=0.25:duration=0.7:sample_rate=48000',
                '-af', 'highpass=f=300,lowpass=f=5000,afade=t=in:d=0.35,afade=t=out:st=0.35:d=0.35,volume=0.35', '-ac', '2', str(whoosh)], check=True)

inputs, parts = [], []
for i, (vid, start, dur, _) in enumerate(VO):
    inputs += ['-i', str(HERE / 'voice' / f'{vid}.mp3')]
    ms = int(start * 1000)
    parts.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[a{i}]')
n = len(VO)
for j, s in enumerate(SCENES):
    inputs += ['-i', str(whoosh)]
    ms = int(max(0, s - 0.2) * 1000)
    parts.append(f'[{n + j}:a]adelay={ms}|{ms}[w{j}]')
labels = ''.join(f'[a{i}]' for i in range(n)) + ''.join(f'[w{j}]' for j in range(len(SCENES)))
parts.append(f'{labels}amix=inputs={n + len(SCENES)}:normalize=0,apad=whole_dur={END},atrim=0:{END},loudnorm=I=-16:TP=-1.5:LRA=11[mix]')
mix = HERE / 'audio' / 'mix.m4a'
subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(parts), '-map', '[mix]', '-c:a', 'aac', '-b:a', '192k', str(mix)], check=True)

out = HERE / 'out' / 'Kaye_BuildHybridAI_demo_v2.mp4'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(HERE / 'out' / 'video.mp4'), '-i', str(mix), '-map', '0:v', '-map', '1:a',
                '-c:v', 'copy', '-c:a', 'copy', '-shortest', '-movflags', '+faststart', str(out)], check=True)

# subtitles: same split-by-length cues as the burned-in captions
def ts(x):
    h, r = divmod(x, 3600); m, s = divmod(r, 60)
    return f'{int(h):02}:{int(m):02}:{int(s):02},{int(round((s % 1) * 1000)):03}'
cues = []
for _, start, dur, text in VO:
    segs = [s.strip() for s in text.split('|')]
    total = sum(len(s) for s in segs); at = start
    for s in segs:
        d = dur * len(s) / total; cues.append((at, at + d, s)); at += d
srt = '\n'.join(f'{i + 1}\n{ts(a)} --> {ts(b)}\n{t}\n' for i, (a, b, t) in enumerate(cues))
(HERE / 'out' / 'Kaye_BuildHybridAI_demo_v2.en.srt').write_text(srt, encoding='utf-8')
print('wrote', out, 'and', len(cues), 'subtitle cues')
