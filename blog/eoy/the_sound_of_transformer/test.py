#!/usr/bin/env python3
import argparse, hashlib, json, math, os, re, time, wave
from types import SimpleNamespace as NS
import numpy as np, torch
from rich.text import Text
from transformers import AutoModelForCausalLM, AutoTokenizer
from textual.app import App
from textual.containers import Horizontal, Vertical, VerticalScroll
from textual.screen import ModalScreen
from textual.widgets import Button, Checkbox, Footer, Header, Input, Label, OptionList, Select, Static, Switch
from textual.widgets.option_list import Option
try: import sounddevice as sd
except Exception: sd = None

SR, TB, XF, OUT = 44100, 4096, 40, "wav_out"
PAL = [196, 208, 220, 118, 48, 45, 39, 63, 129, 201, 213, 250]
hsh = lambda i: (np.asarray(i, dtype=np.int64) * 2654435761) & 0xFFFFFFFF
col = lambda i: f"color({PAL[int(hsh(i) >> 16) % len(PAL)]})"
slug = lambda s, n=60: re.sub(r"[^A-Za-z0-9]+", "_", s).strip("_")[:n] or "x"
md5 = lambda o: hashlib.md5(json.dumps(o, default=str).encode()).hexdigest()
EXCL = {"video_auto", "video_res", "video_fps", "max_new", "cache", "prerender"}

@torch.no_grad()
def capture(m, tok, text, dev, mx):
    enc = tok(text, return_tensors="pt").to(dev)
    ids = m.generate(**enc, max_new_tokens=int(mx), do_sample=False, pad_token_id=tok.eos_token_id)[0].tolist()
    n0, T, Ls = enc.input_ids.shape[1], len(ids), m.model.layers
    L = len(Ls); M, O, hk = [None] * L, [None] * L, []
    def fix(x, i, name):
        x = x[0] if isinstance(x, tuple) else x
        x = x[0] if x.dim() == 3 else x
        assert x.shape[0] == T, f"{name} Layer {i}: Form {tuple(x.shape)}, erwartet {T} Tokens"
        return x.float().cpu()
    def mk_mid(i):
        def h(mod, a): M[i] = fix(a[0], i, "mid")
        return h
    def mk_out(i):
        def h(mod, a, o): O[i] = fix(o, i, "out")
        return h
    for i, l in enumerate(Ls):
        hk += [l.post_attention_layernorm.register_forward_pre_hook(mk_mid(i)), l.register_forward_hook(mk_out(i))]
    try: out = m(input_ids=torch.tensor([ids], device=dev), use_cache=False, output_hidden_states=True)
    finally: [h.remove() for h in hk]
    M, O = torch.stack(M), torch.stack(O)
    emb = out.hidden_states[0][0].float().cpu()[None]
    pre = torch.cat([emb, O[:-1]], 0)
    A, F, post = M - pre, O - M, O
    lid, lp, le = [], [], []
    for l in range(L):
        lg = m.lm_head(m.model.norm(post[l].to(dev, m.dtype))).float().log_softmax(-1); p = lg.exp()
        v, ix = p.max(-1)
        lid.append(ix.cpu().numpy()); lp.append(v.cpu().numpy())
        le.append((-(p * lg).sum(-1) / math.log(lg.shape[-1])).cpu().numpy())
    lid = np.stack(lid)
    dec = {i: tok.decode([i]) for i in set(lid.ravel().tolist()) | set(ids)}
    return NS(tokens=[dec[i] for i in ids], n0=n0, ptxt=tok.decode(ids[:n0]), gtxt=tok.decode(ids[n0:]),
              ended=T > n0 and ids[-1] == tok.eos_token_id, attn=A.numpy(), ffn=F.numpy(), post=post.numpy(),
              lid=lid, lp=np.stack(lp), le=np.stack(le), lt=[[dec[j] for j in r] for r in lid.tolist()], L=L, T=T)

def prep(c, p):
    srcs = ["attn", "ffn"] if p["source"] == "split" else [p["source"]]
    R = {"attn": c.attn, "ffn": c.ffn, "both": c.attn + c.ffn, "resid": c.post}; o = {}
    for s in srcs:
        x, d = R[s], p["dimnorm"]
        if d == "tokencontrast" and x.shape[1] < 2: d = "contrast"
        if d == "contrast": x = x - x.mean((0, 1), keepdims=True)
        elif d == "tokencontrast": x = x - x.mean(1, keepdims=True)
        x = x / (np.abs(x).max() + 1e-9) if d == "raw" else np.tanh(x / (np.sqrt((x ** 2).mean((0, 1), keepdims=True)) + 1e-8) / 2)
        o[s] = (x.astype(np.float32), R[s])
    return srcs, o

SC = {"pentatonic": [0, 2, 4, 7, 9], "minor-pent": [0, 3, 5, 7, 10], "major": [0, 2, 4, 5, 7, 9, 11],
      "minor": [0, 2, 3, 5, 7, 8, 10], "dorian": [0, 2, 3, 5, 7, 9, 10], "whole-tone": [0, 2, 4, 6, 8, 10],
      "chromatic": list(range(12))}

