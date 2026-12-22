"""Контурите на едрите 3D думи: Sofia Sans Extra Condensed 800 с българските форми (locl). Лиценз на шрифта: OFL."""
import json, sys, io
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
src, out = sys.argv[1], sys.argv[2]
WORDS = {"bed": "ЛЕГЛА", "table": "МАСИ", "fence": "ОГРАДИ", "structure": "НАВЕСИ", "stairs": "СТЪЛБИ"}
f = TTFont(src); f.flavor = None; b = io.BytesIO(); f.save(b)
if "fvar" in f: print("оси", [(a.axisTag, a.minValue, a.defaultValue, a.maxValue) for a in f["fvar"].axes])
gs = f.getGlyphSet(location={"wght": 800} if "fvar" in f else None); order = f.getGlyphOrder(); cap = f["OS/2"].sCapHeight
face = hb.Face(b.getvalue()); font = hb.Font(face)
if "fvar" in f: font.set_variations({"wght": 800})
glyphs, words = {}, {}
r = lambda v: round(v / cap, 4)
for key, w in WORDS.items():
    buf = hb.Buffer(); buf.add_str(w); buf.guess_segment_properties(); buf.language = "bg"; buf.script = "Cyrl"
    hb.shape(font, buf, {"kern": True, "locl": True}); x = 0; row = []
    for i, p in zip(buf.glyph_infos, buf.glyph_positions):
        n = order[i.codepoint]; row.append([n, r(x + p.x_offset)]); x += p.x_advance
        if n not in glyphs:
            pen = DecomposingRecordingPen(gs); gs[n].draw(pen); d = []
            for op, a in pen.value:
                if op == "moveTo": d.append(["M", r(a[0][0]), r(a[0][1])])
                elif op == "lineTo": d.append(["L", r(a[0][0]), r(a[0][1])])
                elif op == "curveTo": d.append(["C", *[r(v) for q in a for v in q]])
                elif op == "qCurveTo":
                    pts = list(a)
                    for k in range(len(pts) - 1):
                        c = pts[k]; e = pts[k + 1] if k == len(pts) - 2 else ((pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2)
                        d.append(["Q", r(c[0]), r(c[1]), r(e[0]), r(e[1])])
                elif op == "closePath": d.append(["Z"])
            glyphs[n] = d
    words[key] = {"text": w, "w": r(x), "g": row}
json.dump({"glyphs": glyphs, "words": words}, open(out, "w"), separators=(",", ":"), ensure_ascii=False)
print({k: v["w"] for k, v in words.items()}, len(glyphs), "букви", [n for n in glyphs])
