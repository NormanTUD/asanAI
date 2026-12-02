#!/usr/bin/env python3
"""Hoere einen Transformer: ganzer Residual-Vektor = ein Wellenzyklus, Layer = Zeit, Token = Stimme."""
import argparse, time, wave
from dataclasses import dataclass

import numpy as np
import torch
from rich.text import Text
from transformers import AutoModelForCausalLM, AutoTokenizer
from textual.app import App, ComposeResult
from textual.containers import Horizontal, Vertical, VerticalScroll
from textual.screen import ModalScreen
from textual.widgets import (Button, Footer, Header, Input, Label, Select,
                             SelectionList, Static, Switch)
from textual.widgets.selection_list import Selection

try:
    import sounddevice as sd
except Exception:  # noqa
    sd = None

SR = 44100
TABLE = 4096
XF = 40  # ms Crossfade im diskreten Modus
DEFAULT_PROMPT = "The capital of France is"

# ----------------------------------------------------------------------------
# Capture
# ----------------------------------------------------------------------------
@dataclass
class Capture:
    tokens: list
    attn: np.ndarray      # [L, T, D]
    ffn: np.ndarray       # [L, T, D]
    post: np.ndarray      # [L, T, D]
    lens_txt: list        # [L][T] -> Top-1 Token nach diesem Layer
    lens_p: list          # [L][T] -> Wahrscheinlichkeit
    pred: list            # Top-5 finale Vorhersage
    L: int
    T: int


@torch.no_grad()
def capture(model, tok, text, device):
    enc = tok(text, return_tensors="pt").to(device)
    layers = model.model.layers
    L = len(layers)
    attn, ffn, post, lens = [None] * L, [None] * L, [None] * L, [None] * L
    hooks = []

    def first(o):
        return o[0] if isinstance(o, tuple) else o

    def mk(store, i):
        def h(m, a, o):
            store[i] = first(o)[0].float().cpu().numpy()
        return h

    def mk_layer(i):
        def h(m, a, o):
            hs = first(o)[0]
            post[i] = hs.float().cpu().numpy()
            pr = model.lm_head(model.model.norm(hs)).float().softmax(-1)
            v, ix = pr.max(-1)
            lens[i] = (ix.cpu().numpy(), v.cpu().numpy())
        return h

    for i, layer in enumerate(layers):
        hooks += [layer.self_attn.register_forward_hook(mk(attn, i)),
                  layer.mlp.register_forward_hook(mk(ffn, i)),
                  layer.register_forward_hook(mk_layer(i))]
    try:
        out = model(**enc, use_cache=False)
    finally:
        for h in hooks:
            h.remove()

    ids = enc.input_ids[0].tolist()
    T = len(ids)
    pr = out.logits[0, -1].float().softmax(-1)
    tp = pr.topk(5)
    pred = [(tok.decode([int(i)]), float(p)) for p, i in zip(tp.values, tp.indices)]
    lens_txt = [[tok.decode([int(lens[l][0][t])]) for t in range(T)] for l in range(L)]
    lens_p = [[float(lens[l][1][t]) for t in range(T)] for l in range(L)]
    return Capture([tok.decode([i]) for i in ids], np.stack(attn), np.stack(ffn),
                   np.stack(post), lens_txt, lens_p, pred, L, T)

# ----------------------------------------------------------------------------
# Vorbereitung: Balken normieren
# ----------------------------------------------------------------------------
def prepare(cap, p):
    srcs = ["attn", "ffn"] if p["source"] == "split" else [p["source"]]
    raw = {"attn": cap.attn, "ffn": cap.ffn, "both": cap.attn + cap.ffn, "resid": cap.post}
    pre, rel = {}, {}
    for s in srcs:
        x = raw[s]
        n = np.log1p(np.linalg.norm(x, axis=-1))                 # [L, T]
        rel[s] = (n - n.min()) / (n.max() - n.min() + 1e-9)
        if p["dimnorm"] == "equal":
            rms = np.sqrt((x ** 2).mean((0, 1), keepdims=True)) + 1e-8
            x = np.tanh(x / rms / 2)                             # jede Dimension gleich wichtig
        else:
            x = x / (np.abs(x).max() + 1e-9)
        pre[s] = x.astype(np.float32)
    return srcs, pre, rel

