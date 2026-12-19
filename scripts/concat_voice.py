"""Concatenate one hero's voice lines into MP3 files (≤ 5 MB, ≥ 5 s each).

Usage: python3 scripts/concat_voice.py <slug>   (requires ffmpeg/ffprobe)
Output: data/quotes/<slug>/concat/<slug>-01.mp3, -02.mp3, ...

Skipped: the "Interactions" section (several voices per file) and skin variants (other voice actors).
"""
import json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MAX_BYTES = 5 * 1000 * 1000
MIN_SECONDS = 5
BITRATE = 128_000  # CBR, so size ≈ duration × bitrate / 8
GAP = 0.3  # silence between lines, seconds
MAX_SECONDS = 0.95 * MAX_BYTES * 8 / BITRATE  # 5 % margin for MP3 framing


def duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)],
                         capture_output=True, text=True, check=True).stdout
    return float(out)


def voice_files(folder):
    data = json.loads((folder / 'quotes.json').read_text())
    names = dict.fromkeys(a for s in data['sections'] if s['title'] != 'Interactions'
                          for q in s['quotes'] for a in q.get('audio', []))
    return [folder / n for n in names if (folder / n).exists()]


def chunks(clips):
    """Greedy split under MAX_SECONDS; a trailing chunk under MIN_SECONDS joins the previous one."""
    out, cur, total = [], [], 0.0
    for path, secs in clips:
        if cur and total + secs + GAP > MAX_SECONDS:
            out.append(cur)
            cur, total = [], 0.0
        cur.append(path)
        total += secs + GAP
    if cur:
        if out and total < MIN_SECONDS:
            out[-1] += cur
        else:
            out.append(cur)
    return out


def encode(paths, dest):
    inputs = [arg for p in paths for arg in ('-i', str(p))]
    graph = ''.join(f'[{i}:a]aformat=sample_rates=44100:channel_layouts=mono,apad=pad_dur={GAP}[a{i}];' for i in range(len(paths)))
    graph += ''.join(f'[a{i}]' for i in range(len(paths))) + f'concat=n={len(paths)}:v=0:a=1[out]'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', graph, '-map', '[out]',
                    '-c:a', 'libmp3lame', '-b:a', str(BITRATE), str(dest)], check=True)


def main(slug):
    folder = ROOT / 'data/quotes' / slug
    clips = [(p, duration(p)) for p in voice_files(folder)]
    if sum(s for _, s in clips) < MIN_SECONDS:
        sys.exit(f'{slug}: less than {MIN_SECONDS}s of voice audio')
    out_dir = folder / 'concat'
    out_dir.mkdir(exist_ok=True)
    for old in out_dir.glob('*.mp3'):
        old.unlink()
    for i, paths in enumerate(chunks(clips), 1):
        dest = out_dir / f'{slug}-{i:02d}.mp3'
        encode(paths, dest)
        size, secs = dest.stat().st_size, duration(dest)
        assert size <= MAX_BYTES and secs >= MIN_SECONDS, f'{dest.name}: {size} bytes, {secs:.1f}s'
        print(f'{dest.relative_to(ROOT)}: {len(paths)} lines, {secs:.0f}s, {size / 1e6:.2f} MB')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
