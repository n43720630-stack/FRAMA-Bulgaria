"""H2: видео с искри -> безшевен цикъл без звук и постер.

  python3 scripts/loop.py media-src/h2-iskri.mp4

Изравнява яркостта, спира лекото местене на диска, прелива края в началото и обръща кадъра,
за да летят искрите надясно, а тъмната част да остане под текста.
"""
import os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

W, H, FADE, FPS = 1600, 900, 24, 25
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "media", "h2")

with tempfile.TemporaryDirectory() as t, ThreadPoolExecutor(4) as ex:
    subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-vsync", "0", "-q:v", "1", t + "/%04d.jpg"], check=True)
    src = [f"{t}/{f}" for f in sorted(os.listdir(t))]; n = len(src)
    grey = list(ex.map(lambda p: np.asarray(Image.open(p).convert("L"), np.float32), src))
    # дискът напредва по профила: мери се по осреднени кадри (без искрите) и се връща на едно място
    small = np.stack([g[0:400:4, 600:1360:4] for g in grey]); run = np.cumsum(np.pad(small, ((5, 4), (0, 0), (0, 0)), mode="edge"), 0); soft = (run[9:] - run[:-9]) / 9
    ref = soft[n // 2]; lag = range(-34, 35)
    def disc(i):
        cost = [np.abs(soft[i][:, max(0, d):190 + min(0, d)] - ref[:, max(0, -d):190 + min(0, -d)]).mean() for d in lag]
        return lag[int(np.argmin(cost))] * 4
    raw = np.array(list(ex.map(disc, range(n))), float); ax = np.arange(n); move = np.polyval(np.polyfit(ax, raw, 3), ax)
    light = np.array([g.mean() for g in grey]); pad = np.pad(light, 6, mode="edge"); light = np.convolve(pad, np.ones(13) / 13, "valid"); aim = np.median(light)
    print(f"дискът се мести от {move[0]:.0f} до {move[-1]:.0f} px, яркост {light.min():.0f}-{light.max():.0f} -> {aim:.0f}")
    edge = int(np.abs(move).max()) + 4; cw = 1920 - 2 * edge; ch = cw * 9 / 16
    def frame(i):
        im = np.asarray(Image.open(src[i]).convert("RGB"), np.float32) / 255
        # над профила картината се мести с диска, при допира и надолу стои на място
        yy = np.arange(1080); k = np.clip((562 - yy) / 165, 0, 1); k = k * k * (3 - 2 * k); xs = np.arange(1920)[None] + (move[i] * k)[:, None]
        x0 = np.clip(np.floor(xs).astype(int), 0, 1918); fx = np.clip(xs - x0, 0, 1)[..., None]; rows = yy[:, None]
        im = im[rows, x0] * (1 - fx) + im[rows, x0 + 1] * fx
        im = Image.fromarray((np.clip(im, 0, 1) * 255 + 0.5).astype(np.uint8))
        a = np.asarray(im.resize((W, H), Image.LANCZOS, (edge, 1080 - ch, edge + cw, 1080)), np.float32) / 255
        g = aim / light[i]; a = np.clip(a * g, 0, 1) if g < 1 else 1 - (1 - a) ** (1 + (g - 1) * 0.9)
        return a[:, ::-1]
    fr = list(ex.map(frame, range(n))); m = n - FADE; out = []
    for i in range(m):
        if i < FADE:
            k = i / FADE; k = k * k * (3 - 2 * k); a = fr[m + i] * (1 - k) + fr[i] * k
        else: a = fr[i]
        out.append((a * 255 + 0.5).astype(np.uint8))
os.makedirs(OUT, exist_ok=True)
def enc(name, vf, size, limit):
    for crf in range(23, 40, 2):
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an", "-vf", vf, "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-pix_fmt", "yuv420p", "-movflags", "+faststart", f"{OUT}/{name}.mp4"], stdin=subprocess.PIPE)
        for a in out: p.stdin.write(a.tobytes())
        p.stdin.close(); p.wait(); mb = os.path.getsize(f"{OUT}/{name}.mp4") / 1e6
        if mb <= limit: break
    print(f"{name}: {len(out)} кадъра, {len(out) / FPS:.1f} s, crf {crf}, {mb:.2f} MB (лимит {limit})")
with ThreadPoolExecutor(2) as ex: list(ex.map(lambda a: enc(*a), [("iskri", "null", 0, 2.9), ("iskri-s", "crop=506:900:560:0,scale=540:960", 0, 1.2)]))
Image.fromarray(out[0]).save(f"{OUT}/iskri.webp", quality=78, method=6)
d = lambda a, b: float(np.abs(a.astype(np.float32) - b).mean()); print("скок на шева %.1f, обичайна разлика %.1f" % (d(out[-1], out[0]), np.median([d(out[i], out[i + 1]) for i in range(0, len(out) - 1, 9)])))
Image.fromarray(np.vstack([np.hstack([o[::3, ::3] for o in (out[0], out[12], out[24])]), np.hstack([o[::3, ::3] for o in (out[52], out[80], out[-1])])])).save(sys.argv[2] if len(sys.argv) > 2 else "/dev/null", "PNG")
