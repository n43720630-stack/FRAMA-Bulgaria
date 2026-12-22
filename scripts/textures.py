"""H3 -> текстури за 3D материала.

Вход: три квадратни изображения от Higgsfield. Изход в public/media/tex/:
  steel.webp  (и steel-s.webp за телефон) R = шлифована стомана, G = валцован метал (сива карта на детайла, средно 0.5)
  heat.webp   цвят от нагряване спрямо чистия метал: x = от студено към шева, y = по метала; записано е sqrt(отношение / 2)

  python3 scripts/textures.py brushed.png mill.png heat.png
"""
import sys, os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "media", "tex")

def load(p, n, trim=0.06):
    """trim: по краищата на генерираните картини често има по-светла ивица"""
    im = Image.open(p).convert("RGB"); w, h = im.size; k = int(w * trim)
    return np.asarray(im.crop((k, k, w - k, h - k)).resize((n, n), Image.LANCZOS), np.float32) / 255

def blur(a, s):
    """Гаусово размазване с превъртане по краищата (през FFT), за да не се появи нов ръб."""
    f = [np.fft.fftfreq(n) for n in a.shape[:2]]
    g = np.exp(-2 * (np.pi * s) ** 2 * (f[0][:, None] ** 2 + f[1][None, :] ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(a, axes=(0, 1)) * (g if a.ndim == 2 else g[..., None]), axes=(0, 1)))

def seamless(a, axes=(0, 1), w=0.18):
    """Премества картината на половина и прелива старите ръбове, които вече са в средата, с оригинала."""
    for ax in axes:
        n = a.shape[ax]; k = int(n * w); r = np.roll(a, n // 2, ax)
        m = np.zeros(n, np.float32); t = np.linspace(0, 1, k); s = t * t * (3 - 2 * t)
        m[n // 2 - k:n // 2] = s; m[n // 2:n // 2 + k] = s[::-1]
        m = m.reshape([-1 if i == ax else 1 for i in range(a.ndim)])
        a = r * (1 - m) + a * m
    return a

def detail(p, n, gain, low):
    """Само релефът на метала: общото осветление се маха, иначе плочките ще се виждат."""
    g = load(p, n).mean(2); g = seamless(g - blur(g, n * low))
    return np.clip(0.5 + g / (g.std() + 1e-6) * gain, 0, 1)

def edge(a, ax):
    """Скок на ръба спрямо обичайната разлика между съседни пиксели. Около 1 = не се вижда."""
    b = np.moveaxis(a, ax, 0); return float(np.abs(b[0] - b[-1]).mean() / (np.abs(np.diff(b, axis=0)).mean() + 1e-6))

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    brushed, mill = detail(sys.argv[1], 1024, 0.17, 0.06), detail(sys.argv[2], 1024, 0.18, 0.1)
    print("ръб шлифована x/y %.2f %.2f, валцована x/y %.2f %.2f" % (edge(brushed, 1), edge(brushed, 0), edge(mill, 1), edge(mill, 0)))
    steel = Image.fromarray((np.dstack([brushed, mill, np.full_like(mill, 0.5)]) * 255).astype(np.uint8))
    steel.save(os.path.join(OUT, "steel.webp"), quality=76, method=6)
    steel.resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, "steel-s.webp"), quality=76, method=6)  # за телефон
    if len(sys.argv) > 3:
        im = Image.open(sys.argv[3]).convert("RGB"); w, h = im.size
        # най-горната ивица: сиво -> сламено -> бронз -> виолетово -> синьо -> бледо синьо, истинският ред към шева
        a = np.asarray(im.crop((int(w * .06), int(h * .150), int(w * .94), int(h * .300))).resize((512, 256), Image.LANCZOS), np.float32) / 255
        a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
        cold = blur(np.tile(a[:14].mean(0)[None], (8, 1, 1)), 26)[:1]           # осветлението по дължината
        ratio = seamless(np.clip(a / cold, 0, 2), axes=(1,))
        t = np.linspace(0, 1, 256)[:, None, None]; k = np.clip(t / .08, 0, 1); ratio = 1 + (ratio - 1) * k  # студеният край е точно без цвят
        Image.fromarray((np.sqrt(ratio.transpose(1, 0, 2) / 2) * 255).round().clip(0, 255).astype(np.uint8)).save(os.path.join(OUT, "heat.webp"), quality=86, method=6)
    for f in sorted(os.listdir(OUT)): print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, "KB")