# ----------------------------------------------------------------------------
# Tonleitern
# ----------------------------------------------------------------------------
SCALES = {
    "pentatonic": [0, 2, 4, 7, 9],
    "minor-pent": [0, 3, 5, 7, 10],
    "major": [0, 2, 4, 5, 7, 9, 11],
    "minor": [0, 2, 3, 5, 7, 8, 10],
    "dorian": [0, 2, 3, 5, 7, 9, 10],
    "whole-tone": [0, 2, 4, 6, 8, 10],
    "chromatic": list(range(12)),
}


def quantize(semi, scale):
    sc = np.array(scale + [12])
    o = np.floor(semi / 12)
    r = semi - o * 12
    idx = np.abs(r[..., None] - sc).argmin(-1)
    return o * 12 + sc[idx]


def pos_semitone(i, scale):
    o, k = divmod(i, len(scale))
    return o * 12 + scale[k]

# ----------------------------------------------------------------------------
# Klang
# ----------------------------------------------------------------------------
# Klangfarbe: (Tilt, Phase)  Tilt: Obertoene ~ k^-tilt; Phase "data" = echte Balkenform
VOICES = {
    "bar_raw": (0.0, "data"),
    "bar_soft": (1.0, "data"),
    "bar_dark": (2.0, "data"),
    "clean_soft": (1.0, "sine"),
    "clean_dark": (1.5, "sine"),
}


def peak(w):
    return w / (np.abs(w).max(axis=-1, keepdims=True) + 1e-9)


