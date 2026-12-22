"""H1 видео -> поредица WebP кадри за скрола.

  python3 scripts/frames.py desktop видео.mp4
  python3 scripts/frames.py phone   видео.mp4

Движението идва от видеото. Разгарянето накрая е с код: във видеото то става за 3-4 кадъра
и при скрол би мигнало. Последният кадър е точно #FFFAF0, от което тръгва 3D сцената.
"""
import io, json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

SETS = {"desktop": (120, 1600, 900, 6.0), "phone": (60, 720, 1280, 2.0)}  # брой, ширина, височина, лимит в MB
FLASH = np.array([255, 250, 240], np.float32) / 255
ZOOM = 0.32          # приближаване към дъгата до края
HERE = os.path.dirname(os.path.abspath(__file__))

def smooth(a, b, x):
    t = min(max((x - a) / (b - a), 0.0), 1.0)
    return t * t * (3 - 2 * t)

def arc_of(im):
    """Къде е дъгата: средата на най-ярката точка, в части от кадъра."""
    a = np.asarray(im.resize((160, round(160 * im.height / im.width)), Image.BOX), np.float32).min(2)
    a[int(a.shape[0] * 0.6):] = 0
    w = np.clip(a - a.max() * 0.86, 0, None) ** 2; y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    return (float((x * w).sum() / w.sum()) + 0.5) / a.shape[1], (float((y * w).sum() / w.sum()) + 0.5) / a.shape[0]

def main(kind, video):
    count, w, h, limit = SETS[kind]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    with tempfile.TemporaryDirectory() as tmp, ThreadPoolExecutor(4) as ex:
        subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vsync", "0", "-q:v", "1", os.path.join(tmp, "%05d.jpg")], check=True)
        src = [os.path.join(tmp, f) for f in sorted(os.listdir(tmp))]
        small = list(ex.map(lambda p: Image.open(p).convert("RGB").resize((320, round(320 * h / w)), Image.BOX), src))
        light = [float(np.asarray(s, np.float32).mean()) for s in small]; base = float(np.median(light[: len(light) // 2]))
        cut = next((i for i, v in enumerate(light) if v > base * 1.2), len(src)) - 2   # преди рязкото бяло
        arcs = np.array([arc_of(s) for s in small[: cut + 1]]); pad = np.pad(arcs, ((6, 6), (0, 0)), mode="edge")
        arcs = np.stack([np.convolve(pad[:, k], np.ones(13) / 13, "valid") for k in (0, 1)], 1)
        print(f"{kind}: видео {len(src)} кадъра, ползват се 0-{cut}; дъга от {arcs[0].round(3)} до {arcs[-1].round(3)}")

        def frame(i):
            t = i / (count - 1); n = min(round(t / 0.78 * cut), cut); ax, ay = arcs[n]
            im = Image.open(src[n]).convert("RGB"); W, H = im.size; k = min(W / w, H / h)
            z = 1 + ZOOM * smooth(0, 1.05, t); cw, ch = w * k / z, h * k / z
            px = min(max(ax * W - cw * (ax + (0.5 - ax) * smooth(0, 1, t)), 0), W - cw)
            py = min(max(ay * H - ch * (ay + (0.42 - ay) * smooth(0, 1, t)), 0), H - ch)
            a = np.asarray(im.resize((w, h), Image.LANCZOS, (px, py, px + cw, py + ch)), np.float32) / 255
            d = np.hypot(xx - (ax * W - px) / cw * w, yy - (ay * H - py) / ch * h) / max(w, h)
            grow = smooth(0.55, 1.0, t); r = 0.03 + 0.97 * grow ** 2
            core = np.clip(1.6 * smooth(0.54, 0.78, t) * np.exp(-(d / r) ** 1.4), 0, 1)[..., None]
            halo = np.clip(0.9 * grow ** 1.5 * np.exp(-d / (0.10 + 0.9 * grow)), 0, 1)[..., None]
            a = 1 - (1 - a) * (1 - halo * np.array([0.84, 0.91, 1.0], np.float32))
            a = a * (1 - core) + np.array([1.0, 0.985, 0.95], np.float32) * core
            e = smooth(0.87, 1, t); a = a * (1 - e) + FLASH * e
            return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
        frames = list(ex.map(frame, range(count)))

        def enc(q, im):
            b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=4); return b.getvalue()
        for q in (82, 78, 74, 70, 66, 62, 58, 54, 50):       # качеството се избира по всеки пети кадър
            if sum(map(len, ex.map(lambda f: enc(q, f), frames[::5]))) * 5 / 1e6 <= limit * 0.97: break
        data = list(ex.map(lambda f: enc(q, f), frames)); data[0] = enc(max(q, 80), frames[0])
    flat = io.BytesIO(); Image.new("RGB", (w, h), (255, 250, 240)).save(flat, "WEBP", lossless=True); data[-1] = flat.getvalue()
    out = os.path.join(HERE, "..", "public", "media", "h1", kind); os.makedirs(out, exist_ok=True)
    for i, b in enumerate(data):
        with open(os.path.join(out, f"{i + 1:03d}.webp"), "wb") as f: f.write(b)
    step = [float(np.abs(np.asarray(a.resize((160, 90)), np.float32) - np.asarray(b.resize((160, 90)), np.float32)).mean()) for a, b in zip(frames, frames[1:])]
    print(f"{kind}: {count} кадъра, качество {q}, {sum(map(len, data)) / 1e6:.1f} MB (лимит {limit}), първи кадър {len(data[0]) // 1024} KB, най-голям скок {max(step):.1f} при {step.index(max(step)) + 1}")

if __name__ == "__main__": main(sys.argv[1], sys.argv[2])
