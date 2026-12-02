#!/usr/bin/env python3
"""Hoere einen Transformer: Residual-Vektor = Wellenzyklus, Layer = Zeit, Token = Stimme,
Logit Lens = Melodie + Helligkeit."""
import argparse, math, time, wave
from dataclasses import dataclass

import numpy as np
import torch
from rich.text import Text
from transformers import AutoModelForCausalLM, AutoTokenizer
from textual.app import App, ComposeResult
from textual.containers import Horizontal, Vertical, VerticalScroll
from textual.screen import ModalScreen
from textual.widgets import (Button, Checkbox, Footer, Header, Input, Label, Select,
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
PALETTE = [196, 208, 220, 118, 48, 45, 39, 63, 129, 201, 213, 250]


def lens_hash(i):
    """Deterministischer Hash einer Token-ID (int oder np-Array)."""
    return (np.asarray(i, dtype=np.int64) * 2654435761) & 0xFFFFFFFF


def tok_color(i):
    return f"color({PALETTE[int(lens_hash(i) >> 16) % len(PALETTE)]})"

# ----------------------------------------------------------------------------
# Generieren + Capture
# ----------------------------------------------------------------------------
@dataclass
class Capture:
    tokens: list
    n_prompt: int
    prompt_txt: str
    gen_txt: str
    ended: bool
    attn: np.ndarray      # [L, T, D]
    ffn: np.ndarray       # [L, T, D]
    post: np.ndarray      # [L, T, D]
    lens_id: np.ndarray   # [L, T] Top-1 der Lens
    lens_p: np.ndarray    # [L, T] Wahrscheinlichkeit
    lens_ent: np.ndarray  # [L, T] Entropie, normiert 0..1
    lens_txt: list        # [L][T] Text des Top-1
    L: int
    T: int


@torch.no_grad()
def generate_ids(model, tok, text, device, max_new):
    enc = tok(text, return_tensors="pt").to(device)
    out = model.generate(**enc, max_new_tokens=max(1, int(max_new)), do_sample=False,
                         pad_token_id=tok.eos_token_id)
    return out[0].tolist(), enc.input_ids.shape[1]


@torch.no_grad()
def capture(model, tok, ids, n_prompt, device):
    x = torch.tensor([ids], device=device)
    layers = model.model.layers
    L, T = len(layers), len(ids)
    attn, ffn, post = [None] * L, [None] * L, [None] * L
    lid, lp, lent = [None] * L, [None] * L, [None] * L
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
            logp = model.lm_head(model.model.norm(hs)).float().log_softmax(-1)
            pr = logp.exp()
            ent = -(pr * logp).sum(-1) / math.log(logp.shape[-1])
            v, ix = pr.max(-1)
            lid[i], lp[i], lent[i] = ix.cpu().numpy(), v.cpu().numpy(), ent.cpu().numpy()
        return h

    for i, layer in enumerate(layers):
        hooks += [layer.self_attn.register_forward_hook(mk(attn, i)),
                  layer.mlp.register_forward_hook(mk(ffn, i)),
                  layer.register_forward_hook(mk_layer(i))]
    try:
        model(input_ids=x, use_cache=False)
    finally:
        for h in hooks:
            h.remove()

    cache = {}

    def dec(i):
        i = int(i)
        if i not in cache:
            cache[i] = tok.decode([i])
        return cache[i]

    lid, lp, lent = np.stack(lid), np.stack(lp), np.stack(lent)
    lens_txt = [[dec(lid[l, t]) for t in range(T)] for l in range(L)]
    return Capture([dec(i) for i in ids], n_prompt, tok.decode(ids[:n_prompt]),
                   tok.decode(ids[n_prompt:]),
                   T > n_prompt and ids[-1] == tok.eos_token_id,
                   np.stack(attn), np.stack(ffn), np.stack(post),
                   lid, lp, lent, lens_txt, L, T)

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
        lo, hi = np.percentile(n, 5), np.percentile(n, 95)       # robust gegen Attention-Sink
        rel[s] = np.clip((n - lo) / (hi - lo + 1e-9), 0, 1)
        mode = p["dimnorm"]
        if mode == "tokencontrast" and x.shape[1] < 2:
            mode = "contrast"
        if mode == "contrast":
            x = x - x.mean((0, 1), keepdims=True)                # nur das Besondere hoeren
        elif mode == "tokencontrast":
            x = x - x.mean(1, keepdims=True)                     # Token gegeneinander
        if mode == "raw":
            x = x / (np.abs(x).max() + 1e-9)
        else:
            rms = np.sqrt((x ** 2).mean((0, 1), keepdims=True)) + 1e-8
            x = np.tanh(x / rms / 2)                             # jede Dimension gleich wichtig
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
VOICES = {
    "bar_raw": (0.0, "data"),
    "bar_soft": (1.0, "data"),
    "bar_dark": (2.0, "data"),
    "clean_soft": (1.0, "sine"),
    "clean_dark": (1.5, "sine"),
}


def peak(w):
    return w / (np.abs(w).max(axis=-1, keepdims=True) + 1e-9)


def make_cycles(V, fmax, p, tilt_add):
    """V: [Ls, D] -> [Ls, TABLE]. tilt_add: [Ls] zusaetzliche Daempfung der Obertoene pro Layer."""
    tilt, phase = VOICES[p["voice"]]
    X = np.fft.rfft(V - V.mean(1, keepdims=True), axis=1)
    k = np.maximum(np.arange(X.shape[1]), 1.0)
    X = X * k[None, :] ** (-(tilt + tilt_add)[:, None])
    if phase == "sine":
        X = np.abs(X) * np.exp(-1j * np.pi / 2)
    kmax = int(min(0.45 * SR / fmax, TABLE // 2 - 1, X.shape[1] - 1, p["maxharm"]))
    kmax = max(kmax, 1)
    spec = np.zeros((V.shape[0], TABLE // 2 + 1), dtype=complex)
    spec[:, 1:kmax + 1] = X[:, 1:kmax + 1]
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
    fi, fo = min(total, int(0.02 * SR)), min(total, int(0.35 * SR))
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
        ir = np.convolve(ir, np.ones(6) / 6, mode="same")
        ir /= np.sqrt((ir ** 2).sum()) + 1e-9
        res[:, c] = np.fft.irfft(np.fft.rfft(out[:, c], N) * np.fft.rfft(ir, N), N)[:len(out) + n]
    dry = np.pad(out, ((0, n), (0, 0)))
    return dry * (1 - wet) + res * wet * 2.0


def synth(cap, toks, p):
    srcs, pre, rel = prepare(cap, p)
    a = int(max(0, min(p["l_start"], cap.L - 1)))
    b = int(max(a, min(p["l_end"], cap.L - 1)))
    layers = np.arange(a, b + 1)
    if p["reverse"]:
        layers = layers[::-1]
    sc = SCALES[p["scale"]]
    n = len(sc)
    f0 = 440.0 * 2 ** ((p["base"] - 69) / 12)
    mode = p["pitch_mode"]
    voices = []
    for r, t in enumerate(toks):
        for s in srcs:
            V = pre[s][layers, t]
            rl = rel[s][layers, t]
            ids = cap.lens_id[layers, t]
            ent = cap.lens_ent[layers, t]
            base, semi = 0.0, np.zeros(len(layers))
            if mode == "chord":
                base = pos_semitone(t % (3 * n), sc)
            elif mode == "chord+lens":
                base = pos_semitone(t % n, sc)
            if mode in ("lens", "chord+lens"):
                h = lens_hash(ids)
                semi = np.asarray(sc, float)[(h >> 8) % n]
                if mode == "lens":
                    semi = semi + 12 * ((h >> 20) % 2)
            elif mode == "rise":
                semi = quantize(rl * 12, sc)
            semi = base + semi
            tilt_add = 2.5 * np.clip(ent, 0, 1) if p["lens_bright"] else np.zeros(len(layers))
            cyc = make_cycles(V, f0 * 2 ** (semi.max() / 12), p, tilt_add)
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
    ("dimnorm", "Balken-Normierung", "select",
     [("Kontrast: Mittel pro Dimension weg", "contrast"),
      ("Token-Kontrast: Tokens gegeneinander", "tokencontrast"),
      ("Dimensionen ausgleichen", "equal"), ("roh", "raw")], "contrast"),
    ("voice", "Klangfarbe", "select",
     [("Balkenform roh (hart)", "bar_raw"), ("Balkenform weich", "bar_soft"),
      ("Balkenform dunkel", "bar_dark"), ("Obertoene sauber, weich", "clean_soft"),
      ("Obertoene sauber, dunkel", "clean_dark")], "bar_soft"),
    ("maxharm", "Max. Obertoene", "select",
     [("alle", 1000), ("64", 64), ("32", 32), ("16", 16)], 1000),
    ("lens_bright", "Helligkeit folgt Lens-Sicherheit", "switch", None, True),
    ("pitch_mode", "Tonhoehe", "select",
     [("Akkord + Lens-Melodie", "chord+lens"), ("Lens-Melodie", "lens"),
      ("Akkord (Stufe nach Position)", "chord"), ("alle gleich", "unison"),
      ("steigt mit Layer-Norm", "rise")], "chord+lens"),
    ("base", "Grundton", "select", NOTES, 48),
    ("scale", "Tonleiter", "select", [(k, k) for k in SCALES], "pentatonic"),
    ("smooth", "Uebergang zw. Layern", "select", [("fliessend", "smooth"), ("diskret", "discrete")], "smooth"),
    ("layer_ms", "Dauer pro Layer", "select",
     [("150 ms", 150), ("250 ms", 250), ("400 ms", 400), ("700 ms", 700), ("1200 ms", 1200)], 400),
    ("stagger_ms", "Versatz pro Token (Welle)", "select",
     [("keiner (alle gleichzeitig)", 0), ("40 ms", 40), ("80 ms", 80), ("150 ms", 150), ("300 ms", 300)], 80),
    ("l_start", "Start-Layer", "input", None, 0),
    ("l_end", "End-Layer", "input", None, 99),
    ("reverse", "Layer rueckwaerts", "switch", None, False),
    ("stereo", "Stereo nach Position", "switch", None, True),
    ("reverb", "Raum", "select",
     [("trocken", 0), ("Raum", 0.8), ("Halle", 2.0), ("Kathedrale", 4.0)], 2.0),
    ("volume", "Lautstaerke 0..1", "input", None, 0.8),
    ("max_new", "Max. neue Tokens", "input", None, 40),
    ("autoplay", "Nach Run automatisch abspielen", "switch", None, True),
]
DEFAULTS = {k: d for k, _, _, _, d in SPEC}


class Options(ModalScreen):
    BINDINGS = [("escape", "close", "Schliessen")]
    CSS = """
    Options { align: center middle; }
    #box { width: 84; height: 90%; border: thick $accent; background: $surface; padding: 1 2; }
    #box VerticalScroll { height: 1fr; }
    .row { height: 3; }
    .row Label { width: 34; padding: 1 0; }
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
        p = {
        }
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
# Anzeige: alle Bar-Charts gleichzeitig
# ----------------------------------------------------------------------------
BL = " ▁▂▃▄▅▆▇█"


def bars(v, width, scale):
    """Zwei Zeilen: positive Balken oben (cyan), negative unten (magenta). Gemeinsame Skala."""
    D = len(v)
    edges = np.linspace(0, D, width + 1).astype(int)
    col = np.zeros(width)
    for i, (a, b) in enumerate(zip(edges[:-1], edges[1:])):
        c = v[a:max(b, a + 1)]
        col[i] = c[np.abs(c).argmax()]
    lv = np.clip(np.round(np.abs(col) / (scale + 1e-9) * 8), 0, 8).astype(int)
    up, dn = Text(), Text()
    for c, l in zip(col, lv):
        if c >= 0:
            up.append(BL[l], style="cyan")
            dn.append(" ")
        else:
            up.append(" ")
            if l == 0:
                dn.append(" ")
            elif l == 8:
                dn.append("█", style="magenta")
            else:
                dn.append(BL[8 - l], style="reverse magenta")
    return up, dn


def lens_strip(cap, t, cur, width):
    """Ein Streifen ueber alle Layer. Farbe = Lens-Token, hell = sicher, gedimmt = unsicher."""
    w = max(1, width // cap.L)
    out = Text()
    for l in range(cap.L):
        if l == cur:
            out.append("█" * w, style="bold white")
            continue
        p = float(cap.lens_p[l, t])
        ch = "█" if p >= 0.3 else "▒"
        st = tok_color(cap.lens_id[l, t]) + ("" if p >= 0.1 else " dim")
        out.append(ch * w, style=st)
    return out

# ----------------------------------------------------------------------------
# App
# ----------------------------------------------------------------------------
BLOCK = 4  # Zeilen pro Token in der Visualisierung


class SoundApp(App):
    CSS = """
    #top { height: 3; }
    #prompt { width: 1fr; }
    #one { width: 20; }
    #pred { height: auto; padding: 0 1; }
    #mid { height: 1fr; }
    #tokens { width: 38; }
    #vizscroll { width: 1fr; border: round $accent; }
    #viz { padding: 0 1; }
    #think { height: 4; padding: 0 1; }
    #buttons { height: 3; }
    #all { min-width: 20; }
    #status { height: 1; padding: 0 1; color: $text-muted; }
    """
    BINDINGS = [("f5", "play_all", "Alles"), ("f6", "play_sel", "Markierte"),
                ("f7", "play_solo", "Solo"), ("f8", "stop", "Stop"),
                ("f3", "up", "Hoch"), ("f4", "down", "Runter"),
                ("f10", "toggle", "Haken"),
                ("f2", "options", "Optionen"), ("f9", "export", "WAV"),
                ("ctrl+t", "one", "Nur 1 Token"), ("ctrl+r", "run", "Run")]

    def __init__(self, model, tok, device):
        super().__init__()
        self.model, self.tok, self.device = model, tok, device
        self.p = dict(DEFAULTS)
        self.cap = None
        self.vis = None
        self.vscale = 1.0
        self.audio = None
        self._play = None
        self._shown = None
        self._hl = None

    def compose(self) -> ComposeResult:
        yield Header()
        with Horizontal(id="top"):
            yield Input(value=DEFAULT_PROMPT, id="prompt", placeholder="Text eingeben, Enter = Generieren")
            yield Checkbox("nur 1 Token", id="one")
            yield Button("Run", id="run", variant="primary")
        yield Static("Vorhersage: -", id="pred")
        with Horizontal(id="mid"):
            yield SelectionList(id="tokens")
            with VerticalScroll(id="vizscroll"):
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
        # Nur das Prompt-Feld darf Fokus haben -> Tippen landet immer dort
        for w in list(self.query(Button)) + list(self.query(Checkbox)) + list(self.query(SelectionList)):
            w.can_focus = False
        self.query_one("#vizscroll").can_focus = False
        self.query_one("#prompt", Input).focus()
        self.set_interval(0.05, self.tick)
        self.action_run()

    # ---- Helfer
    def status(self, msg):
        self.query_one("#status", Static).update(Text(msg))

    def refocus(self):
        if len(self.screen_stack) == 1:
            pr = self.query_one("#prompt", Input)
            if self.focused is not pr:
                pr.focus()

    def refresh_vis(self):
        if self.cap:
            srcs, pre, _ = prepare(self.cap, self.p)
            self.vis = pre[srcs[0]]
            self.vscale = float(np.percentile(np.abs(self.vis), 99)) + 1e-9
            self._shown = None

    # ---- Generieren
    def action_run(self):
        text = self.query_one("#prompt", Input).value
        if not text.strip():
            return
        one = self.query_one("#one", Checkbox).value
        max_new = 1 if one else int(self.p["max_new"])
        self.action_stop()
        self.status("generiere und analysiere ...")
        self.run_worker(lambda: self._capture_job(text, max_new), thread=True,
                        exclusive=True, group="cap")

    def _capture_job(self, text, max_new):
        try:
            ids, n_prompt = generate_ids(self.model, self.tok, text, self.device, max_new)
            cap = capture(self.model, self.tok, ids, n_prompt, self.device)
        except Exception as e:  # noqa
            self.call_from_thread(self.status, f"Fehler: {e!r}")
            return
        self.call_from_thread(self._after_capture, cap)

    def _after_capture(self, cap):
        self.cap = cap
        nxt = cap.lens_txt[cap.L - 1]
        sl = self.query_one("#tokens", SelectionList)
        sl.clear_options()
        items = []
        for i, t in enumerate(cap.tokens):
            gen = i >= cap.n_prompt
            label = Text(f"{i:>2}: {t!r} → {nxt[i]!r}", style="green" if gen else "")
            items.append(Selection(label, i, True))
        sl.add_options(items)
        sl.highlighted = cap.T - 1
        n_gen = cap.T - cap.n_prompt
        end = "  ·  <|endoftext|> erreicht" if cap.ended else ""
        self.query_one("#pred", Static).update(Text.assemble(
            ("Text: ", "dim"), cap.prompt_txt, (cap.gen_txt, "bold green"),
            (f"\n{n_gen} neue Tokens{end}", "dim")))
        self.refresh_vis()
        self.status(f"{cap.L} Layer · {cap.T} Tokens · D={cap.attn.shape[-1]}")
        self.refocus()
        if self.p["autoplay"]:
            self.action_play_all()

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

    def action_up(self):
        self.query_one("#tokens", SelectionList).action_cursor_up()

    def action_down(self):
        self.query_one("#tokens", SelectionList).action_cursor_down()

    def action_toggle(self):
        self.query_one("#tokens", SelectionList).action_select()

    def action_one(self):
        cb = self.query_one("#one", Checkbox)
        cb.value = not cb.value

    def play(self, toks):
        if not toks:
            self.status("Keine Tokens ausgewaehlt.")
            return
        self.status("rendere ...")
        p = dict(self.p)
        self.run_worker(lambda: self._render_job(toks, p), thread=True,
                        exclusive=True, group="render")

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
            self.call_after_refresh(self.refocus)
        self.push_screen(Options(self.p), done)

    def on_button_pressed(self, e: Button.Pressed):
        {"run": self.action_run, "all": self.action_play_all, "sel": self.action_play_sel,
         "solo": self.action_play_solo, "stop": self.action_stop,
         "opts": self.action_options, "wav": self.action_export}[e.button.id]()
        self.refocus()

    def on_input_submitted(self, e: Input.Submitted):
        if e.input.id == "prompt":
            self.action_run()

    # ---- Live-Anzeige
    def tick(self):
        self.refocus()
        if not self.cap or self.vis is None:
            return
        c = self.cap
        sl = self.query_one("#tokens", SelectionList)
        hl = sl.highlighted
        hl = hl if (hl is not None and hl < c.T) else c.T - 1

        # aktueller Layer pro Token (Welle mit Versatz)
        cur = {}
        pl = self._play
        if pl:
            el = time.monotonic() - pl["t0"]
            if el > pl["dur"]:
                self._play = pl = None
                self._shown = None
            else:
                for t, r in pl["ranks"].items():
                    k = int((el - r * pl["stagger_s"]) / pl["layer_s"])
                    if k < 0:
                        cur[t] = (pl["layers"][0], False)
                    elif k < len(pl["layers"]):
                        cur[t] = (pl["layers"][k], True)
                    else:
                        cur[t] = (pl["layers"][-1], False)
        key = (hl, tuple(sorted(cur.items())), bool(pl))
        if key == self._shown:
            return
        self._shown = key

        viz = self.query_one("#viz", Static)
        width = max(24, min(160, self.query_one("#vizscroll").size.width - 6))
        selected = set(sl.selected)
        out = Text()
        for t in range(c.T):
            layer, active = cur.get(t, (c.L - 1, False))
            gen = t >= c.n_prompt
            mark = "▶" if t == hl else " "
            style = ("bold " if t == hl else "") + ("green" if gen else "white")
            if t not in selected:
                style += " dim"
            word = c.lens_txt[layer][t]
            out.append(f"{mark}{t:>2} {c.tokens[t]!r}", style=style)
            out.append(f"   L{layer:<2} Lens: ", style="dim")
            out.append(f"{word!r} {c.lens_p[layer, t]:.0%}\n", style=tok_color(c.lens_id[layer, t]))
            up, dn = bars(self.vis[layer, t], width, self.vscale)
            out.append_text(up); out.append("\n")
            out.append_text(dn); out.append("\n")
            out.append_text(lens_strip(c, t, layer if active else None, width))
            out.append("\n")
        viz.update(out)
        if hl != self._hl:
            self._hl = hl
            self.query_one("#vizscroll").scroll_to(y=max(0, hl * BLOCK - BLOCK), animate=False)

        # Gedankenverlauf: markiertes Token und letztes Token
        def trail(t):
            layer = cur.get(t, (c.L - 1, False))[0]
            words = []
            for l in range(layer + 1):
                w = c.lens_txt[l][t]
                if not words or words[-1] != w:
                    words.append(w)
            return " → ".join(repr(w) for w in words[-8:])

        last = c.T - 1
        txt = Text.assemble(("Gedanken Token ", "dim"), (f"{hl} {c.tokens[hl]!r}", "bold"),
                            (": ", "dim"), trail(hl))
        if last != hl:
            txt.append("\n")
            txt.append_text(Text.assemble(("Gedanken Satzende ", "dim"),
                                          (f"{last} {c.tokens[last]!r}", "bold"),
                                          (": ", "dim"), trail(last)))
        self.query_one("#think", Static).update(txt)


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