def make_cycles(V, fmax, p):
    """V: [Ls, D] -> [Ls, TABLE]. Der ganze Vektor bestimmt das Spektrum des Zyklus."""
    tilt, phase = VOICES[p["voice"]]
    X = np.fft.rfft(V - V.mean(1, keepdims=True), axis=1)
    k = np.arange(X.shape[1])
    X = X * np.maximum(k, 1.0) ** (-tilt)
    if phase == "sine":
        X = np.abs(X) * np.exp(-1j * np.pi / 2)
    kmax = int(min(0.45 * SR / fmax, TABLE // 2 - 1, X.shape[1] - 1))
    spec = np.zeros((V.shape[0], TABLE // 2 + 1), dtype=complex)
    spec[:, 1:kmax + 1] = X[:, 1:kmax + 1]                       # bandbegrenzt -> kein Aliasing
    return peak(np.fft.irfft(spec, TABLE, axis=1))


def smoothstep(x):
    return x * x * (3 - 2 * x)


def render_voice(cyc, amp, semi, f0, p):
    Ls, S = cyc.shape
    n = max(1, int(SR * p["layer_ms"] / 1000))
    total = n * Ls
    t = np.arange(total) / n
    l0 = np.minimum(t.astype(int), Ls - 1)
    l1 = np.minimum(l0 + 1, Ls - 1)
    fr = t - np.floor(t)
    if p["smooth"] == "smooth":
        w = smoothstep(fr)
    else:
        x = min(XF / p["layer_ms"], 1.0)
        w = smoothstep(np.clip((fr - (1 - x)) / x, 0, 1))
    mix = lambda a: a[l0] * (1 - w) + a[l1] * w
    f = f0 * 2 ** (mix(semi) / 12)
    ph = ((np.cumsum(f) / SR) % 1.0) * S
    i0 = ph.astype(int) % S
    i1 = (i0 + 1) % S
    fq = ph - np.floor(ph)
    tab = lambda l: cyc[l, i0] * (1 - fq) + cyc[l, i1] * fq
    y = (tab(l0) * (1 - w) + tab(l1) * w) * mix(amp)
    env = np.ones(total)
    fi = min(total, int(0.02 * SR))
    fo = min(total, int(0.35 * SR))
    env[:fi] = np.linspace(0, 1, fi)
    env[-fo:] *= np.linspace(1, 0, fo)
    return y * env


def reverb(out, secs, wet=0.35):
    n = int(SR * secs)
    t = np.arange(n) / SR
    rng = np.random.RandomState(1)
    N = 1 << int(np.ceil(np.log2(len(out) + n)))
    res = np.zeros((len(out) + n, 2))
    for c in range(2):
        ir = rng.randn(n) * np.exp(-6.9 * t / secs)
        ir = np.convolve(ir, np.ones(6) / 6, mode="same")        # dunkler
        ir /= np.sqrt((ir ** 2).sum()) + 1e-9
        y = np.fft.irfft(np.fft.rfft(out[:, c], N) * np.fft.rfft(ir, N), N)[:len(out) + n]
        res[:, c] = y
    dry = np.pad(out, ((0, n), (0, 0)))
    return dry * (1 - wet) + res * wet * 2.0


def synth(cap, toks, p):
    srcs, pre, rel = prepare(cap, p)
    a = int(max(0, min(p["l_start"], cap.L - 1)))
    b = int(max(a, min(p["l_end"], cap.L - 1)))
    layers = np.arange(a, b + 1)
    if p["reverse"]:
        layers = layers[::-1]
    scale = SCALES[p["scale"]]
    f0 = 440.0 * 2 ** ((p["base"] - 69) / 12)
    mode = p["pitch_mode"]
    voices = []
    for r, t in enumerate(toks):
        base = pos_semitone(t % (3 * len(scale)), scale) if mode in ("chord", "chord+rise") else 0
        for s in srcs:
            V = pre[s][layers, t]
            rl = rel[s][layers, t]
            if mode in ("rise", "chord+rise"):
                semi = base + quantize(rl * 12, scale)
            else:
                semi = np.full(len(layers), float(base))
            cyc = make_cycles(V, f0 * 2 ** (semi.max() / 12), p)
            amp = 0.3 + 0.7 * rl ** 0.7
            sig = render_voice(cyc, amp, semi, f0, p)
            if p["source"] == "split":
                gl, gr = (1.0, 0.2) if s == "attn" else (0.2, 1.0)
            elif p["stereo"]:
                pos = r / (len(toks) - 1) if len(toks) > 1 else 0.5
                pan = 0.5 + (pos - 0.5) * 0.8
                gl, gr = np.cos(pan * np.pi / 2), np.sin(pan * np.pi / 2)
            else:
                gl = gr = 0.707
            voices.append((sig, int(r * p["stagger_ms"] * SR / 1000), gl, gr))

    N = max(o + len(sg) for sg, o, _, _ in voices)
    out = np.zeros((N, 2))
    for sg, o, gl, gr in voices:
        out[o:o + len(sg), 0] += sg * gl
        out[o:o + len(sg), 1] += sg * gr
    if p["reverb"] > 0:
        out = reverb(out, float(p["reverb"]))
    out = out / (np.abs(out).max() + 1e-9)
    out = np.tanh(out * 1.2) / np.tanh(1.2) * 0.9 * float(np.clip(p["volume"], 0, 1))
    info = dict(layers=layers.tolist(), layer_s=p["layer_ms"] / 1000,
                ranks={t: r for r, t in enumerate(toks)}, stagger_s=p["stagger_ms"] / 1000)
    return out.astype(np.float32), info

# ----------------------------------------------------------------------------
# Optionen (ein Menue)
# ----------------------------------------------------------------------------
NOTES = [("C2", 36), ("G2", 43), ("C3", 48), ("G3", 55), ("C4", 60)]
SPEC = [
    ("source", "Quelle", "select",
     [("Beides: Attention + FFN", "both"), ("Nur Attention", "attn"), ("Nur FFN", "ffn"),
      ("Residual absolut", "resid"), ("Split: Attn links / FFN rechts", "split")], "both"),
    ("voice", "Klangfarbe", "select",
     [("Balkenform roh (hart)", "bar_raw"), ("Balkenform weich", "bar_soft"),
      ("Balkenform dunkel", "bar_dark"), ("Obertoene sauber, weich", "clean_soft"),
      ("Obertoene sauber, dunkel", "clean_dark")], "bar_soft"),
    ("dimnorm", "Balken-Normierung", "select",
     [("Dimensionen ausgleichen", "equal"), ("roh", "raw")], "equal"),
    ("smooth", "Uebergang zw. Layern", "select", [("fliessend", "smooth"), ("diskret", "discrete")], "smooth"),
    ("layer_ms", "Dauer pro Layer", "select",
     [("150 ms", 150), ("250 ms", 250), ("400 ms", 400), ("700 ms", 700), ("1200 ms", 1200)], 400),
    ("l_start", "Start-Layer", "input", None, 0),
    ("l_end", "End-Layer", "input", None, 99),
    ("reverse", "Layer rueckwaerts", "switch", None, False),
    ("stagger_ms", "Versatz pro Token (Welle)", "select",
     [("keiner (alle gleichzeitig)", 0), ("40 ms", 40), ("80 ms", 80), ("150 ms", 150), ("300 ms", 300)], 80),
    ("pitch_mode", "Tonhoehe", "select",
     [("Akkord (Stufe nach Position)", "chord"), ("alle gleich", "unison"),
      ("steigt mit Layer-Norm", "rise"), ("Akkord + Norm", "chord+rise")], "chord"),
    ("base", "Grundton", "select", NOTES, 48),
    ("scale", "Tonleiter", "select", [(k, k) for k in SCALES], "pentatonic"),
    ("stereo", "Stereo nach Position", "switch", None, True),
    ("reverb", "Raum", "select",
     [("trocken", 0), ("Raum", 0.8), ("Halle", 2.0), ("Kathedrale", 4.0)], 2.0),
    ("volume", "Lautstaerke 0..1", "input", None, 0.8),
]
DEFAULTS = {k: d for k, _, _, _, d in SPEC}


class Options(ModalScreen):
    BINDINGS = [("escape", "close", "Schliessen")]
    CSS = """
    Options { align: center middle; }
    #box { width: 84; height: 90%; border: thick $accent; background: $surface; padding: 1 2; }
    .row { height: 3; }
    .row Label { width: 32; padding: 1 0; }
    .row Select, .row Input { width: 1fr; }
    #done { margin-top: 1; width: 100%; }
    """

    def __init__(self, p):
        super().__init__()
        self.p = p

    def compose(self) -> ComposeResult:
        with Vertical(id="box"):
            yield Label("Optionen  (Esc = fertig)")
            with VerticalScroll():
                for key, label, kind, opts, _ in SPEC:
                    with Horizontal(classes="row"):
                        yield Label(label)
                        v = self.p[key]
                        if kind == "select":
                            yield Select(opts, value=v, allow_blank=False, id=f"o_{key}")
                        elif kind == "switch":
                            yield Switch(value=v, id=f"o_{key}")
                        else:
                            yield Input(value=f"{v:g}", id=f"o_{key}")
            yield Button("Fertig", id="done", variant="primary")

    def collect(self):
        p = {}
        for key, _, kind, _, default in SPEC:
            w = self.query_one(f"#o_{key}")
            if kind == "input":
                try:
                    p[key] = float(w.value)
                except ValueError:
                    p[key] = float(self.p[key])
            else:
                p[key] = w.value
        return p

    def action_close(self):
        self.dismiss(self.collect())

    def on_button_pressed(self, e):
        self.dismiss(self.collect())

# ----------------------------------------------------------------------------
# Bar-Chart des Vektors (positiv oben, negativ unten)
# ----------------------------------------------------------------------------
BL = " ▁▂▃▄▅▆▇█"


def bar_chart(v, width=64, rows=3):
    D = len(v)
    edges = np.linspace(0, D, width + 1).astype(int)
    col = []
    for e0, e1 in zip(edges[:-1], edges[1:]):
        c = v[e0:max(e1, e0 + 1)]
        col.append(c[np.abs(c).argmax()])
    col = np.array(col)
    col = col / (np.abs(col).max() + 1e-9)
    eig = np.round(np.abs(col) * rows * 8).astype(int)
    out = Text()
    for r in range(rows - 1, -1, -1):
        for c, e in zip(col, eig):
            out.append(BL[int(np.clip(e - r * 8, 0, 8))] if c >= 0 else " ", style="cyan")
        out.append("\n")
    out.append("─" * width + "\n", style="dim")
    for r in range(rows):
        for c, e in zip(col, eig):
            f = int(np.clip(e - r * 8, 0, 8))
            if c >= 0 or f == 0:
                out.append(" ")
            elif f == 8:
                out.append("█", style="magenta")
            else:
                out.append(BL[8 - f], style="reverse magenta")
        out.append("\n")
    return out

# ----------------------------------------------------------------------------
# App
# ----------------------------------------------------------------------------
class SoundApp(App):
    CSS = """
    #top { height: 3; }
    #prompt { width: 1fr; }
    #pred { height: auto; padding: 0 1; }
    #mid { height: 1fr; }
    #tokens { width: 30; }
    #viz { width: 1fr; border: round $accent; padding: 0 1; }
    #think { height: 3; padding: 0 1; color: $text; }
    #buttons { height: 3; }
    #all { min-width: 20; }
    #status { height: 1; padding: 0 1; color: $text-muted; }
    """
    BINDINGS = [("f5", "play_all", "Alles"), ("f6", "play_sel", "Markierte"),
                ("f7", "play_solo", "Solo"), ("f8", "stop", "Stop"),
                ("f2", "options", "Optionen"), ("f9", "export", "WAV"),
                ("ctrl+r", "run", "Run")]

    def __init__(self, model, tok, device):
        super().__init__()
        self.model, self.tok, self.device = model, tok, device
        self.p = dict(DEFAULTS)
        self.cap = None
        self.vis = None
        self.audio = None
        self._play = None
        self._shown = None

    def compose(self) -> ComposeResult:
        yield Header()
        with Horizontal(id="top"):
            yield Input(value=DEFAULT_PROMPT, id="prompt", placeholder="Text eingeben, Enter = Run")
            yield Button("Run", id="run", variant="primary")
        yield Static("Vorhersage: -", id="pred")
        with Horizontal(id="mid"):
            yield SelectionList(id="tokens")
            yield Static("", id="viz")
        yield Static("", id="think")
        with Horizontal(id="buttons"):
            yield Button("▶  ALLES", id="all", variant="success")
            yield Button("▶ Markierte", id="sel")
            yield Button("▶ Solo", id="solo")
            yield Button("■ Stop", id="stop", variant="error")
            yield Button("⚙ Optionen", id="opts")
            yield Button("WAV", id="wav")
        yield Static("", id="status")
        yield Footer()

    def on_mount(self):
        self.set_interval(0.05, self.tick)
        self.action_run()

    # ---- Helfer
    def status(self, msg):
        self.query_one("#status", Static).update(Text(msg))

    def refresh_vis(self):
        if self.cap:
            srcs, pre, _ = prepare(self.cap, self.p)
            self.vis = pre[srcs[0]]
            self._shown = None

    # ---- Run
    def action_run(self):
        text = self.query_one("#prompt", Input).value
        if not text.strip():
            return
        self.status("rechne ...")
        self.run_worker(lambda: self._capture_job(text), thread=True, exclusive=True, group="cap")

    def _capture_job(self, text):
        try:
            cap = capture(self.model, self.tok, text, self.device)
        except Exception as e:  # noqa
            self.call_from_thread(self.status, f"Fehler: {e!r}")
            return
        self.call_from_thread(self._after_capture, cap)

    def _after_capture(self, cap):
        self.cap = cap
        pred = "  ".join(f"{t!r} {p:.0%}" for t, p in cap.pred[1:4])
        self.query_one("#pred", Static).update(
            Text.assemble(("Vorhersage: ", "dim"), (repr(cap.pred[0][0]), "bold green"),
                          (f" {cap.pred[0][1]:.0%}", "green"), (f"   |  weitere: {pred}", "dim")))
        sl = self.query_one("#tokens", SelectionList)
        sl.clear_options()
        sl.add_options([Selection(Text(f"{i}: {t!r}"), i, True) for i, t in enumerate(cap.tokens)])
        self.refresh_vis()
        self.status(f"{cap.L} Layer · {cap.T} Tokens · D={cap.attn.shape[-1]}  —  F5 spielt alles")
        self.query_one("#all", Button).focus()

    # ---- Abspielen
    def action_play_all(self):
        if self.cap:
            self.play(list(range(self.cap.T)))

    def action_play_sel(self):
        if self.cap:
            self.play(sorted(self.query_one("#tokens", SelectionList).selected))

    def action_play_solo(self):
        if self.cap:
            h = self.query_one("#tokens", SelectionList).highlighted
            self.play([h if h is not None else self.cap.T - 1])

    def action_stop(self):
        if sd:
            sd.stop()
        self._play = None
        self._shown = None

    def play(self, toks):
        if not toks:
            self.status("Keine Tokens ausgewaehlt.")
            return
        self.status("rendere ...")
        p = dict(self.p)
        self.run_worker(lambda: self._render_job(toks, p), thread=True, exclusive=True, group="render")

    def _render_job(self, toks, p):
        try:
            audio, info = synth(self.cap, toks, p)
        except Exception as e:  # noqa
            self.call_from_thread(self.status, f"Fehler: {e!r}")
            return
        self.call_from_thread(self._start, audio, info, len(toks))

    def _start(self, audio, info, n):
        self.audio = audio
        self.action_stop()
        if sd is None:
            self.status("sounddevice fehlt -> WAV-Export mit F9.")
            return
        sd.play(audio, SR)
        info.update(t0=time.monotonic(), dur=len(audio) / SR)
        self._play = info
        self.status(f"spiele {n} Token(s), {len(audio) / SR:.1f}s")

    def action_export(self):
        if self.audio is None:
            self.status("Erst etwas abspielen.")
            return
        name = time.strftime("transformer_%Y%m%d_%H%M%S.wav")
        with wave.open(name, "wb") as f:
            f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
            f.writeframes((np.clip(self.audio, -1, 1) * 32767).astype("<i2").tobytes())
        self.status(f"gespeichert: {name}")

    def action_options(self):
        def done(p):
            if p:
                self.p.update(p)
                self.refresh_vis()
        self.push_screen(Options(self.p), done)

    def on_button_pressed(self, e: Button.Pressed):
        {"run": self.action_run, "all": self.action_play_all, "sel": self.action_play_sel,
         "solo": self.action_play_solo, "stop": self.action_stop,
         "opts": self.action_options, "wav": self.action_export}[e.button.id]()

    def on_input_submitted(self, e: Input.Submitted):
        if e.input.id == "prompt":
            self.action_run()

    # ---- Anzeige
    def tick(self):
        if not self.cap or self.vis is None:
            return
        c = self.cap
        hl = self.query_one("#tokens", SelectionList).highlighted
        t = hl if (hl is not None and hl < c.T) else c.T - 1
        cur, pl = None, self._play
        if pl:
            el = time.monotonic() - pl["t0"]
            if el > pl["dur"]:
                self._play = pl = None
            else:
                r = pl["ranks"].get(t)
                if r is not None:
                    k = int((el - r * pl["stagger_s"]) / pl["layer_s"])
                    if 0 <= k < len(pl["layers"]):
                        cur = pl["layers"][k]
        layer = cur if cur is not None else c.L - 1
        key = (t, layer, cur is not None)
        if key == self._shown:
            return
        self._shown = key
        viz = self.query_one("#viz", Static)
        width = max(20, min(140, viz.size.width - 4))
        head = Text(f"Token {t} {c.tokens[t]!r}  ·  Layer {layer}/{c.L - 1}  "
                    f"·  {'spielt' if cur is not None else 'Ruhe'}\n", style="bold")
        bar = Text("".join("█" if l <= layer else "░" for l in range(c.L)) + "\n\n", style="green")
        viz.update(Text.assemble(head, bar, bar_chart(self.vis[layer, t], width)))
        words = []
        for l in range(layer + 1):
            w = c.lens_txt[l][t]
            if not words or words[-1] != w:
                words.append(w)
        trail = " → ".join(repr(w) for w in words[-8:])
        self.query_one("#think", Static).update(Text.assemble(
            ("Gedanken (Logit Lens): ", "dim"), trail,
            f"\nLayer {layer} haelt das Token fuer {c.lens_txt[layer][t]!r} (p={c.lens_p[layer][t]:.2f})"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="Qwen/Qwen2.5-0.5B")
    ap.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    a = ap.parse_args()
    print("lade Modell ...")
    tok = AutoTokenizer.from_pretrained(a.model)
    model = AutoModelForCausalLM.from_pretrained(a.model, torch_dtype=torch.float32).to(a.device).eval()
    SoundApp(model, tok, a.device).run()


if __name__ == "__main__":
    main()