def quant(s, sc):
    q = np.array(sc + [12]); o = np.floor(s / 12); r = s - o * 12
    return o * 12 + q[np.abs(r[..., None] - q).argmin(-1)]

def pos_semi(i, sc):
    o, k = divmod(i, len(sc)); return o * 12 + sc[k]

VO = {"bar_raw": (0, 0), "bar_soft": (1, 0), "bar_dark": (2, 0), "clean_soft": (1, 1), "clean_dark": (1.5, 1)}
peak = lambda w: w / (np.abs(w).max(-1, keepdims=True) + 1e-9)
smooth = lambda x: x * x * (3 - 2 * x)

def red(x, k, n):
    return x if x.shape[k] <= n else np.stack([q.mean(k) for q in np.array_split(x, n, k)], k)

def cycles(V, fmax, p, ta):
    tl, cl = VO[p["voice"]]
    n = V.shape[1]
    if n < 256:
        xs = np.linspace(0, n, 256, endpoint=False)
        V = np.stack([np.interp(xs, np.arange(n), v, period=n) for v in V])
    X = np.fft.rfft(V - V.mean(1, keepdims=True), axis=1)
    k = np.maximum(np.arange(X.shape[1]), 1.0)
    X = X * k[None] ** (-(tl + ta)[:, None])
    if cl: X = np.abs(X) * np.exp(-1j * np.pi / 2)
    km = max(1, int(min(0.45 * SR / fmax, TB // 2 - 1, X.shape[1] - 1, p["maxharm"])))
    S = np.zeros((V.shape[0], TB // 2 + 1), complex); S[:, 1:km + 1] = X[:, 1:km + 1]
    return peak(np.fft.irfft(S, TB, axis=1)).astype(np.float32)

def voice(cyc, amp, semi, f0, p):
    Ls, S = cyc.shape
    n = max(1, int(SR * p["layer_ms"] / 1000)); tot = n * Ls
    t = np.arange(tot) / n; l0 = np.minimum(t.astype(int), Ls - 1); l1 = np.minimum(l0 + 1, Ls - 1); fr = t - np.floor(t)
    if p["smooth"] == "smooth": w = smooth(fr)
    else:
        x = min(XF / p["layer_ms"], 1.0); w = smooth(np.clip((fr - (1 - x)) / x, 0, 1))
    mix = lambda a: a[l0] * (1 - w) + a[l1] * w
    ph = ((np.cumsum(f0 * 2 ** (mix(semi) / 12)) / SR) % 1.0) * S
    i0 = ph.astype(int) % S; i1 = (i0 + 1) % S; fq = ph - np.floor(ph)
    tab = lambda l: cyc[l, i0] * (1 - fq) + cyc[l, i1] * fq
    y = (tab(l0) * (1 - w) + tab(l1) * w) * mix(amp)
    if p["trem"] > 0: y = y * (1 - p["trem"] * (.5 + .5 * np.sin(2 * np.pi * 5.5 * np.arange(tot) / SR)))
    env = np.ones(tot); fi, fo = min(tot, int(p["fade_in_ms"] * SR / 1000)), min(tot, int(p["fade_out_ms"] * SR / 1000))
    if fi > 0: env[:fi] = np.linspace(0, 1, fi)
    if fo > 0: env[-fo:] *= np.linspace(1, 0, fo)
    return (y * env).astype(np.float32)

def reverb(o, secs, wet=.35):
    n = int(SR * secs); t = np.arange(n) / SR; rng = np.random.RandomState(1)
    N = 1 << int(np.ceil(np.log2(len(o) + n))); r = np.zeros((len(o) + n, 2))
    for c in range(2):
        ir = np.convolve(rng.randn(n) * np.exp(-6.9 * t / secs), np.ones(6) / 6, mode="same")
        ir /= np.sqrt((ir ** 2).sum()) + 1e-9
        r[:, c] = np.fft.irfft(np.fft.rfft(o[:, c], N) * np.fft.rfft(ir, N), N)[:len(o) + n]
    return np.pad(o, ((0, n), (0, 0))) * (1 - wet) + r * wet * 2

def layers(c, p):
    a = int(max(0, min(p["l_start"], c.L - 1))); b = int(max(a, min(p["l_end"], c.L - 1)))
    return np.arange(a, b + 1, max(1, int(p["layer_step"])))[::-1 if p["reverse"] else 1]

def mkinfo(c, toks, p):
    return dict(ax=p["axes"], ls=p["layer_ms"] / 1000, st=p["stagger_ms"] / 1000, ly=layers(c, p).tolist(), toks=list(toks))

def synth(c, toks, p):
    srcs, P = prep(c, p); ax = p["axes"]; pm = ["LTD".index(a) for a in ax]
    ly = layers(c, p)
    view = lambda x: x[ly][:, toks].transpose(pm)
    ok = set(ax[:2]) == {"L", "T"}
    lens = lambda x: (x[ly][:, toks].T if ax[0] == "T" else x[ly][:, toks]) if ok else None
    ID, EN = lens(c.lid), lens(c.le)
    sc = SC[p["scale"]]; n = len(sc); f0 = 440 * 2 ** ((p["base"] - 69) / 12 + p["octave"]); md = p["pitch_mode"]
    if ID is None and "lens" in md: md = "chord"
    dts = [0.] if p["detune"] == 0 else [-p["detune"], p["detune"]]
    vs = []
    for s in srcs:
        V, R = view(P[s][0]), view(P[s][1])
        for k, (ch, nn) in enumerate(zip(ax[:2], (48, 8))):
            if ch == "D":
                V, R = red(V, k, nn), red(R, k, nn)
                if ID is not None: ID = EN = None
        nr = np.log1p(np.linalg.norm(R, axis=-1)); lo, hi = np.percentile(nr, 5), np.percentile(nr, 95)
        RL = np.clip((nr - lo) / (hi - lo + 1e-9), 0, 1); nv = V.shape[1]
        for v in range(nv):
            rl = RL[:, v]; tn = len(rl); base, semi = 0.0, np.zeros(tn)
            if md == "chord": base = pos_semi(v % (3 * n), sc)
            elif md == "chord+lens": base = pos_semi(v % n, sc)
            if md in ("lens", "chord+lens"):
                h = hsh(ID[:, v]); semi = np.asarray(sc, float)[(h >> 8) % n]
                if md == "lens": semi = semi + 12 * ((h >> 20) % 2)
            elif md == "rise": semi = quant(rl * 12, sc)
            semi = base + semi
            ta = p["bright_amt"] * np.clip(EN[:, v], 0, 1) if (p["lens_bright"] and EN is not None) else np.zeros(tn)
            d = p["amp_depth"]; cy = cycles(V[:, v], f0 * 2 ** (semi.max() / 12 + max(dts) / 1200), p, ta)
            if p["source"] == "split": gl, gr = (1., .2) if s == "attn" else (.2, 1.)
            elif p["stereo"]:
                pan = .5 + ((v / (nv - 1) if nv > 1 else .5) - .5) * p["pan_width"]
                gl, gr = np.cos(pan * np.pi / 2), np.sin(pan * np.pi / 2)
            else: gl = gr = .707
            for j, dc in enumerate(dts):
                sig = voice(cy, (1 - d) + d * rl ** .7, semi, f0 * 2 ** (dc / 1200), p)
                a, b = (gl, gr) if j == 0 else (gr, gl)
                k = 1. if len(dts) == 1 else .7
                vs.append((sig, int(v * p["stagger_ms"] * SR / 1000), a * k, b * k))
    N = max(o + len(g) for g, o, _, _ in vs); out = np.zeros((N, 2), np.float32)
    for g, o, gl, gr in vs: out[o:o + len(g), 0] += g * gl; out[o:o + len(g), 1] += g * gr
    if p["reverb"] > 0: out = reverb(out, float(p["reverb"]))
    out = out / (np.abs(out).max() + 1e-9); dr = float(p["drive"])
    out = np.tanh(out * dr) / np.tanh(dr) * .9 * float(np.clip(p["volume"], 0, 1))
    return out.astype(np.float32)

def readwav(f):
    with wave.open(f) as w: return (np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, 2) / 32767).astype(np.float32)

def writewav(f, a):
    with wave.open(f, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype("<i2").tobytes())

def curs(pl, el):
    cur, ply = {}, None
    if pl["ax"] == "LTD":
        n = len(pl["ly"])
        for r, t in enumerate(pl["toks"]):
            k = int((el - r * pl["st"]) / pl["ls"]); cur[t] = (pl["ly"][min(max(k, 0), n - 1)], 0 <= k < n)
    elif pl["ax"][0] == "T":
        k = int(el / pl["ls"])
        if 0 <= k < len(pl["toks"]): ply = pl["toks"][k]
    return cur, ply

def make_video(c, vis, info, a, wp, text, res, fps, prog):
    import shutil, subprocess
    from matplotlib.figure import Figure
    from matplotlib.backends.backend_agg import FigureCanvasAgg
    from matplotlib.collections import PolyCollection, LineCollection
    from matplotlib.colors import hsv_to_rgb
    out = wp[:-4] + f"_{res}p{fps}.mp4"
    if os.path.exists(out): return out, True
    if not shutil.which("ffmpeg"): raise RuntimeError("ffmpeg nicht gefunden (z.B. apt install ffmpeg)")
    tk = info["toks"]; n = len(tk); B = 128; bg = "#0b0b14"
    idx = np.arange(B * 4) * vis.shape[-1] // (B * 4)
    Vb = vis[:, tk][..., idx].reshape(c.L, n, B, 4)
    Vn = np.take_along_axis(Vb, np.abs(Vb).argmax(-1)[..., None], -1)[..., 0]
    Vn = np.clip(Vn / (np.percentile(np.abs(Vn), 99) + 1e-9), -1, 1)
    hue = ((hsh(c.lid[:, tk]) >> 16) & 0xFFFF) / 65535.0
    img = hsv_to_rgb(np.stack([hue, np.full_like(hue, .75), .3 + .7 * np.clip(c.lp[:, tk] / .5, 0, 1)], -1)).transpose(1, 0, 2)
    fig = Figure(figsize=(16, 9), dpi=res / 9, facecolor=bg); FigureCanvasAgg(fig)
    axb = fig.add_axes([.19, .07, .48, .82], facecolor=bg); axs = fig.add_axes([.70, .07, .28, .82], facecolor=bg)
    yc = n - 1 - np.arange(n); fs = max(5, min(13, 240 / n))
    axb.set_xlim(0, 1); axb.set_ylim(-.5, n - .5); axb.set_yticks(yc); axb.set_xticks([])
    axb.tick_params(colors="white", labelsize=fs)
    for s in axb.spines.values(): s.set_visible(False)
    axs.imshow(img, aspect="auto", extent=(0, c.L, n - .5, -.5), interpolation="nearest")
    axs.set_yticks([]); axs.set_xlabel("Layer", color="white"); axs.tick_params(colors="white")
    fig.text(.02, .95, text[:110], color="white", fontsize=16, weight="bold")
    clk = fig.text(.98, .95, "", color="#aaaaaa", fontsize=14, ha="right")
    pc = PolyCollection([[[0, 0]] * 4], linewidths=0); axb.add_collection(pc)
    lc = LineCollection([], colors="white", linewidths=max(1.5, res / 400)); axs.add_collection(lc)
    w = .8 / B; X0 = np.arange(B) / B
    xs = np.broadcast_to(X0[None, :, None] + np.array([0, 1, 1, 0]) * w, (n, B, 4))
    POS, NEG = np.array([.2, .9, 1., 1.]), np.array([1., .3, .8, 1.])
    tka = np.array(tk); nf = int(np.ceil(len(a) / SR * fps)); W, H = fig.canvas.get_width_height()
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(fps),
           "-i", "-", "-i", wp, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "medium",
           "-c:a", "aac", "-b:a", "192k", "-shortest", out]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)
    try:
        for f in range(nf):
            el = f / fps; cur, ply = curs(info, el)
            ls = [cur.get(t, (c.L - 1, False)) for t in tk]
            h = Vn[[l for l, _ in ls], np.arange(n)]
            ys = yc[:, None, None] + (.45 * h)[..., None] * np.array([0, 0, 1, 1])
            pc.set_verts(np.stack([xs, ys], -1).reshape(-1, 4, 2))
            al = (.3 + .7 * (tka == ply)) if ply is not None else (.4 + .6 * np.array([x for _, x in ls])) if cur else np.full(n, .9)
            fc = np.where(h[..., None] >= 0, POS, NEG); fc[..., 3] = al[:, None]; pc.set_facecolor(fc.reshape(-1, 4))
            lc.set_segments([[(l + .5, r - .5), (l + .5, r + .5)] for r, (l, x) in enumerate(ls) if x])
            axb.set_yticklabels([f"{t}:{c.tokens[t]!r:.12} → {c.lt[l][t]!r:.10}" for t, (l, _) in zip(tk, ls)], fontsize=fs)
            clk.set_text(f"{el:5.1f}s")
            fig.canvas.draw(); pr.stdin.write(fig.canvas.buffer_rgba().tobytes())
            if f % 10 == 0: prog(f, nf)
        pr.stdin.close(); pr.wait()
    except Exception:
        try: pr.kill()
        except Exception: pass
        if os.path.exists(out): os.remove(out)
        raise
    if pr.returncode: raise RuntimeError(f"ffmpeg Fehlercode {pr.returncode}")
    return out, False

NOTES = [("C2", 36), ("G2", 43), ("C3", 48), ("G3", 55), ("C4", 60)]
SPEC = [
    ("axes", "Achsen Zeit·Stimme·Welle", "select", [("Layer·Token·Dim (normal)", "LTD"), ("Token·Layer·Dim", "TLD"),
        ("Dim·Token·Layer", "DTL"), ("Dim·Layer·Token", "DLT"), ("Layer·Dim·Token", "LDT"), ("Token·Dim·Layer", "TDL")], "LTD"),
    ("source", "Quelle", "select", [("Attention + FFN", "both"), ("Nur Attention", "attn"), ("Nur FFN", "ffn"),
        ("Residual absolut", "resid"), ("Split Attn L / FFN R", "split")], "both"),
    ("dimnorm", "Normierung", "select", [("Kontrast", "contrast"), ("Token-Kontrast", "tokencontrast"),
        ("Dims ausgleichen", "equal"), ("roh", "raw")], "contrast"),
    ("voice", "Klangfarbe", "select", [("Balken roh", "bar_raw"), ("Balken weich", "bar_soft"), ("Balken dunkel", "bar_dark"),
        ("Obertoene weich", "clean_soft"), ("Obertoene dunkel", "clean_dark")], "bar_soft"),
    ("maxharm", "Max. Obertoene", "select", [("alle", 1000), ("64", 64), ("32", 32), ("16", 16)], 1000),
    ("lens_bright", "Helligkeit = Lens-Sicherheit", "switch", None, True),
    ("bright_amt", "Helligkeits-Staerke", "select", [("sanft", 1.), ("normal", 2.5), ("stark", 4.)], 2.5),
    ("pitch_mode", "Tonhoehe", "select", [("Akkord + Lens", "chord+lens"), ("Lens-Melodie", "lens"), ("Akkord", "chord"),
        ("alle gleich", "unison"), ("steigt mit Norm", "rise")], "chord+lens"),
    ("base", "Grundton", "select", NOTES, 48),
    ("octave", "Oktave", "select", [("-2", -2), ("-1", -1), ("0", 0), ("+1", 1), ("+2", 2)], 0),
    ("scale", "Tonleiter", "select", [(k, k) for k in SC], "pentatonic"),
    ("smooth", "Uebergang", "select", [("fliessend", "smooth"), ("diskret", "discrete")], "smooth"),
    ("layer_ms", "Dauer pro Zeitschritt", "select", [(f"{x} ms", x) for x in (150, 250, 400, 700, 1200)], 400),
    ("stagger_ms", "Versatz pro Stimme", "select", [("keiner", 0), ("40 ms", 40), ("80 ms", 80), ("150 ms", 150), ("300 ms", 300)], 80),
    ("l_start", "Start-Layer", "input", None, 0), ("l_end", "End-Layer", "input", None, 99),
    ("layer_step", "Layer-Schritt (jeder n-te)", "select", [("1", 1), ("2", 2), ("3", 3), ("4", 4)], 1),
    ("reverse", "Layer rueckwaerts", "switch", None, False),
    ("stereo", "Stereo", "switch", None, True),
    ("pan_width", "Pan-Breite", "select", [("schmal", .3), ("mittel", .6), ("breit", .8), ("voll", 1.)], .8),
    ("amp_depth", "Dynamik folgt Norm", "select", [("konstant", 0.), ("leicht", .35), ("normal", .7), ("voll", 1.)], .7),
    ("trem", "Tremolo", "select", [("aus", 0.), ("sanft", .15), ("mittel", .35), ("stark", .6)], 0.),
    ("detune", "Detune/Chorus (Cent)", "select", [("aus", 0.), ("5", 5.), ("12", 12.), ("25", 25.)], 0.),
    ("fade_in_ms", "Fade-in ms", "input", None, 20), ("fade_out_ms", "Fade-out ms", "input", None, 350),
    ("drive", "Saettigung", "select", [("weich", .5), ("normal", 1.2), ("warm", 2.5), ("hart", 5.)], 1.2),
    ("reverb", "Raum", "select", [("trocken", 0), ("Raum", .8), ("Halle", 2.), ("Kathedrale", 4.)], 2.),
    ("volume", "Lautstaerke 0..1", "input", None, .8),
    ("max_new", "Max. neue Tokens (ohne Haken)", "input", None, 40),
    ("cache", "WAV-Cache benutzen", "switch", None, True),
    ("prerender", "Einzeltokens beim Run vorrendern", "switch", None, False),
    ("video_auto", "Video automatisch nach Run", "switch", None, False),
    ("video_res", "Video-Aufloesung", "select", [("720p", 720), ("1080p", 1080), ("4K", 2160)], 1080),
    ("video_fps", "Video-FPS", "select", [("15", 15), ("24", 24), ("30", 30), ("60", 60)], 24),
]
DEF = {k: d for k, _, _, _, d in SPEC}

class Options(ModalScreen):
    BINDINGS = [("escape", "close", "Zu")]
    CSS = """Options{align:center middle;} #box{width:84;height:90%;border:thick $accent;background:$surface;padding:1 2;}
    #box VerticalScroll{height:1fr;} .row{height:3;} .row Label{width:34;padding:1 0;} .row Select,.row Input{width:1fr;}"""
    def __init__(self, p): super().__init__(); self.p = p
    def compose(self):
        with Vertical(id="box"):
            yield Label("Optionen (Esc = fertig)")
            with VerticalScroll():
                for k, lb, kd, op, _ in SPEC:
                    with Horizontal(classes="row"):
                        yield Label(lb); v = self.p[k]
                        yield (Select(op, value=v, allow_blank=False, id=f"o_{k}") if kd == "select" else
                               Switch(value=v, id=f"o_{k}") if kd == "switch" else Input(value=f"{v:g}", id=f"o_{k}"))
            yield Button("Fertig", id="done", variant="primary")
    def collect(self):
        p = {}
        for k, _, kd, _, _ in SPEC:
            w = self.query_one(f"#o_{k}")
            try: p[k] = float(w.value) if kd == "input" else w.value
            except ValueError: p[k] = float(self.p[k])
        return p
    def action_close(self): self.dismiss(self.collect())
    def on_button_pressed(self, e): e.stop(); self.dismiss(self.collect())

BL = " ▁▂▃▄▅▆▇█"

def bars(v, w, sc):
    e = np.linspace(0, len(v), w + 1).astype(int)
    cl = np.array([v[a:max(b, a + 1)][np.abs(v[a:max(b, a + 1)]).argmax()] for a, b in zip(e[:-1], e[1:])])
    lv = np.clip(np.round(np.abs(cl) / sc * 8), 0, 8).astype(int); u, d = Text(), Text()
    for c, l in zip(cl, lv):
        if c >= 0: u.append(BL[l], "cyan"); d.append(" ")
        else:
            u.append(" ")
            if l == 0: d.append(" ")
            elif l == 8: d.append("█", "magenta")
            else: d.append(BL[8 - l], "reverse magenta")
    return u, d

def strip(c, t, cur, w):
    w = max(1, w // c.L); o = Text()
    for l in range(c.L):
        if l == cur: o.append("█" * w, "bold white"); continue
        p = float(c.lp[l, t])
        o.append(("█" if p >= .3 else "▒") * w, col(c.lid[l, t]) + ("" if p >= .1 else " dim"))
    return o

class SoundApp(App):
    CSS = """#top{height:3;} #prompt{width:1fr;} #one{width:20;} #pred{height:auto;padding:0 1;} #mid{height:1fr;}
    #tokens{width:42;} #vizscroll{width:1fr;border:round $accent;} #viz{padding:0 1;} #think{height:auto;max-height:18;padding:0 1;}
    #buttons{height:3;} #all{min-width:24;} #status{height:1;padding:0 1;color:$text-muted;}"""
    BINDINGS = [("f5", "pall", "Alle abspielen"), ("f6", "psel", "Markierte"), ("f7", "psolo", "Solo"), ("f8", "stop", "Stop"),
                ("f3", "up", "Hoch"), ("f4", "down", "Runter"), ("f10", "toggle", "Haken"), ("f2", "options", "Optionen"),
                ("f9", "path", "Pfad"), ("f11", "video", "Video"), ("ctrl+t", "one", "1 Token"), ("ctrl+r", "run", "Run")]
    def __init__(self, m, tok, dev, mname):
        super().__init__(); self.m, self.tok, self.dev, self.mname = m, tok, dev, mname
        self.p = dict(DEF); self.c = self.vis = self._play = self._shown = self._hl = self.last = None
        self.vs = 1.0; self.sel = set(); self.blk = {}; self.text = ""; self.mx = 1; self.dir = OUT
        os.makedirs(OUT, exist_ok=True)
    def compose(self):
        yield Header()
        with Horizontal(id="top"):
            yield Input(value="The capital of France is", id="prompt", placeholder="Text, Enter = Generieren + Speichern")
            yield Checkbox("nur 1 Token", True, id="one"); yield Button("Run", id="run", variant="primary")
        yield Static("", id="pred")
        with Horizontal(id="mid"):
            yield OptionList(id="tokens")
            with VerticalScroll(id="vizscroll"): yield Static("", id="viz")
        yield Static("", id="think")
        with Horizontal(id="buttons"):
            yield Button("▶  ALLE ABSPIELEN", id="all", variant="success"); yield Button("▶ Markierte", id="sel")
            yield Button("▶ Solo", id="solo"); yield Button("■ Stop", id="stop", variant="error")
            yield Button("🎬 Video", id="vid"); yield Button("⚙ Optionen", id="opts")
        yield Static("Enter = generieren + speichern (kein Autoplay) · Klick auf Token = solo · F10 = Haken", id="status"); yield Footer()
    def on_mount(self):
        for w in [*self.query(Button), *self.query(Checkbox), self.query_one("#tokens"), self.query_one("#vizscroll")]:
            w.can_focus = False
        self.query_one("#prompt", Input).focus(); self.set_interval(.1, self.tick); self.action_run()
    def st(self, m): self.query_one("#status", Static).update(Text(m))
    def refocus(self):
        pr = self.query_one("#prompt", Input)
        if len(self.screen_stack) == 1 and self.focused is not pr: pr.focus()
    def lab(self, i):
        c = self.c
        return Text(f"{'[x]' if i in self.sel else '[ ]'} {i:>2}: {c.tokens[i]!r} → {c.lt[-1][i]!r}", style="green" if i >= c.n0 else "")
    def refresh_vis(self):
        if self.c:
            s, P = prep(self.c, self.p); self.vis = P[s[0]][0]
            self.vs = float(np.percentile(np.abs(self.vis), 99)) + 1e-9; self._shown = None; self.blk.clear()
    def wavpath(self, toks, p):
        c = self.c; n = len(toks)
        w = "alle" if n == c.T else f"tok{toks[0]:02d}_{slug(c.tokens[toks[0]], 20)}" if n == 1 else "sel_" + "-".join(map(str, toks))[:30]
        h = md5([self.mname, self.text, self.mx, list(toks), {k: v for k, v in sorted(p.items()) if k not in EXCL}])
        return os.path.join(self.dir, f"{slug(self.text, 50)}_{w}_{h}.wav")
    def render_file(self, toks, p):
        wp = self.wavpath(toks, p); info = mkinfo(self.c, toks, p)
        if p["cache"] and os.path.exists(wp): return readwav(wp), info, wp, True
        a = synth(self.c, toks, p); writewav(wp, a); return a, info, wp, False
    def action_run(self):
        t = self.query_one("#prompt", Input).value
        if not t.strip(): return
        mx = 1 if self.query_one("#one", Checkbox).value else int(self.p["max_new"])
        self.action_stop(); self.st("1/3 generiere und analysiere ...")
        self.run_worker(lambda: self._job(t, mx), thread=True, exclusive=True, group="cap")
    def _job(self, t, mx):
        ui = self.call_from_thread
        try:
            c = capture(self.m, self.tok, t, self.dev, mx)
            d = os.path.join(OUT, f"{slug(t, 60)}_{md5([self.mname, t, mx])}"); os.makedirs(d, exist_ok=True)
            ui(self._done, c, t, mx, d)
            ui(self.st, "2/3 rendere Gesamtdatei ...")
            p = dict(self.p); r = self.render_file(list(range(c.T)), p)
            ui(self._start, *r, False)
            if p["prerender"] and c.T > 1:
                for i in range(c.T):
                    ui(self.st, f"3/3 Einzeltoken {i + 1}/{c.T} ..."); self.render_file([i], p)
            ui(self.st, f"fertig · bereit zum Abspielen · Ordner: {d}")
        except Exception as e: ui(self.st, f"Fehler: {e!r}"); return
        if p["video_auto"]: ui(self.action_video)
    def _done(self, c, t, mx, d):
        self.c, self.text, self.mx, self.dir = c, t, mx, d; self.sel = set(range(c.T)); ol = self.query_one("#tokens", OptionList)
        ol.clear_options(); ol.add_options([Option(self.lab(i)) for i in range(c.T)]); ol.highlighted = c.T - 1
        self.query_one("#pred", Static).update(Text.assemble(("Text: ", "dim"), c.ptxt, (c.gtxt, "bold green"),
            (f"\n{c.T - c.n0} neue Tokens{'  ·  <|endoftext|> erreicht' if c.ended else ''}", "dim")))
        self.refresh_vis(); self.refocus()
    def play(self, toks):
        if not toks: self.st("Keine Tokens ausgewaehlt."); return
        self.st("lade/rendere Audio ..."); p = dict(self.p)
        self.run_worker(lambda: self._rend(toks, p), thread=True, exclusive=True, group="render")
    def _rend(self, toks, p):
        try: r = self.render_file(toks, p)
        except Exception as e: self.call_from_thread(self.st, f"Fehler: {e!r}"); return
        self.call_from_thread(self._start, *r, True)
    def _start(self, a, info, wp, hit, go):
        self.action_stop(); self.last = dict(a=a, info=info, wp=wp, p=dict(self.p))
        msg = f"{'Cache' if hit else 'gespeichert'}: {wp}  ({len(a) / SR:.1f}s)"
        if go and sd is not None:
            sd.play(a, SR); info.update(t0=time.monotonic(), dur=len(a) / SR); self._play = info; msg = "spiele · " + msg
        elif go: msg = "sounddevice fehlt · " + msg
        else: msg = "bereit · " + msg
        self.st(msg)
    def action_pall(self): self.c and self.play(list(range(self.c.T)))
    def action_psel(self): self.c and self.play(sorted(self.sel))
    def action_psolo(self):
        if self.c:
            h = self.query_one("#tokens", OptionList).highlighted; self.play([self.c.T - 1 if h is None else h])
    def on_option_list_option_selected(self, e):
        if self.c: self.play([e.option_index])
    def action_stop(self):
        if sd: sd.stop()
        self._play = self._shown = None
    def action_up(self): self.query_one("#tokens", OptionList).action_cursor_up()
    def action_down(self): self.query_one("#tokens", OptionList).action_cursor_down()
    def action_toggle(self):
        ol = self.query_one("#tokens", OptionList); h = ol.highlighted
        if self.c and h is not None:
            self.sel ^= {h}; ol.replace_option_prompt_at_index(h, self.lab(h)); self._shown = None
    def action_one(self): cb = self.query_one("#one", Checkbox); cb.value = not cb.value
    def action_path(self): self.st(f"Letzte Datei: {self.last['wp']}" if self.last else "Noch nichts gerendert.")
    def action_video(self):
        if not self.last: self.st("Erst Run druecken."); return
        L, res, fps = self.last, int(self.p["video_res"]), int(self.p["video_fps"])
        self.st(f"Video {res}p {fps}fps startet ...")
        self.run_worker(lambda: self._vid(L, res, fps), thread=True, exclusive=True, group="vid")
    def _vid(self, L, res, fps):
        try:
            s, P = prep(self.c, L["p"])
            out, hit = make_video(self.c, P[s[0]][0], L["info"], L["a"], L["wp"], self.text, res, fps,
                                  lambda f, n: self.call_from_thread(self.st, f"Video {f}/{n} Frames ..."))
        except Exception as e: self.call_from_thread(self.st, f"Video-Fehler: {e!r}"); return
        self.call_from_thread(self.st, f"Video {'(Cache)' if hit else 'fertig'}: {out}")
    def action_options(self):
        def done(p):
            if p: self.p.update(p); self.refresh_vis()
            self.call_after_refresh(self.refocus)
        self.push_screen(Options(self.p), done)
    def on_button_pressed(self, e):
        f = {"run": self.action_run, "all": self.action_pall, "sel": self.action_psel, "solo": self.action_psolo,
             "stop": self.action_stop, "opts": self.action_options, "vid": self.action_video}.get(e.button.id)
        if f: f(); self.refocus()
    def on_input_submitted(self, e):
        if e.input.id == "prompt": self.action_run()
    def block(self, t, l, act, hl, ply, w):
        c = self.c; k = (t, l, act, t == hl, t == ply, t in self.sel, w)
        if k in self.blk: return self.blk[k]
        o = Text(); stl = ("bold " if t == hl else "") + ("green" if t >= c.n0 else "white") + ("" if t in self.sel else " dim")
        o.append(f"{'♪' if t == ply else '▶' if t == hl else ' '}{t:>2} {c.tokens[t]!r}", stl)
        o.append(f"   L{l:<2} Lens: ", "dim"); o.append(f"{c.lt[l][t]!r} {c.lp[l, t]:.0%}\n", col(c.lid[l, t]))
        u, d = bars(self.vis[l, t], w, self.vs)
        o.append_text(u); o.append("\n"); o.append_text(d); o.append("\n"); o.append_text(strip(c, t, l if act else None, w)); o.append("\n")
        if len(self.blk) > 4000: self.blk.clear()
        self.blk[k] = o; return o
    def tick(self):
        self.refocus()
        if not self.c or self.vis is None: return
        c = self.c; ol = self.query_one("#tokens", OptionList); hl = ol.highlighted
        hl = hl if (hl is not None and hl < c.T) else c.T - 1
        cur, ply, pl = {}, None, self._play
        if pl:
            el = time.monotonic() - pl["t0"]
            if el > pl["dur"]: self._play = pl = None; self._shown = None
            else: cur, ply = curs(pl, el)
        key = (hl, tuple(sorted(cur.items())), ply, bool(pl), len(self.sel))
        if key == self._shown: return
        self._shown = key
        w = max(24, min(160, self.query_one("#vizscroll").size.width - 6)); o = Text()
        for t in range(c.T):
            l, act = cur.get(t, (c.L - 1, False)); o.append_text(self.block(t, l, act, hl, ply, w))
        self.query_one("#viz", Static).update(o)
        if hl != self._hl: self._hl = hl; self.query_one("#vizscroll").scroll_to(y=max(0, hl * 4 - 4), animate=False)
        def trail(t):
            l = cur.get(t, (c.L - 1, 0))[0]; ws = []
            for k in range(l + 1):
                x = c.lt[k][t]
                if not ws or ws[-1] != x: ws.append(x)
            return " → ".join(repr(x) for x in ws[-8:])

        def grid(t, title):
            l0 = cur.get(t, (c.L - 1, False))[0]
            cw = 20; nc = max(1, (self.query_one("#think").size.width - 2) // cw)
            o = Text(title + "\n", "bold")
            for l in range(c.L):
                cell = f"{l:02d} {c.lt[l][t]!r:<10.10} {c.lp[l, t]:>4.0%}".ljust(cw)
                o.append(cell, "bold black on green" if l == l0 else col(c.lid[l, t]))
                if (l + 1) % nc == 0: o.append("\n")
            return o
        tx = grid(hl, f"Gedanken (Logit Lens) Token {hl} {c.tokens[hl]!r}, Vorhersage fuers naechste Token")
        if c.T - 1 != hl:
            tx.append("\n"); tx.append_text(grid(c.T - 1, f"Satzende Token {c.T - 1} {c.tokens[-1]!r}"))
        self.query_one("#think", Static).update(tx)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--model", default="Qwen/Qwen2.5-0.5B")
    ap.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu"); a = ap.parse_args()
    torch.set_num_threads(max(1, (os.cpu_count() or 2) - 1))
    print("lade Modell ...")
    tok = AutoTokenizer.from_pretrained(a.model)
    m = AutoModelForCausalLM.from_pretrained(a.model, torch_dtype=torch.float32).to(a.device).eval()
    SoundApp(m, tok, a.device, a.model).run()

if __name__ == "__main__":
    main()
