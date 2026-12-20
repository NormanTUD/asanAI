#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = [
#   "torch>=2.6,<3",
#   "transformers>=5.19,<6",
#   "peft>=0.22,<1",
#   "gradio>=6.34,<7",
#   "plotly>=6,<7",
#   "numpy>=2,<3",
#   "scipy>=1.11,<2",
#   "scikit-learn>=1.4,<2",
#   "pandas>=2,<4",
#   "ripser>=0.7.1",
# ]
#
# [[tool.uv.index]]
# name = "pytorch-cpu"
# url = "https://download.pytorch.org/whl/cpu"
# explicit = true
#
# [tool.uv.sources]
# torch = { index = "pytorch-cpu", marker = "sys_platform == 'linux'" }
# ///
"""Plato Probe: a mechanistic-interpretability workbench for world-model homomorphisms."""
from __future__ import annotations

import argparse
import gc
import json
import math
import os
import random
import re
import shutil
import sys
import tempfile
import time
import traceback
from collections import OrderedDict
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Iterable

os.environ.setdefault("GRADIO_ANALYTICS_ENABLED", "False")
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

APP_TITLE = "Plato Probe"
APP_VERSION = "0.1.0"
DEFAULT_RUNS = "plato_runs"
BUILTIN_HF = [
    "openai-community/gpt2",
    "distilbert/distilgpt2",
    "EleutherAI/pythia-70m-deduped",
    "EleutherAI/pythia-160m-deduped",
    "HuggingFaceTB/SmolLM2-135M",
    "HuggingFaceTB/SmolLM2-360M",
    "Qwen/Qwen2.5-0.5B",
    "TinyLlama/TinyLlama-1.1B-Chat-v1.0",
    "hf-internal-testing/tiny-random-gpt2",
]
SYNTH_TASKS = ["cyclic", "grid", "points3d", "modadd", "othello4"]
WORLD_DATASETS = SYNTH_TASKS + ["geo", "time", "anchors"]
HF_ONLY_DATASETS = {"geo", "time", "anchors"}

TINY_PRESETS = {
    "cyclic": dict(n_layer=2, n_head=4, n_embd=64, block_size=64, steps=300, lr=3e-3, batch=32, n_train=600, seq_len=24, n=23, seed_data=1234),
    "grid": dict(n_layer=2, n_head=4, n_embd=64, block_size=64, steps=600, lr=3e-3, batch=32, n_train=1200, seq_len=16, width=4, height=4, seed_data=2345),
    "points3d": dict(n_layer=2, n_head=4, n_embd=64, block_size=64, steps=800, lr=3e-3, batch=32, n_train=1500, n_points=16, size=3, seed_data=2789),
    "modadd": dict(n_layer=2, n_head=4, n_embd=64, block_size=32, steps=2000, lr=2e-3, batch=64, n_train=1400, p=7, seed_data=3456),
    "othello4": dict(n_layer=3, n_head=4, n_embd=96, block_size=64, steps=1000, lr=1.5e-3, batch=32, n_train=1600, size=4, seq_len=48, seed_data=4567),
}


def runs_dir() -> Path:
    p = Path(os.environ.get("PLATO_RUNS", DEFAULT_RUNS))
    p.mkdir(parents=True, exist_ok=True)
    return p


def now_iso() -> str:
    return time.strftime("%Y-%m-%d %H:%M:%S")


def clear_cuda() -> None:
    if torch.cuda.is_available():
        torch.cuda.empty_cache()


def set_seed(seed: int) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


def safe_json(obj: Any) -> Any:
    if isinstance(obj, (np.floating, np.integer)):
        return obj.item()
    if isinstance(obj, np.ndarray):
        return obj.tolist()
    if isinstance(obj, dict):
        return {str(k): safe_json(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [safe_json(v) for v in obj]
    if isinstance(obj, Path):
        return str(obj)
    if isinstance(obj, float) and (math.isnan(obj) or math.isinf(obj)):
        return None
    return obj


def device_name() -> str:
    return "cuda" if torch.cuda.is_available() else "cpu"


def short_err(e: BaseException) -> str:
    tb = traceback.format_exc(limit=4)
    return f"**Fehler:** `{type(e).__name__}: {e}`\n\n```text\n{tb}\n```"


@dataclass
class Item:
    text: str
    words: list[str]
    anns: list[dict[str, Any] | None]


@dataclass
class Sample:
    item_idx: int
    word_idx: int
    vars: dict[str, int]
    geom: np.ndarray | None
    primary: Any


@dataclass
class Prepared:
    dataset: str
    params: dict[str, Any]
    meta: dict[str, Any]
    items: list[Item]
    tokens_meta: list[dict[str, Any]]
    samples: list[Sample]
    X: list[np.ndarray]
    geom: np.ndarray
    primary: np.ndarray
    var_labels: dict[str, np.ndarray]
    pairs: list[tuple[int, int, str]]
    entropy: np.ndarray
    stages: int
    d_model: int


OTHELLO_DIRS = [(dx, dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (dx, dy) != (0, 0)]


def othello_initial(size: int) -> np.ndarray:
    b = np.zeros((size, size), dtype=np.int8)
    mid = size // 2
    b[mid - 1, mid - 1] = -1
    b[mid, mid] = -1
    b[mid, mid - 1] = 1
    b[mid - 1, mid] = 1
    return b


def othello_legal_moves(board: np.ndarray, side: int) -> list[tuple[int, int, list[tuple[int, int]]]]:
    size = board.shape[0]
    out = []
    for y in range(size):
        for x in range(size):
            if board[y, x] != 0:
                continue
            flips: list[tuple[int, int]] = []
            for dx, dy in OTHELLO_DIRS:
                cx, cy = x + dx, y + dy
                line = []
                while 0 <= cx < size and 0 <= cy < size and board[cy, cx] == -side:
                    line.append((cx, cy))
                    cx += dx
                    cy += dy
                if line and 0 <= cx < size and 0 <= cy < size and board[cy, cx] == side:
                    flips.extend(line)
            if flips:
                out.append((x, y, flips))
    return out


def othello_apply(board: np.ndarray, side: int, token: str) -> tuple[np.ndarray, int] | None:
    if token == "pass":
        return board.copy(), -side
    size = board.shape[0]
    m = re.fullmatch(r"([a-z])(\d+)", token)
    if not m:
        return None
    x = ord(m.group(1)) - 97
    y = int(m.group(2)) - 1
    if not (0 <= x < size and 0 <= y < size) or board[y, x] != 0:
        return None
    flips: list[tuple[int, int]] = []
    for dx, dy in OTHELLO_DIRS:
        cx, cy = x + dx, y + dy
        line = []
        while 0 <= cx < size and 0 <= cy < size and board[cy, cx] == -side:
            line.append((cx, cy))
            cx += dx
            cy += dy
        if line and 0 <= cx < size and 0 <= cy < size and board[cy, cx] == side:
            flips.extend(line)
    if not flips:
        return None
    nb = board.copy()
    nb[y, x] = side
    for fx, fy in flips:
        nb[fy, fx] = side
    return nb, -side


def othello_square(x: int, y: int) -> str:
    return chr(97 + x) + str(y + 1)


def pixel_to_state(value: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    cells = np.where(value > 0, 1, np.where(value < 0, 2, 0)).astype(int)
    return cells, value.astype(float).ravel(), int((value > 0).sum())


def graph_entropy(logits: np.ndarray) -> float:
    z = logits.astype(np.float64)
    z = z - z.max()
    p = np.exp(z)
    p /= p.sum() + 1e-12
    return float(-(p * np.log(p + 1e-12)).sum())


def make_grid_item(width: int, height: int, seq_len: int, rng: random.Random) -> Item:
    moves = [(-1, 0), (1, 0), (0, -1), (0, 1)]
    names = ["u", "d", "l", "r"]
    x, y = width // 2, height // 2
    words = ["start"]
    anns: list[dict[str, Any] | None] = [dict(vars={"x": x, "y": y, "cell": y * width + x}, geom=np.array([x / max(1, width - 1), y / max(1, height - 1)], dtype=float), primary=y * width + x)]
    for _ in range(seq_len - 1):
        opts = []
        for i, (dx, dy) in enumerate(moves):
            nx, ny = x + dx, y + dy
            if 0 <= nx < width and 0 <= ny < height:
                opts.append((i, nx, ny))
        i, x, y = rng.choice(opts)
        words.append(names[i])
        anns.append(dict(vars={"x": x, "y": y, "cell": y * width + x}, geom=np.array([x / max(1, width - 1), y / max(1, height - 1)], dtype=float), primary=y * width + x))
    return Item(" ".join(words), words, anns)


def make_cyclic_item(n: int, seq_len: int, rng: random.Random) -> Item:
    start = rng.randrange(n)
    vals = [(start + t) % n for t in range(seq_len)]
    words = [str(v) for v in vals]
    anns = [dict(vars={"value": v}, geom=np.array([math.cos(2 * math.pi * v / n), math.sin(2 * math.pi * v / n)]), primary=v) for v in vals]
    return Item(" ".join(words), words, anns)


def make_points3d_item(size: int, n_points: int, rng: random.Random) -> Item:
    x, y, z = rng.randrange(size), rng.randrange(size), rng.randrange(size)
    dirs = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]
    words: list[str] = []
    anns: list[dict[str, Any] | None] = []
    scale = max(1, size - 1)
    for t in range(n_points):
        words.extend([str(x), str(y), str(z)])
        anns.extend([None, None, None])
        anns[-1] = dict(vars={"x": x, "y": y, "z": z, "cell": (z * size + y) * size + x}, geom=np.array([x / scale, y / scale, z / scale], dtype=float), primary=(z * size + y) * size + x)
        if t + 1 < n_points:
            opts = []
            for dx, dy, dz in dirs:
                nx, ny, nz = x + dx, y + dy, z + dz
                if 0 <= nx < size and 0 <= ny < size and 0 <= nz < size:
                    opts.append((nx, ny, nz))
            x, y, z = rng.choice(opts)
    return Item(" ".join(words), words, anns)


def make_modadd_item(p: int, a: int, b: int) -> Item:
    c = (a + b) % p
    words = [str(a), str(b), "=", str(c)]
    def circle(z: int) -> list[float]:
        return [math.cos(2 * math.pi * z / p), math.sin(2 * math.pi * z / p)]
    g = np.array(circle(a) + circle(b) + circle(c), dtype=float)
    anns: list[dict[str, Any] | None] = [None, None, None, None]
    anns[2] = dict(vars={"a": a, "b": b, "c": c}, geom=g, primary=c)
    return Item(" ".join(words), words, anns)


def make_othello_item(size: int, max_len: int, rng: random.Random) -> Item:
    board = othello_initial(size)
    side = 1
    words: list[str] = []
    anns: list[dict[str, Any] | None] = []
    for _ in range(max_len):
        moves = othello_legal_moves(board, side)
        if moves:
            x, y, flips = rng.choice(moves)
            nb = board.copy()
            nb[y, x] = side
            for fx, fy in flips:
                nb[fy, fx] = side
            tok = othello_square(x, y)
        else:
            nb = board.copy()
            tok = "pass"
        board = nb
        side = -side
        cells = np.where(board > 0, 1, np.where(board < 0, 2, 0)).astype(int)
        flat = cells.ravel()
        v = {f"cell_{i}": int(flat[i]) for i in range(len(flat))}
        v["side"] = 0 if side == 1 else 1
        cnt = int((board > 0).sum())
        v["count_b"] = cnt
        anns.append(dict(vars=v, geom=np.concatenate([board.astype(float).ravel(), [float(side)]]), primary=cnt))
        words.append(tok)
        if not othello_legal_moves(board, side) and not othello_legal_moves(board, -side):
            break
    return Item(" ".join(words), words, anns)


CITIES = [
    ("Berlin", 52.520, 13.405), ("Paris", 48.857, 2.352), ("London", 51.507, -0.128), ("Madrid", 40.417, -3.704),
    ("Rome", 41.903, 12.496), ("Lisbon", 38.722, -9.139), ("Vienna", 48.208, 16.373), ("Prague", 50.075, 14.438),
    ("Warsaw", 52.230, 21.012), ("Stockholm", 59.329, 18.069), ("Oslo", 59.914, 10.752), ("Copenhagen", 55.676, 12.568),
    ("Amsterdam", 52.370, 4.904), ("Brussels", 50.850, 4.352), ("Dublin", 53.350, -6.260), ("Athens", 37.984, 23.728),
    ("Istanbul", 41.008, 28.978), ("Moscow", 55.756, 37.617), ("Kyiv", 50.450, 30.523), ("Cairo", 30.044, 31.236),
    ("Nairobi", -1.286, 36.817), ("Lagos", 6.524, 3.379), ("Johannesburg", -26.204, 28.047), ("Cape Town", -33.925, 18.424),
    ("Dubai", 25.204, 55.271), ("Mumbai", 19.076, 72.877), ("Delhi", 28.614, 77.209), ("Bangkok", 13.756, 100.502),
    ("Singapore", 1.352, 103.820), ("Beijing", 39.904, 116.407), ("Shanghai", 31.230, 121.474), ("Tokyo", 35.680, 139.691),
    ("Seoul", 37.566, 126.978), ("Sydney", -33.868, 151.209), ("Melbourne", -37.814, 144.963), ("Auckland", -36.848, 174.763),
    ("New York", 40.713, -74.006), ("Los Angeles", 34.052, -118.244), ("Chicago", 41.878, -87.630), ("Toronto", 43.653, -79.383),
    ("Mexico City", 19.433, -99.133), ("Sao Paulo", -23.551, -46.633), ("Buenos Aires", -34.604, -58.382), ("Lima", -12.046, -77.043),
    ("Bogota", 4.711, -74.072),
]

FIGURES = [
    ("Albert Einstein", 1879), ("Isaac Newton", 1643), ("Galileo Galilei", 1564), ("Leonardo da Vinci", 1452),
    ("Michelangelo", 1475), ("William Shakespeare", 1564), ("Ludwig van Beethoven", 1770), ("Wolfgang Amadeus Mozart", 1756),
    ("Johann Sebastian Bach", 1685), ("Immanuel Kant", 1724), ("Charles Darwin", 1809), ("Marie Curie", 1867),
    ("Nikola Tesla", 1856), ("Thomas Edison", 1847), ("Alexander Graham Bell", 1847), ("Ada Lovelace", 1815),
    ("Alan Turing", 1912), ("John von Neumann", 1903), ("Kurt Godel", 1906), ("Max Planck", 1858),
    ("Niels Bohr", 1885), ("Werner Heisenberg", 1901), ("Richard Feynman", 1918), ("Stephen Hawking", 1942),
    ("Tim Berners-Lee", 1955), ("Steve Jobs", 1955), ("Bill Gates", 1955), ("Barack Obama", 1961),
    ("Nelson Mandela", 1918), ("Mahatma Gandhi", 1869), ("Martin Luther King Jr", 1929), ("Abraham Lincoln", 1809),
    ("George Washington", 1732), ("Napoleon Bonaparte", 1769), ("Christopher Columbus", 1451), ("Johannes Gutenberg", 1400),
    ("Ferdinand Magellan", 1480), ("Vasco da Gama", 1460), ("Dante Alighieri", 1265), ("Johannes Kepler", 1571),
    ("Rene Descartes", 1596), ("Voltaire", 1694), ("Friedrich Nietzsche", 1844), ("Karl Marx", 1818),
    ("Sigmund Freud", 1856), ("Carl Jung", 1875), ("Pablo Picasso", 1881), ("Vincent van Gogh", 1853),
    ("Claude Monet", 1840), ("Frida Kahlo", 1907), ("Andy Warhol", 1928), ("Bob Dylan", 1941),
]

ANCHORS = {
    "animal": ["dog", "cat", "horse", "tiger", "elephant", "whale", "eagle", "shark"],
    "country": ["Germany", "France", "Japan", "Brazil", "Egypt", "India", "Canada", "Australia"],
    "color": ["red", "blue", "green", "yellow", "black", "white", "purple", "orange"],
    "tool": ["hammer", "screwdriver", "saw", "knife", "spoon", "fork", "ladder", "rope"],
    "body": ["hand", "foot", "eye", "ear", "nose", "mouth", "heart", "brain"],
    "nature": ["mountain", "river", "ocean", "forest", "desert", "cloud", "rain", "snow"],
    "emotion": ["joy", "anger", "fear", "sadness", "surprise", "love", "hope", "pride"],
    "profession": ["doctor", "teacher", "farmer", "engineer", "artist", "lawyer", "chef", "pilot"],
}


def dataset_spec(name: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
    p = dict(params or {})
    if name == "cyclic":
        n = int(p.get("n", 23))
        return dict(mode="class", probe_vars=["value"], var_sizes={"value": n}, primary_var="value", geom_dim=2, alphabet=[str(i) for i in range(n)], geometry="circle", continuous=False)
    if name == "grid":
        w, h = int(p.get("width", 4)), int(p.get("height", 4))
        vars_ = {"x": w, "y": h, "cell": w * h}
        return dict(mode="class", probe_vars=["x", "y", "cell"], var_sizes=vars_, primary_var="cell", geom_dim=2, alphabet=["start", "u", "d", "l", "r"], geometry="grid", continuous=False)
    if name == "points3d":
        size = int(p.get("size", 4))
        return dict(mode="regression", probe_vars=[], var_sizes={}, primary_var=None, geom_dim=3, alphabet=[str(i) for i in range(size)], geometry="lattice3d", continuous=True, size=size, n_points=int(p.get("n_points", 16)))
    if name == "modadd":
        m = int(p.get("p", 7))
        return dict(mode="class", probe_vars=["a", "b", "c"], var_sizes={"a": m, "b": m, "c": m}, primary_var="c", geom_dim=6, alphabet=[str(i) for i in range(m)] + ["="], geometry="circle", continuous=False, p=m)
    if name == "othello4":
        size = int(p.get("size", 4))
        cells = size * size
        squares = [othello_square(x, y) for y in range(size) for x in range(size)]
        probe_vars = [f"cell_{i}" for i in range(cells)] + ["side"]
        var_sizes = {f"cell_{i}": 3 for i in range(cells)}
        var_sizes["side"] = 2
        var_sizes["count_b"] = cells + 1
        return dict(mode="class", probe_vars=probe_vars, var_sizes=var_sizes, primary_var="count_b", geom_dim=cells + 1, alphabet=squares + ["pass"], geometry="board", continuous=False, size=size)
    if name == "geo":
        return dict(mode="regression", probe_vars=[], var_sizes={}, primary_var=None, geom_dim=2, alphabet=None, geometry="euclidean", continuous=True, n_items=len(CITIES))
    if name == "time":
        return dict(mode="regression", probe_vars=[], var_sizes={}, primary_var=None, geom_dim=1, alphabet=None, geometry="line", continuous=True, n_items=len(FIGURES))
    if name == "anchors":
        cats = list(ANCHORS.keys())
        vs = {"category": len(cats)}
        return dict(mode="class", probe_vars=["category"], var_sizes=vs, primary_var="category", geom_dim=len(cats), alphabet=None, geometry="simplex", continuous=False, n_items=sum(len(v) for v in ANCHORS.values()), categories=cats)
    raise ValueError(f"Unbekannter Datensatz: {name}")


def build_world_items(name: str, params: dict[str, Any], n_items: int, seed: int) -> tuple[list[Item], dict[str, Any]]:
    rng = random.Random(seed)
    meta = dataset_spec(name, params)
    if name == "geo":
        items = []
        for city, lat, lon in CITIES:
            text = f"The city of {city} is located at the coordinates"
            words = text.split()
            g = np.array([lat, lon], dtype=float)
            anns: list[dict[str, Any] | None] = [None] * len(words)
            anns[-1] = dict(vars={}, geom=g, primary=lat)
            items.append(Item(text, words, anns))
        return items, meta
    if name == "time":
        items = []
        for person, year in FIGURES:
            text = f"The year {person} was born is"
            words = text.split()
            g = np.array([float(year)], dtype=float)
            anns = [None] * len(words)
            anns[-1] = dict(vars={}, geom=g, primary=float(year))
            items.append(Item(text, words, anns))
        return items, meta
    if name == "anchors":
        items = []
        cats = meta["categories"]
        for ci, cat in enumerate(cats):
            for w in ANCHORS[cat]:
                text = f"The word {w} refers to"
                words = text.split()
                anns = [None] * len(words)
                onehot = np.zeros(len(cats), dtype=float)
                onehot[ci] = 1.0
                anns[-1] = dict(vars={"category": ci}, geom=onehot, primary=ci)
                items.append(Item(text, words, anns))
        return items, meta
    if name == "cyclic":
        n = int(params.get("n", meta["alphabet"].__len__()))
        seq_len = int(params.get("seq_len", 24))
        items = [make_cyclic_item(n, seq_len, rng) for _ in range(n_items)]
        return items, meta
    if name == "grid":
        w, h = int(params.get("width", 4)), int(params.get("height", 4))
        seq_len = int(params.get("seq_len", 16))
        items = [make_grid_item(w, h, seq_len, rng) for _ in range(n_items)]
        return items, meta
    if name == "points3d":
        size = int(params.get("size", 4))
        n_points = int(params.get("n_points", 16))
        items = [make_points3d_item(size, n_points, rng) for _ in range(n_items)]
        return items, meta
    if name == "modadd":
        p = int(params.get("p", meta["p"]))
        pairs = [(a, b) for a in range(p) for b in range(p)]
        items = []
        if n_items <= len(pairs):
            sel = pairs[:n_items]
        else:
            reps = max(1, (n_items + len(pairs) - 1) // len(pairs))
            order = pairs * reps
            rng.shuffle(order)
            sel = order[:n_items]
        for a, b in sel:
            items.append(make_modadd_item(p, a, b))
        return items, meta
    if name == "othello4":
        size = int(params.get("size", 4))
        max_len = int(params.get("seq_len", 48))
        items = [make_othello_item(size, max_len, rng) for _ in range(n_items)]
        return items, meta
    raise ValueError(name)


class TinyTokenizer:
    def __init__(self, alphabet: Iterable[str]):
        self.tokens = ["<pad>"] + list(alphabet)
        self.stoi = {t: i for i, t in enumerate(self.tokens)}
        self.pad_id = 0

    def encode_tokens(self, toks: Iterable[str]) -> list[int]:
        out = []
        for t in toks:
            if t not in self.stoi:
                raise ValueError(f"Token {t!r} nicht im Vokabular {self.tokens[1:]}")
            out.append(self.stoi[t])
        return out

    def encode_text(self, text: str) -> list[int]:
        parts = text.split()
        if not parts:
            raise ValueError("Leerer Text")
        return self.encode_tokens(parts)

    def decode(self, ids: Iterable[int]) -> list[str]:
        return [self.tokens[int(i)] if 0 <= int(i) < len(self.tokens) else "?" for i in ids]

    def __len__(self) -> int:
        return len(self.tokens)


class TinyBlock(nn.Module):
    def __init__(self, d_model: int, n_head: int):
        super().__init__()
        self.ln1 = nn.LayerNorm(d_model)
        self.qkv = nn.Linear(d_model, 3 * d_model)
        self.proj = nn.Linear(d_model, d_model)
        self.ln2 = nn.LayerNorm(d_model)
        self.fc = nn.Linear(d_model, 4 * d_model)
        self.fc2 = nn.Linear(4 * d_model, d_model)
        self.n_head = n_head
        self.d_model = d_model

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        b, t, d = x.shape
        q, k, v = self.qkv(self.ln1(x)).split(d, dim=-1)
        hd = d // self.n_head
        q = q.view(b, t, self.n_head, hd).transpose(1, 2)
        k = k.view(b, t, self.n_head, hd).transpose(1, 2)
        v = v.view(b, t, self.n_head, hd).transpose(1, 2)
        y = F.scaled_dot_product_attention(q, k, v, is_causal=True).transpose(1, 2).contiguous().view(b, t, d)
        x = x + self.proj(y)
        x = x + self.fc2(F.gelu(self.fc(self.ln2(x))))
        return x


class TinyGPT(nn.Module):
    def __init__(self, vocab_size: int, n_layer: int, n_head: int, n_embd: int, block_size: int):
        super().__init__()
        self.cfg = dict(vocab_size=vocab_size, n_layer=n_layer, n_head=n_head, n_embd=n_embd, block_size=block_size)
        self.wte = nn.Embedding(vocab_size, n_embd)
        self.wpe = nn.Embedding(block_size, n_embd)
        self.blocks = nn.ModuleList([TinyBlock(n_embd, n_head) for _ in range(n_layer)])
        self.ln_f = nn.LayerNorm(n_embd)
        self.lm_head = nn.Linear(n_embd, vocab_size, bias=False)
        self.apply(self._init)

    @staticmethod
    def _init(m: nn.Module) -> None:
        if isinstance(m, nn.Linear):
            nn.init.normal_(m.weight, std=0.02)
            if m.bias is not None:
                nn.init.zeros_(m.bias)
        elif isinstance(m, nn.Embedding):
            nn.init.normal_(m.weight, std=0.02)

    def forward(self, idx: torch.Tensor) -> torch.Tensor:
        b, t = idx.shape
        if t > self.cfg["block_size"]:
            raise ValueError(f"Sequenzlänge {t} > block_size {self.cfg['block_size']}")
        x = self.wte(idx) + self.wpe(torch.arange(t, device=idx.device))[None]
        for blk in self.blocks:
            x = blk(x)
        return self.lm_head(self.ln_f(x))


class BaseAdapter:
    kind = "base"

    def __init__(self) -> None:
        self.spec = ""
        self.name = ""
        self.n_blocks = 0
        self.stages = 0
        self.d_model = 0
        self.vocab_size = 0
        self.kind = "base"
        self.task = ""
        self.task_params: dict[str, Any] = {}
        self.tokenizer_kind = ""
        self.runs_path: Path | None = None
        self.base_model_id: str | None = None

    def tokenize_text(self, text: str, max_tokens: int | None = None) -> list[int]:
        raise NotImplementedError

    def tokenize_item(self, text: str, words: list[str]) -> tuple[list[int], list[int], list[str]]:
        raise NotImplementedError

    def decode_ids(self, ids: Iterable[int]) -> list[str]:
        raise NotImplementedError

    def display_tokens(self, ids: Iterable[int]) -> list[str]:
        return self.decode_ids(ids)

    def summary(self) -> dict[str, Any]:
        raise NotImplementedError


class TinyAdapter(BaseAdapter):
    def __init__(self, model: TinyGPT, tokenizer: TinyTokenizer, cfg: dict[str, Any], spec: str = "", name: str = "", task: str = "", task_params: dict[str, Any] | None = None, runs_path: Path | None = None):
        super().__init__()
        self.kind = "tiny"
        self.model = model
        self.tokenizer = tokenizer
        self.cfg = cfg
        self.spec = spec
        self.name = name or spec
        self.task = task
        self.task_params = dict(task_params or {})
        self.tokenizer_kind = "tiny"
        self.n_blocks = len(model.blocks)
        self.stages = self.n_blocks + 1
        self.d_model = int(cfg["n_embd"])
        self.vocab_size = int(cfg["vocab_size"])
        self.runs_path = runs_path
        self.blocks = list(model.blocks)
        self.final_norm = model.ln_f
        self.lm_head = model.lm_head

    def tokenize_text(self, text: str, max_tokens: int | None = None) -> list[int]:
        ids = self.tokenizer.encode_text(text)
        if max_tokens is not None:
            ids = ids[:max_tokens]
        return ids

    def tokenize_item(self, text: str, words: list[str]) -> tuple[list[int], list[int], list[str]]:
        ws = text.split()
        if ws != words:
            words = ws
        ids = self.tokenizer.encode_tokens(words)
        return ids, list(range(len(words))), words

    def decode_ids(self, ids: Iterable[int]) -> list[str]:
        return self.tokenizer.decode(ids)

    def summary(self) -> dict[str, Any]:
        params = sum(p.numel() for p in self.model.parameters())
        return dict(spec=self.spec, kind="tiny", model=self.name, task=self.task, task_params=self.task_params, params=params, stages=self.stages, blocks=self.n_blocks, d_model=self.d_model, vocab=self.vocab_size, tokenizer="tiny/word", device=device_name(), runs_path=str(self.runs_path) if self.runs_path else None)


class HFAdapter(BaseAdapter):
    def __init__(self, model: Any, tokenizer: Any, spec: str, name: str = "", base_model_id: str | None = None, runs_path: Path | None = None, adapter_path: Path | None = None):
        super().__init__()
        self.kind = "hf"
        self.model = model
        self.tokenizer = tokenizer
        self.spec = spec
        self.name = name or spec
        self.base_model_id = base_model_id
        self.runs_path = runs_path
        self.adapter_path = adapter_path
        self.tokenizer_kind = "hf" if tokenizer is not None else "none"
        if self.tokenizer is not None:
            try:
                self.tokenizer.pad_token = self.tokenizer.pad_token or self.tokenizer.eos_token
            except Exception:
                pass
        base = model
        if hasattr(model, "get_base_model"):
            try:
                base = model.get_base_model()
            except Exception:
                base = model
        self.base = base
        self.blocks, self.final_norm, self.lm_head = arch_parts(base)
        self.n_blocks = len(self.blocks)
        self.stages = self.n_blocks + 1
        cfg = base.config
        self.d_model = int(getattr(cfg, "hidden_size", getattr(cfg, "n_embd", getattr(cfg, "d_model", 0))))
        self.vocab_size = int(getattr(cfg, "vocab_size", len(tokenizer) if tokenizer is not None else 0))
        self.task = ""
        self.task_params = {}
        try:
            self.model.eval()
        except Exception:
            pass

    def _prepare(self, text: str) -> tuple[list[int], list[tuple[int, int]], list[str]]:
        tok = self.tokenizer
        if tok is None:
            raise ValueError("Dieser HFAdapter hat keinen Tokenizer")
        try:
            enc = tok(text, return_offsets_mapping=True, add_special_tokens=True)
            ids = list(enc["input_ids"])
            offs = list(enc["offset_mapping"])
        except Exception:
            enc = tok(text, add_special_tokens=True)
            ids = list(enc["input_ids"])
            offs = None
        return ids, offs or [], self._words_from_text(text)

    @staticmethod
    def _words_from_text(text: str) -> list[str]:
        return [m.group(0) for m in re.finditer(r"\S+", text)]

    def tokenize_text(self, text: str, max_tokens: int | None = None) -> list[int]:
        ids, _, _ = self._prepare(text)
        if max_tokens is not None:
            ids = ids[:max_tokens]
        return ids

    def tokenize_item(self, text: str, words: list[str]) -> tuple[list[int], list[int], list[str]]:
        tok = self.tokenizer
        if tok is None:
            raise ValueError("Dieser HFAdapter hat keinen Tokenizer")
        spans = [(m.start(), m.end()) for m in re.finditer(r"\S+", text)]
        ws = [text[a:b] for a, b in spans]
        try:
            enc = tok(text, return_offsets_mapping=True, add_special_tokens=True)
            ids = list(enc["input_ids"])
            offs = list(enc["offset_mapping"])
            pos = []
            for a, b in spans:
                cand = [i for i, (oa, ob) in enumerate(offs) if ob > a and oa < b and not (oa == 0 and ob == 0)]
                pos.append(cand[-1] if cand else max(0, len(ids) - 1))
            return ids, pos, ws
        except Exception:
            ids = list(tok(text, add_special_tokens=True)["input_ids"])
            pos = []
            for a, b in spans:
                pref = list(tok(text[:b], add_special_tokens=True)["input_ids"])
                pos.append(min(len(pref) - 1, len(ids) - 1))
            return ids, pos, ws

    def decode_ids(self, ids: Iterable[int]) -> list[str]:
        out = []
        for i in ids:
            i = int(i)
            if i < 0 or i >= self.vocab_size:
                out.append("?")
            else:
                try:
                    out.append(self.tokenizer.decode([i], skip_special_tokens=False))
                except Exception:
                    out.append("?")
        return out

    def summary(self) -> dict[str, Any]:
        params = sum(p.numel() for p in self.model.parameters())
        return dict(spec=self.spec, kind="hf", model=self.name, base_model=self.base_model_id, params=params, stages=self.stages, blocks=self.n_blocks, d_model=self.d_model, vocab=self.vocab_size, tokenizer=(type(self.tokenizer).__name__ if self.tokenizer is not None else "none"), device=device_name(), runs_path=str(self.runs_path) if self.runs_path else None)


def find_module_by_names(model: nn.Module, candidates: list[str]) -> nn.Module | None:
    for name, mod in model.named_modules():
        if name in candidates:
            return mod
    for name, mod in model.named_modules():
        if any(name.endswith("." + c) or name == c for c in candidates):
            return mod
    return None


def arch_parts(model: nn.Module) -> tuple[list[nn.Module], nn.Module, nn.Module]:
    mt = str(getattr(getattr(model, "config", None), "model_type", ""))
    blocks: list[nn.Module] | None = None
    norm: nn.Module | None = None
    if mt == "gpt2":
        blocks = list(model.transformer.h)
        norm = model.transformer.ln_f
    elif mt == "gpt_neox":
        blocks = list(model.gpt_neox.layers)
        norm = model.gpt_neox.final_layer_norm
    elif mt in ("llama", "qwen2", "mistral", "smollm"):
        blocks = list(model.model.layers)
        norm = model.model.norm
    else:
        if hasattr(model, "transformer") and hasattr(model.transformer, "h"):
            blocks = list(model.transformer.h)
            norm = getattr(model.transformer, "ln_f", None)
        elif hasattr(model, "model") and hasattr(model.model, "layers"):
            blocks = list(model.model.layers)
            norm = getattr(model.model, "norm", None)
        elif hasattr(model, "gpt_neox"):
            blocks = list(model.gpt_neox.layers)
            norm = getattr(model.gpt_neox, "final_layer_norm", None)
        elif hasattr(model, "blocks"):
            blocks = list(model.blocks)
    if not blocks:
        raise ValueError(f"Block-Struktur für {type(model).__name__} (model_type={mt}) nicht erkannt")
    if norm is None:
        norm = find_module_by_names(model, ["ln_f", "final_layer_norm", "norm", "ln_final"]) or nn.Identity()
    head = None
    try:
        head = model.get_output_embeddings()
    except Exception:
        head = None
    if head is None:
        head = find_module_by_names(model, ["lm_head", "embed_out", "output"])
    if head is None:
        raise ValueError("Output-Head (lm_head) nicht gefunden")
    return blocks, norm, head


def _unwrap_output(out: Any) -> tuple[torch.Tensor, str]:
    if isinstance(out, torch.Tensor):
        return out, "tensor"
    if isinstance(out, tuple):
        return out[0], "tuple"
    if isinstance(out, list):
        return out[0], "list"
    if hasattr(out, "last_hidden_state"):
        return out.last_hidden_state, "modeloutput"
    if isinstance(out, dict):
        for v in out.values():
            if isinstance(v, torch.Tensor):
                return v, "dict"
    raise TypeError(f"Unbekannter Block-Output: {type(out)}")


def _rewrap_output(orig: Any, kind: str, new: torch.Tensor) -> Any:
    if kind == "tensor":
        return new
    if kind == "tuple":
        return (new,) + tuple(orig[1:])
    if kind == "list":
        return [new] + list(orig[1:])
    if kind == "modeloutput":
        orig.last_hidden_state = new
        return orig
    if kind == "dict":
        for k, v in orig.items():
            if isinstance(v, torch.Tensor):
                orig[k] = new
                break
        return orig
    return new


def capture_forward(adapter: BaseAdapter, input_ids: list[int], patch: dict[int, tuple[int, np.ndarray]] | None = None, need_logits: bool = True) -> tuple[list[np.ndarray], np.ndarray | None, list[np.ndarray]]:
    model = adapter.model
    blocks = adapter.blocks
    stages = adapter.stages
    device = next(model.parameters()).device
    x = torch.tensor([input_ids], dtype=torch.long, device=device)
    if isinstance(adapter, TinyAdapter) and x.shape[1] > adapter.cfg["block_size"]:
        raise ValueError(f"Sequenzlänge {x.shape[1]} > block_size {adapter.cfg['block_size']}")
    captures: list[torch.Tensor | None] = [None] * stages
    handles = []
    patches = patch or {}

    def pre_hook(module, args, kwargs):
        if args:
            h = args[0]
            if 0 in patches:
                pos, vec = patches[0]
                h = h.clone()
                h[:, pos, :] = torch.as_tensor(vec, dtype=h.dtype, device=h.device)
                args = (h,) + tuple(args[1:])
            captures[0] = h.detach()
            return args, kwargs
        if "hidden_states" in kwargs:
            h = kwargs["hidden_states"]
            if 0 in patches:
                pos, vec = patches[0]
                h = h.clone()
                h[:, pos, :] = torch.as_tensor(vec, dtype=h.dtype, device=h.device)
                kwargs = dict(kwargs)
                kwargs["hidden_states"] = h
            captures[0] = h.detach()
        return args, kwargs

    handles.append(blocks[0].register_forward_pre_hook(pre_hook, with_kwargs=True))

    def make_hook(stage: int):
        def hook(module, inp, out):
            h, kind = _unwrap_output(out)
            if stage in patches:
                pos, vec = patches[stage]
                h = h.clone()
                h[:, pos, :] = torch.as_tensor(vec, dtype=h.dtype, device=h.device)
                out = _rewrap_output(out, kind, h)
            captures[stage] = h.detach()
            return out
        return hook

    for i, blk in enumerate(blocks):
        handles.append(blk.register_forward_hook(make_hook(i + 1)))
    try:
        with torch.no_grad():
            if isinstance(adapter, TinyAdapter):
                out = model(x)
            else:
                try:
                    out = model(input_ids=x, use_cache=False)
                except TypeError:
                    out = model(input_ids=x)
            logits = None
            if need_logits:
                if isinstance(out, torch.Tensor):
                    logits = out
                elif hasattr(out, "logits"):
                    logits = out.logits
                elif isinstance(out, (tuple, list)):
                    logits = out[0]
                elif hasattr(out, "last_hidden_state"):
                    logits = out.last_hidden_state
                if logits is not None:
                    logits = logits[0].detach().float().cpu().numpy()
    finally:
        for h in handles:
            h.remove()
    resid = [c.detach().float().cpu().numpy()[0] for c in captures if c is not None]
    if len(resid) != stages:
        raise RuntimeError(f"Residual-Capture unvollständig: {len(resid)}/{stages}")
    return resid, logits, [x.detach().cpu().numpy()[0]]


def logit_lens_apply(adapter: BaseAdapter, h: np.ndarray) -> np.ndarray:
    dev = next(adapter.model.parameters()).device
    dtype = next(adapter.model.parameters()).dtype
    t = torch.tensor(h, dtype=dtype, device=dev).unsqueeze(0)
    with torch.no_grad():
        y = adapter.final_norm(t)
        out = adapter.lm_head(y)
    return out[0].float().cpu().numpy()


def logit_lens_stats(adapter: BaseAdapter, residuals: list[np.ndarray], ids: list[int]) -> dict[str, np.ndarray]:
    stages = len(residuals)
    t_len = len(ids)
    probs = np.zeros((stages, max(0, t_len - 1)), dtype=float)
    ent = np.zeros((stages, t_len), dtype=float)
    top1 = np.zeros((stages, t_len), dtype=int)
    top1_prob = np.zeros((stages, t_len), dtype=float)
    for li, h in enumerate(residuals):
        logits = logit_lens_apply(adapter, h)
        logits = logits[:, : adapter.vocab_size]
        mx = logits.max(axis=1, keepdims=True)
        ex = np.exp(logits - mx)
        sm = ex / (ex.sum(axis=1, keepdims=True) + 1e-12)
        top1[li] = sm.argmax(axis=1)
        top1_prob[li] = sm[np.arange(t_len), top1[li]]
        ent[li] = -(sm * np.log(sm + 1e-12)).sum(axis=1)
        for t in range(t_len):
            if t + 1 < t_len and ids[t + 1] < sm.shape[1]:
                probs[li, t] = sm[t, ids[t + 1]]
    return dict(probs=probs, entropy=ent, top1=top1, top1_prob=top1_prob)


def _meta_path(d: Path) -> Path:
    return d / "meta.json"


def _read_meta(d: Path) -> dict[str, Any] | None:
    p = _meta_path(d)
    if not p.exists():
        return None
    try:
        return json.loads(p.read_text())
    except Exception:
        return None


def list_local_runs() -> list[str]:
    rd = runs_dir()
    out = []
    for d in sorted(rd.iterdir()):
        if d.is_dir() and _meta_path(d).exists():
            out.append(d.name)
    return out


def list_model_specs() -> list[str]:
    specs = [f"local:{n}" for n in list_local_runs()]
    specs += [f"hf:{m}" for m in BUILTIN_HF]
    return specs


def _default_spec() -> str:
    specs = list_model_specs()
    return specs[0] if specs else "hf:distilbert/distilgpt2"


_MODEL_CACHE: OrderedDict[str, BaseAdapter] = OrderedDict()
MODEL_CACHE_LIMIT = 2


def cache_key(spec: str) -> str:
    return f"{spec}|{runs_dir().resolve()}"


def _normalize_spec(spec: str | None) -> str:
    if not spec:
        return _default_spec()
    spec = spec.strip()
    if spec.startswith("local:") or spec.startswith("hf:"):
        return spec
    d = runs_dir() / spec
    if d.is_dir() and _meta_path(d).exists():
        return f"local:{spec}"
    return f"hf:{spec}"


def load_adapter(spec: str | None = None, use_cache: bool = True) -> BaseAdapter:
    from transformers import AutoTokenizer
    spec = _normalize_spec(spec)
    key = cache_key(spec)
    if use_cache and key in _MODEL_CACHE:
        _MODEL_CACHE.move_to_end(key)
        return _MODEL_CACHE[key]
    if spec.startswith("local:"):
        name = spec.split(":", 1)[1]
        d = runs_dir() / name
        meta = _read_meta(d)
        if not meta:
            raise FileNotFoundError(f"Lokaler Run {name} nicht gefunden in {d}")
        kind = meta.get("kind")
        if kind == "tiny":
            arch = meta["arch"]
            task = meta.get("task", "")
            task_params = meta.get("task_params", {})
            vocab_saved = list(meta["vocab"])
            if vocab_saved and vocab_saved[0] == "<pad>":
                vocab_saved = vocab_saved[1:]
            tok = TinyTokenizer(vocab_saved)
            model = TinyGPT(arch["vocab_size"], arch["n_layer"], arch["n_head"], arch["n_embd"], arch["block_size"])
            state = torch.load(d / "model.pt", map_location="cpu", weights_only=True)
            model.load_state_dict(state)
            model.eval()
            try:
                model.to(device_name())
            except Exception:
                pass
            adapter = TinyAdapter(model, tok, arch, spec=spec, name=name, task=task, task_params=task_params, runs_path=d)
        elif kind == "hf_lora":
            base_id = meta["base_model"]
            tokenizer = AutoTokenizer.from_pretrained(base_id, use_fast=True)
            base = _load_hf_model(base_id)
            from peft import PeftModel
            model = PeftModel.from_pretrained(base, str(d))
            model.eval()
            adapter = HFAdapter(model, tokenizer, spec=spec, name=name, base_model_id=base_id, runs_path=d, adapter_path=d)
        else:
            raise ValueError(f"Unbekannter Run-Typ: {kind}")
    else:
        model_id = spec.split(":", 1)[1]
        tokenizer = AutoTokenizer.from_pretrained(model_id, use_fast=True)
        model = _load_hf_model(model_id)
        adapter = HFAdapter(model, tokenizer, spec=spec, name=model_id, base_model_id=model_id)
    if use_cache:
        _MODEL_CACHE[key] = adapter
        _MODEL_CACHE.move_to_end(key)
        while len(_MODEL_CACHE) > MODEL_CACHE_LIMIT:
            old_k, old = _MODEL_CACHE.popitem(last=False)
            del old
            gc.collect()
            clear_cuda()
    return adapter


def _load_hf_model(model_id: str) -> Any:
    from transformers import AutoModelForCausalLM
    kwargs = dict()
    try:
        model = AutoModelForCausalLM.from_pretrained(model_id, dtype=torch.float32, **kwargs)
    except TypeError:
        model = AutoModelForCausalLM.from_pretrained(model_id, torch_dtype=torch.float32, **kwargs)
    model.eval()
    if torch.cuda.is_available():
        try:
            model.to("cuda")
        except Exception:
            pass
    return model


def save_tiny_run(adapter: TinyAdapter, run_name: str, extra: dict[str, Any] | None = None) -> str:
    rd = runs_dir() / run_name
    rd.mkdir(parents=True, exist_ok=True)
    arch = dict(adapter.cfg)
    meta = dict(kind="tiny", task=adapter.task, task_params=adapter.task_params, arch=arch, vocab=adapter.tokenizer.tokens, created=now_iso(), app_version=APP_VERSION)
    if extra:
        meta.update(extra)
    torch.save(adapter.model.state_dict(), rd / "model.pt")
    _meta_path(rd).write_text(json.dumps(safe_json(meta), indent=2, ensure_ascii=False))
    return f"local:{run_name}"


def save_history_meta(history: dict[str, Any]) -> dict[str, Any]:
    return dict(train_losses=[float(x) for x in history.get("train_losses", [])], eval_steps=[int(x) for x in history.get("eval_steps", [])], val_losses=[float(x) for x in history.get("val_losses", [])])


def encode_items_for_tiny(tok: TinyTokenizer, items: list[Item], block_size: int) -> list[list[int]]:
    seqs = []
    for it in items:
        ids = tok.encode_tokens(it.text.split())
        seqs.append(ids[:block_size])
    return seqs


def _batch_from_seqs(seqs: list[list[int]], idxs: list[int], pad_id: int = 0) -> tuple[torch.Tensor, torch.Tensor]:
    mx = max(2, max(len(seqs[i]) for i in idxs))
    x = torch.full((len(idxs), mx), pad_id, dtype=torch.long)
    for r, i in enumerate(idxs):
        s = seqs[i][: mx]
        if s:
            x[r, : len(s)] = torch.tensor(s, dtype=torch.long)
    inp = x[:, :-1]
    tgt = x[:, 1:].clone()
    tgt[tgt == pad_id] = -100
    return inp, tgt


def eval_loss_tiny(model: TinyGPT, seqs: list[list[int]], batch: int, device: str) -> float:
    if not seqs:
        return float("nan")
    model.eval()
    losses = []
    with torch.no_grad():
        for st in range(0, min(len(seqs), 128), batch):
            idxs = list(range(st, min(st + batch, len(seqs))))
            inp, tgt = _batch_from_seqs(seqs, idxs, 0)
            inp, tgt = inp.to(device), tgt.to(device)
            logits = model(inp)
            losses.append(float(F.cross_entropy(logits.reshape(-1, logits.shape[-1]), tgt.reshape(-1), ignore_index=-100).item()))
    return float(np.mean(losses)) if losses else float("nan")


def train_tiny_model(task: str, steps: int | None = None, seed: int = 42, arch: dict[str, Any] | None = None, task_params: dict[str, Any] | None = None, model: TinyGPT | None = None, tokenizer: TinyTokenizer | None = None, progress_cb: Callable[[int, float], None] | None = None) -> tuple[TinyAdapter, dict[str, Any]]:
    preset = dict(TINY_PRESETS[task])
    if task_params:
        preset.update(task_params)
    n_steps = int(steps if steps is not None else preset["steps"])
    data_seed = int(preset.get("seed_data", 1234)) + int(seed)
    set_seed(seed)
    meta = dataset_spec(task, preset)
    if tokenizer is None:
        tokenizer = TinyTokenizer(meta["alphabet"])
    V = len(tokenizer)
    if arch is None:
        arch = dict(n_layer=int(preset["n_layer"]), n_head=int(preset["n_head"]), n_embd=int(preset["n_embd"]), block_size=int(preset["block_size"]))
    arch = dict(arch)
    arch["vocab_size"] = V
    arch.setdefault("block_size", int(preset["block_size"]))
    if model is None:
        model = TinyGPT(V, arch["n_layer"], arch["n_head"], arch["n_embd"], arch["block_size"])
    device = device_name()
    model.to(device)
    n_train = int(preset.get("n_train", 600))
    items_train, _ = build_world_items(task, preset, n_train, data_seed)
    items_val, _ = build_world_items(task, preset, max(32, min(200, n_train // 4)), data_seed + 777)
    seqs = encode_items_for_tiny(tokenizer, items_train, arch["block_size"])
    val_seqs = encode_items_for_tiny(tokenizer, items_val, arch["block_size"])
    lr = float(preset.get("lr", 2e-3))
    batch = int(preset.get("batch", 32))
    opt = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=0.01)
    model.train()
    losses: list[float] = []
    eval_steps: list[int] = []
    val_losses: list[float] = []
    eval_every = max(1, n_steps // 12)
    rng = random.Random(seed + 99)
    t0 = time.time()
    for step in range(1, n_steps + 1):
        idxs = [rng.randrange(len(seqs)) for _ in range(min(batch, len(seqs)))]
        inp, tgt = _batch_from_seqs(seqs, idxs, 0)
        inp, tgt = inp.to(device), tgt.to(device)
        logits = model(inp)
        loss = F.cross_entropy(logits.reshape(-1, logits.shape[-1]), tgt.reshape(-1), ignore_index=-100)
        opt.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
        losses.append(float(loss.item()))
        if progress_cb is not None and (step == 1 or step % max(1, n_steps // 20) == 0 or step == n_steps):
            progress_cb(step, float(np.mean(losses[-50:])))
        if step % eval_every == 0 or step == n_steps:
            eval_steps.append(step)
            val_losses.append(eval_loss_tiny(model, val_seqs, batch, device))
    model.eval()
    history = dict(task=task, steps=n_steps, seed=seed, lr=lr, batch=batch, elapsed=time.time() - t0, train_losses=losses, eval_steps=eval_steps, val_losses=val_losses)
    adapter = TinyAdapter(model, tokenizer, arch, task=task, task_params=preset)
    return adapter, history


def plot_loss_history(history: dict[str, Any]):
    import plotly.graph_objects as go
    fig = go.Figure()
    tr = history.get("train_losses", [])
    if tr:
        fig.add_trace(go.Scatter(y=tr, mode="lines", name="Train loss", line=dict(color="#38bdf8", width=1.5)))
    ev = history.get("eval_steps", [])
    vl = history.get("val_losses", [])
    if ev and vl:
        fig.add_trace(go.Scatter(x=ev, y=vl, mode="lines+markers", name="Val loss", line=dict(color="#f97316", width=2)))
    fig.update_layout(template="plotly_white", height=320, margin=dict(l=40, r=20, t=40, b=35), title="Trainingsverlust", xaxis_title="Step", yaxis_title="Cross-Entropy")
    return fig


def create_tiny_run(task: str, steps: int | None = None, seed: int = 42, run_name: str | None = None, arch: dict[str, Any] | None = None, task_params: dict[str, Any] | None = None) -> tuple[str, dict[str, Any], TinyAdapter]:
    adapter, history = train_tiny_model(task, steps=steps, seed=seed, arch=arch, task_params=task_params)
    name = run_name or f"{task}_{time.strftime('%H%M%S')}_{seed}"
    rd = runs_dir() / name
    k = 2
    while rd.exists():
        name = f"{run_name or task}_{time.strftime('%H%M%S')}_{seed}_{k}"
        rd = runs_dir() / name
        k += 1
    extra = dict(steps=history["steps"], seed=seed, lr=history["lr"], batch=history["batch"], elapsed=history["elapsed"], history=save_history_meta(history), preset=TINY_PRESETS[task])
    spec = save_tiny_run(adapter, name, extra)
    adapter.spec = spec
    adapter.name = name
    adapter.runs_path = rd
    _MODEL_CACHE[cache_key(spec)] = adapter
    _MODEL_CACHE.move_to_end(cache_key(spec))
    while len(_MODEL_CACHE) > MODEL_CACHE_LIMIT:
        old_k, old = _MODEL_CACHE.popitem(last=False)
        del old
        gc.collect()
    return spec, history, adapter


def finetune_tiny_run(spec: str, steps: int, lr: float | None = None, seed: int = 43) -> tuple[str, dict[str, Any], str]:
    base = load_adapter(spec, use_cache=False)
    if not isinstance(base, TinyAdapter):
        raise ValueError("Weitertrainieren ist nur für lokale Tiny-Runs implementiert; HF-Modelle bitte über LoRA finetunen.")
    set_seed(seed)
    data_seed = int(base.task_params.get("seed_data", 1234)) + int(seed) + 500
    task_params = dict(base.task_params)
    preset = dict(TINY_PRESETS[base.task])
    preset.update(task_params)
    if lr is not None:
        preset["lr"] = float(lr)
    n_steps = int(steps)
    block_size = int(base.cfg["block_size"])
    items_tr, _ = build_world_items(base.task, preset, int(preset.get("n_train", 600)), data_seed)
    items_val, _ = build_world_items(base.task, preset, 64, data_seed + 9)
    seqs = encode_items_for_tiny(base.tokenizer, items_tr, block_size)
    val_seqs = encode_items_for_tiny(base.tokenizer, items_val, block_size)
    model = base.model
    device = device_name()
    model.to(device)
    model.train()
    opt = torch.optim.AdamW(model.parameters(), lr=float(preset["lr"]), weight_decay=0.01)
    batch = int(preset.get("batch", 32))
    rng = random.Random(seed + 5)
    losses = []
    eval_steps = []
    val_losses = []
    eval_every = max(1, n_steps // 6)
    t0 = time.time()
    for step in range(1, n_steps + 1):
        idxs = [rng.randrange(len(seqs)) for _ in range(min(batch, len(seqs)))]
        inp, tgt = _batch_from_seqs(seqs, idxs, 0)
        inp, tgt = inp.to(device), tgt.to(device)
        logits = model(inp)
        loss = F.cross_entropy(logits.reshape(-1, logits.shape[-1]), tgt.reshape(-1), ignore_index=-100)
        opt.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
        losses.append(float(loss.item()))
        if step % eval_every == 0 or step == n_steps:
            eval_steps.append(step)
            val_losses.append(eval_loss_tiny(model, val_seqs, batch, device))
    model.eval()
    history = dict(task=base.task, steps=n_steps, seed=seed, lr=float(preset["lr"]), batch=batch, elapsed=time.time() - t0, train_losses=losses, eval_steps=eval_steps, val_losses=val_losses, finetuned_from=spec)
    base_name = spec.split(":", 1)[1]
    new_name = f"{base_name}_ft_{time.strftime('%H%M%S')}"
    rd = runs_dir() / new_name
    k = 2
    while rd.exists():
        new_name = f"{base_name}_ft_{time.strftime('%H%M%S')}_{k}"
        rd = runs_dir() / new_name
        k += 1
    old_meta = _read_meta(runs_dir() / base_name) or {}
    extra = dict(steps=int(old_meta.get("steps", 0)) + n_steps, seed=seed, lr=float(preset["lr"]), batch=batch, elapsed=history["elapsed"], history=save_history_meta(history), preset=preset, finetuned_from=spec)
    new_spec = save_tiny_run(base, new_name, extra)
    base.spec = new_spec
    base.name = new_name
    base.runs_path = rd
    _MODEL_CACHE[cache_key(new_spec)] = base
    _MODEL_CACHE.move_to_end(cache_key(new_spec))
    while len(_MODEL_CACHE) > MODEL_CACHE_LIMIT:
        old_k, old = _MODEL_CACHE.popitem(last=False)
        del old
        gc.collect()
    return new_spec, history, spec


LORA_TEXT = (
    "Structural realism holds that what persists across scientific theories is not the intrinsic nature of objects but the structure of relations among them. "
    "A representation is useful when it preserves the right relations: states, transitions, compositions, and interventions. "
    "Language models learn internal geometries that can be probed, patched, aligned, and compared across architectures. "
    "When a small model is trained on a synthetic world with known states and transitions, we can ask whether its hidden states form an approximate homomorphism of that world. "
    "We can decode state variables, fit linear action operators, test commutators and group laws, and intervene on residual streams. "
    "A decode map that predicts a board is only evidence of decodability; causal abstraction requires that intervening on the representation changes behavior as the world model predicts. "
    "Persistent homology and discrete Morse summaries describe the shape of activation clouds, but finite samples and metric choices can create artifacts, so null controls are essential. "
    "Cross-model alignment measures convergence but does not by itself prove that a representation is closer to mind-independent reality. "
    "The strongest claims combine decodability, structure preservation, causal use, out-of-distribution generalization, and invariance across independent models. "
)


def lora_targets_for(model: Any) -> tuple[list[str], bool]:
    mt = str(getattr(model.config, "model_type", ""))
    if mt == "gpt2":
        return ["c_attn", "c_proj", "c_fc"], True
    if mt == "gpt_neox":
        return ["query_key_value", "dense", "dense_h_to_4h", "dense_4h_to_h"], False
    if mt in ("llama", "qwen2", "mistral", "smollm"):
        return ["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"], False
    present = {n.split(".")[-1] for n, _ in model.named_modules()}
    cand = ["q_proj", "k_proj", "v_proj", "o_proj", "c_attn", "c_proj", "query_key_value", "dense"]
    tgt = [t for t in cand if t in present]
    return (tgt if tgt else ["all-linear"]), False


def finetune_hf(model_id: str, text: str, steps: int = 12, lr: float = 1e-4, r: int = 4, max_len: int = 64, seed: int = 42, run_name: str | None = None) -> tuple[str, dict[str, Any]]:
    from transformers import AutoTokenizer, AutoModelForCausalLM
    from peft import LoraConfig, TaskType, get_peft_model
    set_seed(seed)
    text = (text or LORA_TEXT).strip()
    if not text:
        raise ValueError("Leerer Finetune-Text")
    tokenizer = AutoTokenizer.from_pretrained(model_id, use_fast=True)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token
    ids = tokenizer(text, add_special_tokens=False)["input_ids"]
    if len(ids) < 4:
        raise ValueError("Text zu kurz für LoRA-Finetuning")
    chunks = []
    if len(ids) <= max_len:
        chunks.append(ids)
    else:
        for st in range(0, len(ids), max_len):
            ch = ids[st: st + max_len]
            if len(ch) >= 4:
                chunks.append(ch)
    model = _load_hf_model(model_id)
    targets, fan = lora_targets_for(model)
    cfg = LoraConfig(task_type=TaskType.CAUSAL_LM, r=int(r), lora_alpha=int(r) * 2, lora_dropout=0.0, target_modules=targets, fan_in_fan_out=fan, bias="none")
    model = get_peft_model(model, cfg)
    model.train()
    device = device_name()
    model.to(device)
    opt = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=float(lr), weight_decay=0.0)
    rng = random.Random(seed)
    losses = []
    t0 = time.time()
    n_steps = int(steps)
    for step in range(1, n_steps + 1):
        ch = rng.choice(chunks)
        x = torch.tensor([ch], dtype=torch.long, device=device)
        out = model(input_ids=x, labels=x, use_cache=False)
        loss = out.loss
        opt.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_([p for p in model.parameters() if p.requires_grad], 1.0)
        opt.step()
        losses.append(float(loss.item()))
    model.eval()
    name = run_name or f"lora_{model_id.split('/')[-1]}_{time.strftime('%H%M%S')}"
    rd = runs_dir() / name
    k = 2
    while rd.exists():
        name = f"{run_name or model_id.split('/')[-1]}_{time.strftime('%H%M%S')}_{k}"
        rd = runs_dir() / name
        k += 1
    rd.mkdir(parents=True, exist_ok=True)
    model.save_pretrained(str(rd))
    history = dict(model_id=model_id, steps=n_steps, lr=float(lr), r=int(r), max_len=int(max_len), seed=int(seed), train_losses=losses, elapsed=time.time() - t0)
    meta = dict(kind="hf_lora", base_model=model_id, steps=n_steps, lr=float(lr), r=int(r), target_modules=targets, fan_in_fan_out=fan, created=now_iso(), app_version=APP_VERSION, history=save_history_meta(history), text_chars=len(text))
    _meta_path(rd).write_text(json.dumps(safe_json(meta), indent=2, ensure_ascii=False))
    spec = f"local:{name}"
    adapter = HFAdapter(model, tokenizer, spec=spec, name=name, base_model_id=model_id, runs_path=rd, adapter_path=rd)
    _MODEL_CACHE[cache_key(spec)] = adapter
    _MODEL_CACHE.move_to_end(cache_key(spec))
    while len(_MODEL_CACHE) > MODEL_CACHE_LIMIT:
        old_k, old = _MODEL_CACHE.popitem(last=False)
        del old
        gc.collect()
        clear_cuda()
    return spec, history


def effective_params(adapter: BaseAdapter, dataset: str, params: dict[str, Any] | None) -> dict[str, Any]:
    p = dict(params or {})
    if isinstance(adapter, TinyAdapter) and dataset in SYNTH_TASKS:
        merged = dict(adapter.task_params)
        merged.update(p)
        return merged
    return p


def effective_n_items(dataset: str, ep: dict[str, Any], n_items: int) -> int:
    if dataset == "modadd":
        p = int(ep.get("p", dataset_spec(dataset, ep)["p"]))
        return max(1, int(round(max(1, int(n_items)) / (p * p)))) * (p * p)
    if dataset in HF_ONLY_DATASETS:
        return int(dataset_spec(dataset, ep)["n_items"])
    return int(n_items)


def check_compatible(adapter: BaseAdapter, dataset: str, params: dict[str, Any]) -> None:
    if dataset in HF_ONLY_DATASETS and adapter.kind == "tiny":
        raise ValueError(f"Datensatz {dataset!r} benötigt ein HF-Modell (Tiny-Modelle haben nur ein synthetisches Vokabular).")
    if dataset in SYNTH_TASKS and isinstance(adapter, TinyAdapter) and adapter.task != dataset:
        raise ValueError(f"Tiny-Modell wurde für Task {adapter.task!r} trainiert, benötigt wird {dataset!r}. Bitte passendes Modell wählen oder neu trainieren.")
    if dataset in SYNTH_TASKS:
        meta = dataset_spec(dataset, params)
        if isinstance(adapter, TinyAdapter):
            missing = [t for t in meta["alphabet"] if t not in adapter.tokenizer.stoi]
            if missing:
                raise ValueError(f"Vokabular passt nicht: fehlende Tokens {missing[:8]}")
        if dataset == "othello4":
            size = int(params.get("size", meta.get("size", 4)))
            if size not in (4, 8):
                raise ValueError("othello4 unterstützt Größe 4 oder 8")


PREPARED_CACHE: OrderedDict[tuple[Any, ...], Prepared] = OrderedDict()
ANALYSIS_CACHE: OrderedDict[tuple[Any, ...], tuple[Prepared, list[dict[str, Any]]]] = OrderedDict()


def _dataset_cache_key(adapter: BaseAdapter, dataset: str, params: dict[str, Any], n_items: int, seed: int) -> tuple[Any, ...]:
    return (cache_key(adapter.spec), dataset, json.dumps(params, sort_keys=True, default=str), int(n_items), int(seed))


def prepare_dataset(adapter: BaseAdapter, dataset: str, params: dict[str, Any] | None = None, n_items: int = 48, seed: int = 7) -> Prepared:
    if dataset not in WORLD_DATASETS:
        raise ValueError(f"Unbekannter Datensatz {dataset!r}")
    ep = effective_params(adapter, dataset, params)
    check_compatible(adapter, dataset, ep)
    meta = dataset_spec(dataset, ep)
    n_items_eff = effective_n_items(dataset, ep, n_items)
    items, meta = build_world_items(dataset, ep, n_items_eff, seed)
    samples: list[Sample] = []
    X_lists: list[list[np.ndarray]] = []
    entropies: list[float] = []
    tokens_meta: list[dict[str, Any]] = []
    sample_map: dict[tuple[int, int], int] = {}
    stages = None
    d_model = None
    valid_limit = adapter.vocab_size
    for ii, item in enumerate(items):
        ids, wpos, ws = adapter.tokenize_item(item.text, item.words)
        if isinstance(adapter, TinyAdapter) and len(ids) > int(adapter.cfg["block_size"]):
            ids = ids[: int(adapter.cfg["block_size"])]
        if not ids:
            raise ValueError(f"Item {ii} ergab keine Tokens")
        if len(ids) > 256 and adapter.kind == "hf":
            ids = ids[:256]
        resid, logits, _ = capture_forward(adapter, ids, need_logits=True)
        if stages is None:
            stages = len(resid)
            d_model = int(resid[0].shape[1])
            X_lists = [[] for _ in range(stages)]
        tokens_meta.append(dict(item_idx=ii, ids=list(ids), word_pos=list(wpos), words=list(ws)))
        for w_idx, ann in enumerate(item.anns):
            if ann is None:
                continue
            if w_idx >= len(wpos):
                continue
            pos = int(wpos[w_idx])
            if pos < 0 or pos >= len(ids):
                continue
            sample_map[(ii, w_idx)] = len(samples)
            for li in range(stages):
                X_lists[li].append(resid[li][pos].astype(np.float32))
            ent = graph_entropy(logits[pos][:valid_limit]) if logits is not None else 0.0
            entropies.append(float(ent))
            samples.append(Sample(ii, w_idx, dict(ann.get("vars", {}) or {}), np.asarray(ann["geom"], dtype=float) if ann.get("geom") is not None else None, ann.get("primary")))
    if not samples:
        raise ValueError("Datensatz ergab keine verwertbaren Samples")
    X = [np.stack(xl, axis=0).astype(np.float32) if xl else np.zeros((0, d_model or 1), dtype=np.float32) for xl in X_lists]
    geom = np.stack([s.geom if s.geom is not None else np.zeros(meta["geom_dim"], dtype=float) for s in samples], axis=0)
    primary = np.array([s.primary if s.primary is not None else 0.0 for s in samples])
    var_keys = set()
    for s in samples:
        var_keys.update(s.vars.keys())
    var_labels = {v: np.array([int(s.vars.get(v, -1)) for s in samples], dtype=int) for v in sorted(var_keys)}
    pairs = []
    for ii, item in enumerate(items):
        for w_idx in range(len(item.words) - 1):
            a = sample_map.get((ii, w_idx))
            b = sample_map.get((ii, w_idx + 1))
            if a is not None and b is not None:
                pairs.append((a, b, item.words[w_idx + 1]))
    prepared = Prepared(dataset=dataset, params=ep, meta=meta, items=items, tokens_meta=tokens_meta, samples=samples, X=X, geom=geom, primary=primary, var_labels=var_labels, pairs=pairs, entropy=np.array(entropies, dtype=float), stages=stages or 0, d_model=d_model or 0)
    key = _dataset_cache_key(adapter, dataset, ep, n_items_eff, seed)
    PREPARED_CACHE[key] = prepared
    PREPARED_CACHE.move_to_end(key)
    while len(PREPARED_CACHE) > 2:
        PREPARED_CACHE.popitem(last=False)
    return prepared


def get_prepared(adapter: BaseAdapter, dataset: str, params: dict[str, Any] | None = None, n_items: int = 48, seed: int = 7) -> Prepared:
    ep = effective_params(adapter, dataset, params)
    n_eff = effective_n_items(dataset, ep, n_items)
    key = _dataset_cache_key(adapter, dataset, ep, n_eff, int(seed))
    if key in PREPARED_CACHE:
        PREPARED_CACHE.move_to_end(key)
        return PREPARED_CACHE[key]
    return prepare_dataset(adapter, dataset, params, n_items=n_items, seed=seed)


def fit_ridge(X: np.ndarray, Y: np.ndarray, lam: float = 1.0, standardize_y: bool = True, standardize_x: bool = True) -> dict[str, Any]:
    X = np.asarray(X, dtype=np.float64)
    Y = np.asarray(Y, dtype=np.float64)
    if Y.ndim == 1:
        Y = Y[:, None]
    n, d = X.shape
    k = Y.shape[1]
    if n == 0:
        raise ValueError("Leerer Fit")
    if standardize_x:
        xm = X.mean(axis=0)
        xs = X.std(axis=0)
        xs = np.where(xs < 1e-8, 1.0, xs)
    else:
        xm = np.zeros(d)
        xs = np.ones(d)
    if standardize_y:
        ym = Y.mean(axis=0)
        ys = Y.std(axis=0)
        ys = np.where(ys < 1e-8, 1.0, ys)
    else:
        ym = np.zeros(k)
        ys = np.ones(k)
    Xs = (X - xm) / xs
    Ys = (Y - ym) / ys
    lam = float(max(1e-8, lam))
    if d <= n:
        A = Xs.T @ Xs + lam * np.eye(d)
        W = np.linalg.solve(A, Xs.T @ Ys)
    else:
        A = Xs @ Xs.T + lam * np.eye(n)
        W = Xs.T @ np.linalg.solve(A, Ys)
    return dict(W=W, xm=xm, xs=xs, ym=ym, ys=ys, lam=lam, standardized_x=standardize_x, standardized_y=standardize_y)


def ridge_predict(model: dict[str, Any], X: np.ndarray) -> np.ndarray:
    X = np.asarray(X, dtype=np.float64)
    Xs = (X - model["xm"]) / model["xs"]
    return (Xs @ model["W"]) * model["ys"] + model["ym"]


def fit_linear_operator(X: np.ndarray, Y: np.ndarray, lam: float = 1.0) -> np.ndarray:
    X = np.asarray(X, dtype=np.float64)
    Y = np.asarray(Y, dtype=np.float64)
    n, d = X.shape
    k = Y.shape[1]
    lam = float(max(1e-8, lam))
    if d <= n:
        return np.linalg.solve(X.T @ X + lam * np.eye(d), X.T @ Y)
    return X.T @ np.linalg.solve(X @ X.T + lam * np.eye(n), Y)


def normalized_residual(A: np.ndarray, B: np.ndarray) -> float:
    den = np.linalg.norm(B, "fro") + 1e-9
    return float(np.linalg.norm(A - B, "fro") / den)


def linear_cka(X: np.ndarray, Y: np.ndarray) -> float:
    X = np.asarray(X, dtype=np.float64)
    Y = np.asarray(Y, dtype=np.float64)
    Xc = X - X.mean(axis=0, keepdims=True)
    Yc = Y - Y.mean(axis=0, keepdims=True)
    if Xc.size == 0 or Yc.size == 0:
        return float("nan")
    Gx = Xc @ Xc.T
    Gy = Yc @ Yc.T
    den = np.linalg.norm(Gx, "fro") * np.linalg.norm(Gy, "fro")
    if den < 1e-12:
        return float("nan")
    return float(np.sum(Gx * Gy) / den)


def procrustes_corr(X: np.ndarray, Y: np.ndarray) -> float:
    X = np.asarray(X, dtype=np.float64)
    Y = np.asarray(Y, dtype=np.float64)
    Xc = X - X.mean(axis=0, keepdims=True)
    Yc = Y - Y.mean(axis=0, keepdims=True)
    den = np.linalg.norm(Xc, "fro") * np.linalg.norm(Yc, "fro")
    if den < 1e-12:
        return float("nan")
    return float(np.linalg.norm(Xc.T @ Yc, "nuc") / den)


def pca_embed(X: np.ndarray, n_components: int = 3) -> dict[str, Any]:
    X = np.asarray(X, dtype=np.float64)
    if X.ndim == 1:
        X = X[:, None]
    n, d = X.shape
    mu = X.mean(axis=0, keepdims=True) if n else np.zeros((1, d))
    Xc = X - mu
    if n < 2:
        return dict(scores=np.zeros((n, 1)), ratios=np.array([1.0]), mean=mu, components=np.zeros((1, d)))
    k = int(max(1, min(n_components, n, d)))
    try:
        U, S, Vt = np.linalg.svd(Xc, full_matrices=False)
    except np.linalg.LinAlgError:
        U, S, Vt = np.linalg.svd(Xc + 1e-9 * np.random.default_rng(0).standard_normal(Xc.shape), full_matrices=False)
    var = S ** 2
    tot = var.sum()
    ratios = (var / tot) if tot > 1e-12 else np.zeros_like(var)
    scores = U[:, :k] * S[:k]
    return dict(scores=scores, ratios=ratios[:k], all_ratios=ratios, mean=mu, components=Vt[:k])


def participation_ratio(X: np.ndarray) -> float:
    Xc = np.asarray(X, dtype=np.float64) - np.mean(X, axis=0, keepdims=True)
    s = np.linalg.svd(Xc, compute_uv=False)
    ev = s ** 2
    den = np.sum(ev ** 2)
    if den < 1e-12:
        return 0.0
    return float((np.sum(ev) ** 2) / den)


def effective_rank(X: np.ndarray) -> float:
    Xc = np.asarray(X, dtype=np.float64) - np.mean(X, axis=0, keepdims=True)
    s = np.linalg.svd(Xc, compute_uv=False)
    s = s[s > 1e-12]
    if s.size == 0:
        return 0.0
    p = s / s.sum()
    return float(np.exp(-(p * np.log(p + 1e-12)).sum()))


def stable_rank(X: np.ndarray) -> float:
    Xc = np.asarray(X, dtype=np.float64) - np.mean(X, axis=0, keepdims=True)
    s = np.linalg.svd(Xc, compute_uv=False)
    if s.size == 0 or s[0] < 1e-12:
        return 0.0
    return float(np.sum(s ** 2) / (s[0] ** 2))


def anisotropy(X: np.ndarray) -> float:
    Xc = np.asarray(X, dtype=np.float64) - np.mean(X, axis=0, keepdims=True)
    n = len(Xc)
    if n < 2:
        return float("nan")
    norms = np.linalg.norm(Xc, axis=1)
    norms = np.where(norms < 1e-12, 1.0, norms)
    Xn = Xc / norms[:, None]
    S = Xn @ Xn.T
    mask = ~np.eye(n, dtype=bool)
    return float(S[mask].mean())


def _pairwise_dist(X: np.ndarray, metric: str = "euclidean") -> np.ndarray:
    from scipy.spatial.distance import cdist
    X = np.asarray(X, dtype=np.float64)
    if metric == "cosine":
        Xn = X / np.maximum(np.linalg.norm(X, axis=1, keepdims=True), 1e-12)
        D = 1.0 - Xn @ Xn.T
        np.fill_diagonal(D, 0.0)
        return np.sqrt(np.maximum(D, 0.0))
    return cdist(X, X, metric="euclidean")


def two_nn_id(X: np.ndarray) -> float:
    X = np.asarray(X, dtype=np.float64)
    n = len(X)
    if n < 4:
        return float("nan")
    D = _pairwise_dist(X)
    np.fill_diagonal(D, np.inf)
    part = np.partition(D, 2, axis=1)[:, :3]
    r1 = np.sort(part, axis=1)[:, 0]
    r2 = np.sort(part, axis=1)[:, 1]
    ok = r1 > 1e-12
    if ok.sum() < 3:
        return float("nan")
    mu = r2[ok] / r1[ok]
    denom = np.mean(np.log(mu))
    if abs(denom) < 1e-12:
        return float("nan")
    return float(1.0 / denom)


def mle_id(X: np.ndarray, k: int = 10) -> float:
    X = np.asarray(X, dtype=np.float64)
    n = len(X)
    k = int(max(2, min(k, n - 1)))
    if n < k + 2:
        return float("nan")
    D = _pairwise_dist(X)
    np.fill_diagonal(D, np.inf)
    part = np.sort(np.partition(D, k, axis=1)[:, : k + 1], axis=1)[:, 1:]
    rk = part[:, -1]
    ok = rk > 1e-12
    if ok.sum() < 2:
        return float("nan")
    ratios = np.log(np.maximum(rk[ok, None], 1e-12) / np.maximum(part[ok, :-1], 1e-12))
    denom = ratios.mean()
    if abs(denom) < 1e-12:
        return float("nan")
    return float(1.0 / denom)


def class_target_matrix(prepared: Prepared, probe_vars: list[str] | None = None) -> tuple[np.ndarray | None, list[tuple[str, int, int, int]]]:
    vars_ = list(probe_vars if probe_vars is not None else prepared.meta.get("probe_vars", []))
    if not vars_:
        return None, []
    mats = []
    slices = []
    start = 0
    for v in vars_:
        K = int(prepared.meta["var_sizes"][v])
        lab = prepared.var_labels.get(v)
        if lab is None:
            raise ValueError(f"Variable {v!r} fehlt in den Samples")
        n = len(lab)
        oh = np.zeros((n, K), dtype=float)
        ok = (lab >= 0) & (lab < K)
        oh[np.arange(n)[ok], lab[ok]] = 1.0
        mats.append(oh)
        slices.append((v, start, start + K, K))
        start += K
    return np.concatenate(mats, axis=1), slices


def decode_class_predictions(pred: np.ndarray, slices: list[tuple[str, int, int, int]]) -> dict[str, np.ndarray]:
    out = {}
    for v, a, b, K in slices:
        out[v] = pred[:, a:b].argmax(axis=1).astype(int)
    return out


def _split_indices(prepared: Prepared, seed: int = 0, test_frac: float = 0.3) -> tuple[np.ndarray, np.ndarray]:
    n = len(prepared.samples)
    if n < 4:
        idx = np.arange(n)
        return idx, idx
    item_ids = np.array([s.item_idx for s in prepared.samples])
    uniq = np.array(sorted(set(item_ids.tolist())))
    rng = np.random.default_rng(seed)
    rng.shuffle(uniq)
    n_test = max(1, int(round(len(uniq) * test_frac))) if len(uniq) > 1 else 0
    test_items = set(uniq[:n_test].tolist())
    test_mask = np.array([s.item_idx in test_items for s in prepared.samples])
    if test_mask.sum() == 0 or (~test_mask).sum() == 0:
        perm = rng.permutation(n)
        n_test = max(1, int(round(n * test_frac)))
        test_mask = np.zeros(n, dtype=bool)
        test_mask[perm[:n_test]] = True
    train_idx = np.where(~test_mask)[0]
    test_idx = np.where(test_mask)[0]
    return train_idx, test_idx


def r2_score_dims(Y: np.ndarray, P: np.ndarray) -> tuple[float, np.ndarray]:
    Y = np.asarray(Y, dtype=np.float64)
    P = np.asarray(P, dtype=np.float64)
    if Y.ndim == 1:
        Y = Y[:, None]
    if P.ndim == 1:
        P = P[:, None]
    sst = np.sum((Y - Y.mean(axis=0, keepdims=True)) ** 2, axis=0)
    sse = np.sum((Y - P) ** 2, axis=0)
    r2 = np.where(sst < 1e-12, 1.0, 1.0 - sse / np.maximum(sst, 1e-12))
    return float(np.mean(r2)), r2


def fit_probe_layer(X: np.ndarray, prepared: Prepared, lam: float = 1.0, seed: int = 0, test_frac: float = 0.3) -> dict[str, Any]:
    X = np.asarray(X, dtype=np.float64)
    n = len(X)
    Ycls, slices = class_target_matrix(prepared)
    Ygeom = np.asarray(prepared.geom, dtype=np.float64)
    train_idx, test_idx = _split_indices(prepared, seed=seed, test_frac=test_frac)
    train_idx = train_idx[train_idx < n]
    test_idx = test_idx[test_idx < n]
    res: dict[str, Any] = dict(layer=-1, metrics={}, slices=slices, class_model=None, geom_model=None, full_class_model=None, full_geom_model=None, var_acc={}, var_acc_full={}, geom_r2=float("nan"), geom_r2_full=float("nan"))
    if Ycls is not None:
        cm = fit_ridge(X[train_idx], Ycls[train_idx], lam=lam, standardize_y=False)
        pm = ridge_predict(cm, X[test_idx])
        dec = decode_class_predictions(pm, slices)
        accs = {}
        for v, a, b, K in slices:
            lab = prepared.var_labels[v][test_idx]
            ok = lab >= 0
            accs[v] = float(np.mean(dec[v][ok] == lab[ok])) if ok.any() else float("nan")
        res["class_model"] = cm
        res["var_acc"] = accs
        res["metrics"]["mean_acc"] = float(np.nanmean(list(accs.values()))) if accs else float("nan")
        res["metrics"]["var_acc"] = accs
        fcm = fit_ridge(X, Ycls, lam=lam, standardize_y=False)
        res["full_class_model"] = fcm
        pfull = ridge_predict(fcm, X)
        decf = decode_class_predictions(pfull, slices)
        res["var_acc_full"] = {v: float(np.mean(decf[v] == prepared.var_labels[v])) for v, a, b, K in slices}
    if Ygeom.size and Ygeom.shape[1] > 0 and np.any(np.isfinite(Ygeom)):
        gm = fit_ridge(X[train_idx], Ygeom[train_idx], lam=lam, standardize_y=True)
        pg = ridge_predict(gm, X[test_idx])
        r2, _ = r2_score_dims(Ygeom[test_idx], pg)
        mae = float(np.mean(np.abs(Ygeom[test_idx] - pg)))
        res["geom_model"] = gm
        res["geom_r2"] = r2
        res["metrics"]["r2"] = r2
        res["metrics"]["mae"] = mae
        fgm = fit_ridge(X, Ygeom, lam=lam, standardize_y=True)
        res["full_geom_model"] = fgm
        pgf = ridge_predict(fgm, X)
        r2f, _ = r2_score_dims(Ygeom, pgf)
        res["geom_r2_full"] = r2f
        res["metrics"]["r2_full"] = r2f
    res["n_train"] = int(len(train_idx))
    res["n_test"] = int(len(test_idx))
    return res


def primary_metric(probe: dict[str, Any], continuous: bool) -> float:
    if continuous:
        v = probe.get("geom_r2", float("nan"))
    else:
        v = probe.get("metrics", {}).get("mean_acc", float("nan"))
    return float(v) if np.isfinite(v) else -1e9


def analyze_probes(prepared: Prepared, lam: float = 1.0, seed: int = 0) -> list[dict[str, Any]]:
    out = []
    for li in range(prepared.stages):
        pr = fit_probe_layer(prepared.X[li], prepared, lam=lam, seed=seed)
        pr["layer"] = li
        out.append(pr)
    return out


def get_analysis(adapter: BaseAdapter, dataset: str, params: dict[str, Any] | None = None, n_items: int = 48, seed: int = 7, lam: float = 1.0) -> tuple[Prepared, list[dict[str, Any]]]:
    ep = effective_params(adapter, dataset, params)
    n_eff = effective_n_items(dataset, ep, n_items)
    key = _dataset_cache_key(adapter, dataset, ep, n_eff, seed)
    if key in ANALYSIS_CACHE:
        ANALYSIS_CACHE.move_to_end(key)
        return ANALYSIS_CACHE[key]
    prepared = get_prepared(adapter, dataset, params, n_items=n_items, seed=seed)
    probes = analyze_probes(prepared, lam=lam, seed=seed)
    ANALYSIS_CACHE[key] = (prepared, probes)
    ANALYSIS_CACHE.move_to_end(key)
    while len(ANALYSIS_CACHE) > 2:
        ANALYSIS_CACHE.popitem(last=False)
    return prepared, probes


def forward_logits_only(adapter: BaseAdapter, ids: list[int]) -> np.ndarray:
    model = adapter.model
    device = next(model.parameters()).device
    x = torch.tensor([ids], dtype=torch.long, device=device)
    with torch.no_grad():
        if isinstance(adapter, TinyAdapter):
            out = model(x)
            logits = out[0]
        else:
            try:
                out = model(input_ids=x, use_cache=False)
            except TypeError:
                out = model(input_ids=x)
            if hasattr(out, "logits"):
                logits = out.logits[0]
            elif isinstance(out, (tuple, list)):
                logits = out[0][0]
            else:
                logits = out.last_hidden_state[0]
    return logits.detach().float().cpu().numpy()


def top1_token(adapter: BaseAdapter, logits_row: np.ndarray) -> int:
    limit = adapter.vocab_size
    if adapter.kind == "hf":
        try:
            limit = min(limit, len(adapter.tokenizer))
        except Exception:
            pass
    limit = max(1, min(limit, len(logits_row)))
    return int(np.argmax(logits_row[:limit]))


def token_repr(adapter: BaseAdapter, tok_id: int) -> str:
    if adapter.kind == "tiny":
        return adapter.tokenizer.decode([tok_id])[0]
    try:
        return adapter.tokenizer.decode([int(tok_id)], skip_special_tokens=False)
    except Exception:
        return str(tok_id)


def sample_next_behavior_acc(adapter: BaseAdapter, prepared: Prepared, lam: float = 1.0) -> tuple[float, int]:
    corr = 0
    tot = 0
    per_item: dict[int, list[tuple[int, int]]] = {}
    for si, s in enumerate(prepared.samples):
        if s.word_idx + 1 >= len(prepared.items[s.item_idx].words):
            continue
        per_item.setdefault(s.item_idx, []).append((si, s.word_idx))
    for ii, lst in per_item.items():
        tm = prepared.tokens_meta[ii]
        ids = tm["ids"]
        wpos = tm["word_pos"]
        logits = forward_logits_only(adapter, ids)
        for si, w in lst:
            if w + 1 >= len(wpos):
                continue
            pos = int(wpos[w])
            nxt = int(wpos[w + 1])
            if pos >= len(logits) or nxt >= len(ids):
                continue
            truth = int(ids[nxt])
            pred = top1_token(adapter, logits[pos])
            corr += int(pred == truth)
            tot += 1
    return (float(corr / tot) if tot else float("nan")), int(tot)


def homomorphism_report(adapter: BaseAdapter, prepared: Prepared, probes: list[dict[str, Any]], layer_idx: int, lam: float = 1.0) -> tuple[dict[str, Any], dict[str, Any]]:
    stages = prepared.stages
    li = int(layer_idx)
    if li < 0:
        li = max(0, min(stages - 1, stages + li))
    li = max(0, min(stages - 1, li))
    pr = probes[li]
    X = np.asarray(prepared.X[li], dtype=np.float64)
    dec_vars: dict[str, np.ndarray] = {}
    if pr.get("full_class_model") is not None:
        pred = ridge_predict(pr["full_class_model"], X)
        dec_vars = decode_class_predictions(pred, pr["slices"])
    decoded_geom = None
    if pr.get("full_geom_model") is not None:
        decoded_geom = ridge_predict(pr["full_geom_model"], X)
    report: dict[str, Any] = dict(dataset=prepared.dataset, layer=li, n_layers=stages, n_samples=len(prepared.samples), mode=prepared.meta.get("mode"), n_pairs=len(prepared.pairs), test_metrics=pr.get("metrics", {}), decode_all={v: float(np.mean(dec_vars[v] == prepared.var_labels[v])) for v in dec_vars if v in prepared.var_labels}, geom_r2_full=pr.get("geom_r2_full", float("nan")), cka_hidden_world=linear_cka(X, prepared.geom), procrustes_hidden_world=procrustes_corr(X, prepared.geom))
    details: dict[str, Any] = dict(decoded_vars=dec_vars, decoded_geom=decoded_geom)
    name = prepared.dataset
    if name == "cyclic":
        n = int(prepared.meta["var_sizes"]["value"])
        v = dec_vars.get("value")
        acc = float("nan")
        if v is not None and prepared.pairs:
            ok = [(int(v[j]) == (int(v[i]) + 1) % n) for i, j, _ in prepared.pairs]
            acc = float(np.mean(ok))
            Xi = X[[i for i, j, _ in prepared.pairs]]
            Xj = X[[j for i, j, _ in prepared.pairs]]
            ntr = max(1, int(len(Xi) * 0.8))
            W = fit_linear_operator(Xi[:ntr], Xj[:ntr], lam=lam)
            P = Xi[ntr:] @ W
            r2, _ = r2_score_dims(Xj[ntr:], P) if len(Xi) > ntr + 1 else (float("nan"), None)
            report["transition_acc"] = acc
            report["linear_next_r2"] = float(r2)
        report["group"] = f"Z_{n}"
    elif name == "grid":
        w, h = int(prepared.meta["var_sizes"]["x"]), int(prepared.meta["var_sizes"]["y"])
        dmap = {"u": (-1, 0), "d": (1, 0), "l": (0, -1), "r": (0, 1)}
        if all(k in dec_vars for k in ("x", "y", "cell")):
            ok = []
            ops: dict[str, list[tuple[int, int]]] = {k: [] for k in dmap}
            for i, j, act in prepared.pairs:
                if act not in dmap:
                    continue
                dx, dy = dmap[act]
                nx, ny = int(dec_vars["x"][i]) + dx, int(dec_vars["y"][i]) + dy
                pred_cell = ny * w + nx if 0 <= nx < w and 0 <= ny < h else -1
                ok.append(pred_cell == int(dec_vars["cell"][j]))
                ops[act].append((i, j))
            report["transition_acc"] = float(np.mean(ok)) if ok else float("nan")
            fitted = {}
            for act, pairs_ in ops.items():
                if len(pairs_) >= max(12, 2 * X.shape[1] // 4):
                    W = fit_linear_operator(X[[i for i, j in pairs_]], X[[j for i, j in pairs_]], lam=lam)
                    fitted[act] = W
            if "u" in fitted and "r" in fitted:
                report["commutator_residual_u_r"] = normalized_residual(fitted["u"] @ fitted["r"], fitted["r"] @ fitted["u"])
            report["action_operators_fitted"] = sorted(fitted.keys())
        report["group"] = f"bounded grid {w}x{h}"
    elif name == "othello4":
        size = int(prepared.meta["size"])
        C = size * size
        cell_names = [f"cell_{i}" for i in range(C)]
        if all(c in dec_vars for c in cell_names):
            rec = np.stack([dec_vars[c] for c in cell_names], axis=1).reshape(-1, size, size)
            internal = np.where(rec == 1, 1, np.where(rec == 2, -1, 0)).astype(np.int8)
            side_dec = np.where(dec_vars.get("side", np.zeros(len(X), dtype=int)) == 0, 1, -1) if "side" in dec_vars else np.ones(len(X), dtype=int)
            cell_ok = []
            exact_ok = []
            for i, j, act in prepared.pairs:
                res = othello_apply(internal[i], int(side_dec[i]), act)
                if res is None:
                    cell_ok.append(0.0)
                    exact_ok.append(0.0)
                    continue
                nb, _ = res
                target = internal[j]
                cell_ok.append(float(np.mean(nb == target)))
                exact_ok.append(float(np.all(nb == target)))
            report["rollout_cell_acc"] = float(np.mean(cell_ok)) if cell_ok else float("nan")
            report["rollout_exact_acc"] = float(np.mean(exact_ok)) if exact_ok else float("nan")
            report["decode_cell_acc"] = float(np.mean([pr["var_acc_full"].get(c, float("nan")) for c in cell_names]))
            report["decode_side_acc"] = float(pr["var_acc_full"].get("side", float("nan")))
        report["group"] = f"othello {size}x{size}"
    elif name == "modadd":
        p = int(prepared.meta["p"])
        if all(k in dec_vars for k in ("a", "b", "c")):
            a, b, c = dec_vars["a"], dec_vars["b"], dec_vars["c"]
            report["relation_acc"] = float(np.mean((a + b) % p == c))
            try:
                bacc, bn = sample_next_behavior_acc(adapter, prepared, lam=lam)
                report["model_next_acc"] = bacc
                report["model_next_n"] = bn
            except Exception as e:
                report["model_next_acc_error"] = str(e)
            pair_idx: dict[tuple[int, int], list[int]] = {}
            for si, s in enumerate(prepared.samples):
                pair_idx.setdefault((int(prepared.var_labels["a"][si]), int(prepared.var_labels["b"][si])), []).append(si)
            if all((aa, bb) in pair_idx for aa in range(p) for bb in range(p)):
                Xbar = np.zeros((p, p, X.shape[1]), dtype=np.float64)
                for aa in range(p):
                    for bb in range(p):
                        Xbar[aa, bb] = X[pair_idx[(aa, bb)]].mean(axis=0)
                def shift_operator(da: int, db: int) -> np.ndarray:
                    Xin = np.stack([Xbar[aa, bb] for aa in range(p) for bb in range(p)])
                    Yout = np.stack([Xbar[(aa + da) % p, (bb + db) % p] for aa in range(p) for bb in range(p)])
                    return fit_linear_operator(Xin, Yout, lam=lam)
                A = shift_operator(1, 0)
                B = shift_operator(0, 1)
                A2 = shift_operator(2, 0)
                AB = shift_operator(1, 1)
                report["group_law_residual_A2_vs_AA"] = normalized_residual(A @ A, A2)
                report["commutator_residual_A_B"] = normalized_residual(A @ B, B @ A)
                report["group_law_residual_AB_vs_A_then_B"] = normalized_residual(A @ B, AB)
                pred_next = np.stack([Xbar[aa, bb] for aa in range(p) for bb in range(p)]) @ A
                if pr.get("slices"):
                    cs = [sl for sl in pr["slices"] if sl[0] == "c"]
                    if cs:
                        _, s0, s1, K = cs[0]
                        pc = ridge_predict(pr["full_class_model"], pred_next)[:, s0:s1].argmax(axis=1)
                        expected = np.array([((aa + 1) % p + bb) % p for aa in range(p) for bb in range(p)])
                        report["equivariance_decode_acc"] = float(np.mean(pc == expected))
        report["group"] = f"Z_{p} x Z_{p} (modadd)"
    elif name in ("geo", "time", "points3d"):
        report["r2"] = pr.get("geom_r2", float("nan"))
        report["mae"] = pr.get("metrics", {}).get("mae", float("nan"))
        if decoded_geom is not None:
            from scipy.stats import spearmanr
            try:
                Dx = _pairwise_dist(X, "euclidean")
                Dg = _pairwise_dist(prepared.geom, "euclidean")
                iu = np.triu_indices(len(X), 1)
                report["distance_spearman"] = float(spearmanr(Dx[iu], Dg[iu]).statistic)
            except Exception:
                pass
        report["world"] = "geographic coordinates (lat, lon)" if name == "geo" else ("birth year" if name == "time" else "synthetic 3D lattice coordinates (x,y,z)")
        if name == "points3d":
            size = int(prepared.meta["size"])
            scale = max(1, size - 1)
            trans = [(a, a + 1) for a in range(len(prepared.samples) - 1) if prepared.samples[a].item_idx == prepared.samples[a + 1].item_idx and prepared.samples[a + 1].word_idx - prepared.samples[a].word_idx == 3]
            if decoded_geom is not None and trans:
                pred = np.rint(np.clip(np.asarray(decoded_geom, dtype=float) * scale, 0, scale)).astype(int)
                ok_next = []
                neigh_ok = []
                for i, j in trans:
                    tgt = (int(prepared.var_labels["x"][j]), int(prepared.var_labels["y"][j]), int(prepared.var_labels["z"][j]))
                    cur = tuple(int(v) for v in pred[i])
                    nxt = tuple(int(v) for v in pred[j])
                    ok_next.append(nxt == tgt)
                    neigh_ok.append(sum(abs(cur[k] - nxt[k]) for k in range(3)) == 1)
                report["transition_acc"] = float(np.mean(ok_next))
                report["lattice_neighbor_acc"] = float(np.mean(neigh_ok))
                report["n_transitions"] = int(len(trans))
            if len(trans) >= 12:
                Xi = X[[i for i, j in trans]]
                Xj = X[[j for i, j in trans]]
                ntr = max(1, int(len(Xi) * 0.8))
                if len(Xi) > ntr + 1:
                    W = fit_linear_operator(Xi[:ntr], Xj[:ntr], lam=lam)
                    P = Xi[ntr:] @ W
                    r2n, _ = r2_score_dims(Xj[ntr:], P)
                    report["linear_next_r2"] = float(r2n)
    elif name == "anchors":
        report["category_acc"] = float(pr.get("metrics", {}).get("mean_acc", float("nan")))
        report["world"] = "semantic anchors (categories)"
    report["claim_hint"] = "E1 dekodierbar; E3 Struktur nur bei hohen Struktur-Metriken; E2 kausal erst nach Patching-Test; E4/E5 siehe Vergleich/OOD."
    return report, details


def find_causal_pair(adapter: BaseAdapter, prepared: Prepared) -> dict[str, Any]:
    if prepared.dataset not in SYNTH_TASKS:
        raise ValueError("Kausaler Patching-Test ist für synthetische Welten implementiert (cyclic, grid, modadd, othello4).")
    candidates = []
    limit_items = min(len(prepared.items), 24)
    for ii in range(limit_items):
        item = prepared.items[ii]
        if len(item.words) < 2:
            continue
        if prepared.dataset == "modadd":
            w = 2 if len(item.words) >= 4 else len(item.words) - 2
        else:
            w = len(item.words) - 2
        if w < 0 or w + 1 >= len(item.words):
            continue
        prefix_words = item.words[: w + 1]
        text = " ".join(prefix_words)
        ids, wpos, ws = adapter.tokenize_item(text, prefix_words)
        if len(ids) > 256 and adapter.kind == "hf":
            continue
        if isinstance(adapter, TinyAdapter) and len(ids) > int(adapter.cfg["block_size"]):
            continue
        pos = int(wpos[w]) if w < len(wpos) else len(ids) - 1
        if pos < 0 or pos >= len(ids):
            continue
        try:
            logits = forward_logits_only(adapter, ids)
        except Exception:
            continue
        tok = top1_token(adapter, logits[pos])
        try:
            ids_full, wpos_full, _ = adapter.tokenize_item(item.text, item.words)
            true_next = int(ids_full[int(wpos_full[w + 1])])
        except Exception:
            true_next = tok
        candidates.append(dict(item_idx=ii, w=w, ids=ids, pos=pos, tok=tok, tok_str=token_repr(adapter, tok), text=text, next_word=item.words[w + 1], row=logits[pos], true_next=true_next, true_next_str=token_repr(adapter, true_next)))
    if len(candidates) < 2:
        raise ValueError("Zu wenige Kandidaten für ein Gegenfakten-Paar")
    chosen = None
    used_true = False
    for mode in ("greedy", "true_next"):
        for i in range(len(candidates)):
            for j in range(len(candidates)):
                if i == j:
                    continue
                a, b = candidates[i], candidates[j]
                if mode == "greedy":
                    ta, tb = int(a["tok"]), int(b["tok"])
                else:
                    ta, tb = int(a["true_next"]), int(b["true_next"])
                if ta == tb:
                    continue
                limit = len(a["row"])
                if ta >= limit or tb >= limit:
                    continue
                ms = float(a["row"][ta] - a["row"][tb])
                mt = float(b["row"][ta] - b["row"][tb])
                if abs(ms - mt) < 1e-6:
                    continue
                a2 = dict(a)
                b2 = dict(b)
                a2["chosen_tok"] = ta
                b2["chosen_tok"] = tb
                a2["chosen_str"] = token_repr(adapter, ta)
                b2["chosen_str"] = token_repr(adapter, tb)
                chosen = (a2, b2)
                used_true = mode == "true_next"
                break
            if chosen:
                break
        if chosen:
            break
    if chosen is None:
        raise ValueError("Kein Kandidatenpaar mit unterscheidbarer Vorhersage/Marge gefunden")
    return dict(source=chosen[0], target=chosen[1], used_true_next_tokens=used_true)

def run_causal_patch(adapter: BaseAdapter, prepared: Prepared) -> tuple[dict[str, Any], dict[str, Any]]:
    pair = find_causal_pair(adapter, prepared)
    src, tgt = pair["source"], pair["target"]
    src_tok = int(src.get("chosen_tok", src["tok"]))
    tgt_tok = int(tgt.get("chosen_tok", tgt["tok"]))
    if src_tok == tgt_tok:
        raise ValueError("Quelle und Ziel haben dieselbe Vorhersage")

    def margins(logits_row: np.ndarray) -> float:
        return float(logits_row[src_tok] - logits_row[tgt_tok])

    resid_s, logits_s, _ = capture_forward(adapter, src["ids"], need_logits=True)
    resid_t, logits_t, _ = capture_forward(adapter, tgt["ids"], need_logits=True)
    margin_s = margins(logits_s[src["pos"]])
    margin_t = margins(logits_t[tgt["pos"]])
    denom = margin_s - margin_t
    if abs(denom) < 1e-8:
        raise ValueError("Marge zwischen Quelle und Ziel ist null")
    layers = list(range(prepared.stages))
    stages = len(resid_s)
    stages = min(stages, prepared.stages)
    layers = list(range(stages))
    recovery = []
    patched_top1 = []
    patched_top1_str = []
    patched_margins = []
    for li in layers:
        vec = resid_s[li][src["pos"], :]
        resid_p, logits_p, _ = capture_forward(adapter, tgt["ids"], patch={li: (tgt["pos"], vec)}, need_logits=True)
        row = logits_p[tgt["pos"]]
        mp = margins(row)
        patched_margins.append(mp)
        recovery.append(float((mp - margin_t) / denom))
        pt = top1_token(adapter, row)
        patched_top1.append(int(pt))
        patched_top1_str.append(token_repr(adapter, pt))
    report = dict(dataset=prepared.dataset, layers=layers, recovery=recovery, margins=dict(source=margin_s, target=margin_t, patched=patched_margins), src_tok=src_tok, src_tok_str=src.get("chosen_str", src["tok_str"]), tgt_tok=tgt_tok, tgt_tok_str=tgt.get("chosen_str", tgt["tok_str"]), patched_top1=patched_top1, patched_top1_str=patched_top1_str, source=dict(item_idx=src["item_idx"], w=src["w"], text=src["text"], next_word=src["next_word"]), target=dict(item_idx=tgt["item_idx"], w=tgt["w"], text=tgt["text"], next_word=tgt["next_word"]), best_layer=int(np.argmax(recovery)), best_recovery=float(np.max(recovery)), n_layers=stages, used_true_next_tokens=bool(pair.get("used_true_next_tokens", False)))
    details = dict(recovery=np.array(recovery), layers=np.array(layers), patched_top1_str=patched_top1_str)
    return report, details


def _subsample_indices(n: int, max_points: int, seed: int = 0) -> np.ndarray:
    if n <= max_points:
        return np.arange(n)
    rng = np.random.default_rng(seed)
    return np.sort(rng.choice(n, size=int(max_points), replace=False))


def _prep_cloud(X: np.ndarray, normalize: bool = False) -> np.ndarray:
    Xc = np.asarray(X, dtype=np.float64) - np.mean(X, axis=0, keepdims=True)
    if normalize:
        Xc = Xc / np.maximum(np.linalg.norm(Xc, axis=1, keepdims=True), 1e-12)
    return Xc


def rips_topology(X: np.ndarray, maxdim: int = 1, seed: int = 0, n_radii: int = 40) -> dict[str, Any]:
    from ripser import ripser
    X = np.asarray(X, dtype=np.float64)
    D = _pairwise_dist(X)
    if len(X) < 3:
        return dict(dgms=[np.zeros((len(X), 2)), np.zeros((0, 2))], radii=np.array([0.0]), beta0=np.array([len(X)]), beta1=np.array([0]), metrics=dict(h1_count=0, h1_total_persistence=0.0, h1_max_persistence=0.0, h1_entropy=0.0, h1_essential=0, h0_finite_bars=0, h0_total_persistence=0.0))
    res = ripser(D, distance_matrix=True, maxdim=maxdim)
    dgms = [np.asarray(g, dtype=float) for g in res["dgms"]]
    while len(dgms) < maxdim + 1:
        dgms.append(np.zeros((0, 2)))
    H0 = dgms[0]
    H1 = dgms[1]
    def curves(dgm: np.ndarray, radii: np.ndarray) -> np.ndarray:
        if dgm.size == 0:
            return np.zeros_like(radii, dtype=float)
        b = dgm[:, 0][None, :]
        d = dgm[:, 1][None, :]
        return ((b <= radii[:, None]) & (radii[:, None] < d)).sum(axis=1).astype(float)
    finite_D = D[np.triu_indices(len(X), 1)]
    pos = finite_D[finite_D > 1e-12]
    rmax = float(np.quantile(pos, 0.95)) if pos.size else 1.0
    radii = np.linspace(0.0, max(rmax, 1e-9), int(n_radii))
    beta0 = curves(H0, radii)
    beta1 = curves(H1, radii)
    fin0 = H0[np.isfinite(H0[:, 1]) & (H0[:, 1] > H0[:, 0])]
    fin1 = H1[np.isfinite(H1[:, 1]) & (H1[:, 1] > H1[:, 0])]
    ess1 = H1[~np.isfinite(H1[:, 1])]
    pers1 = fin1[:, 1] - fin1[:, 0]
    total1 = float(pers1.sum())
    if total1 > 1e-12:
        p = pers1 / total1
        ent1 = float(-(p * np.log(p + 1e-12)).sum())
    else:
        ent1 = 0.0
    h0pers = fin0[:, 1] - fin0[:, 0] if fin0.size else np.array([])
    metrics = dict(h1_count=int(len(fin1) + len(ess1)), h1_finite_count=int(len(fin1)), h1_essential=int(len(ess1)), h1_total_persistence=total1, h1_max_persistence=float(pers1.max()) if pers1.size else 0.0, h1_entropy=ent1, h0_finite_bars=int(len(fin0)), h0_total_persistence=float(h0pers.sum()) if h0pers.size else 0.0, h0_essential=int((~np.isfinite(H0[:, 1])).sum()) if H0.size else 0, radius_max=rmax)
    return dict(dgms=dgms, radii=radii, beta0=beta0, beta1=beta1, metrics=metrics)


def knn_adjacency(X: np.ndarray, k: int = 12) -> list[set[int]]:
    n = len(X)
    if n < 2:
        return [set() for _ in range(n)]
    D = _pairwise_dist(X)
    np.fill_diagonal(D, np.inf)
    kk = int(max(1, min(k, n - 1)))
    idx = np.argpartition(D, kk - 1, axis=1)[:, :kk]
    adj = [set() for _ in range(n)]
    for i in range(n):
        for j in idx[i]:
            j = int(j)
            if i != j:
                adj[i].add(j)
                adj[j].add(i)
    return adj


def morse_on_graph(adj: list[set[int]], f: np.ndarray) -> dict[str, Any]:
    f = np.asarray(f, dtype=float)
    n = len(f)
    keys = [(float(f[i]), i) for i in range(n)]
    order = sorted(range(n), key=lambda i: keys[i])
    pos_in_order = np.zeros(n, dtype=int)
    for r, v in enumerate(order):
        pos_in_order[v] = r
    local_min = [int(i) for i in range(n) if all(pos_in_order[j] > pos_in_order[i] for j in adj[i])]
    local_max = [int(i) for i in range(n) if all(pos_in_order[j] < pos_in_order[i] for j in adj[i])]
    parent = list(range(n))
    birth = [0.0] * n
    active = [False] * n
    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    merge_events = []
    cycle_edges = 0
    for v in order:
        lower = [int(u) for u in adj[v] if active[u]]
        active[v] = True
        parent[v] = v
        birth[v] = float(f[v])
        if not lower:
            continue
        groups: dict[int, list[int]] = {}
        for u in lower:
            groups.setdefault(find(u), []).append(u)
        roots = list(groups.keys())
        roots.sort(key=lambda r: (birth[r], r))
        survivor = roots[0]
        parent[v] = survivor
        for r in roots[1:]:
            merge_events.append(dict(birth=float(birth[r]), death=float(f[v]), edge=(int(groups[r][0]), int(v)), young=int(r), old=int(survivor)))
            parent[r] = survivor
        cycle_edges += max(0, len(lower) - len(roots))
    roots_final = sorted({find(v) for v in range(n)})
    bars = [(e["birth"], e["death"]) for e in merge_events if e["death"] > e["birth"]]
    return dict(local_min=local_min, local_max=local_max, local_min_count=len(local_min), local_max_count=len(local_max), merge_events=merge_events, merge_saddle_count=len(merge_events), finite_bars=bars, cycle_edges=int(cycle_edges), essential_births=sorted(float(birth[r]) for r in roots_final), n_roots=len(roots_final), f=f)

def scalar_field(prepared: Prepared, layer_idx: int, idxs: np.ndarray, cloud: np.ndarray, fn: str, k: int = 12) -> np.ndarray:
    if fn == "pc1":
        pc = pca_embed(cloud, 2)
        return np.asarray(pc["scores"][:, 0], dtype=float)
    if fn == "norm":
        return np.linalg.norm(np.asarray(prepared.X[layer_idx], dtype=np.float64)[idxs], axis=1)
    if fn == "density":
        D = _pairwise_dist(cloud)
        np.fill_diagonal(D, np.inf)
        kk = int(max(1, min(k, len(cloud) - 1)))
        part = np.partition(D, kk - 1, axis=1)[:, :kk]
        return -part.mean(axis=1)
    if fn == "entropy":
        return np.asarray(prepared.entropy[idxs], dtype=float)
    if fn == "probe":
        f = np.asarray(prepared.primary[idxs], dtype=float)
        return f
    raise ValueError(f"Unbekannte Morse-Funktion {fn!r}")


def geometry_metrics(X: np.ndarray, k: int = 12) -> dict[str, float]:
    X = np.asarray(X, dtype=np.float64)
    if len(X) < 4:
        return dict(participation_ratio=float("nan"), stable_rank=float("nan"), effective_rank=float("nan"), two_nn=float("nan"), mle_id=float("nan"), anisotropy=float("nan"), pca_evr1=float("nan"), pca_evr2=float("nan"))
    pc = pca_embed(X, 3)
    evr = list(pc["ratios"]) + [0.0, 0.0, 0.0]
    return dict(participation_ratio=participation_ratio(X), stable_rank=stable_rank(X), effective_rank=effective_rank(X), two_nn=two_nn_id(X), mle_id=mle_id(X, k=k), anisotropy=anisotropy(X), pca_evr1=float(evr[0]), pca_evr2=float(evr[1]), pca_evr3=float(evr[2]))


def topology_detail(prepared: Prepared, layer_idx: int, k: int = 12, max_points: int = 200, normalize: bool = False, morse_fn: str = "pc1", seed: int = 0) -> dict[str, Any]:
    n = len(prepared.samples)
    layer_idx = int(layer_idx)
    if layer_idx < 0:
        layer_idx = max(0, min(prepared.stages - 1, prepared.stages + layer_idx))
    layer_idx = max(0, min(prepared.stages - 1, layer_idx))
    idxs = _subsample_indices(n, max_points, seed=max(0, seed + 3 * layer_idx))
    Xraw = np.asarray(prepared.X[layer_idx], dtype=np.float64)[idxs]
    cloud = _prep_cloud(Xraw, normalize=normalize)
    geom = geometry_metrics(Xraw, k=k)
    topo = rips_topology(cloud, maxdim=1, seed=seed)
    adj = knn_adjacency(cloud, k=k)
    f = scalar_field(prepared, layer_idx, idxs, cloud, morse_fn, k=k)
    morse = morse_on_graph(adj, f)
    pc = pca_embed(cloud, 3)
    features = dict(layer=int(layer_idx), n_points=int(len(idxs)), d_model=int(Xraw.shape[1]), normalized=bool(normalize), morse_fn=morse_fn, k=int(k))
    features.update({key: float(val) for key, val in geom.items()})
    features.update({key: float(val) for key, val in topo["metrics"].items()})
    features.update(dict(morse_local_min=int(morse["local_min_count"]), morse_local_max=int(morse["local_max_count"]), morse_merge_saddles=int(morse["merge_saddle_count"]), morse_cycle_edges=int(morse["cycle_edges"]), morse_roots=int(morse["n_roots"])))
    return dict(features=features, idxs=idxs, cloud=cloud, Xraw=Xraw, topo=topo, morse=morse, pca=pc, f=f, adj=adj)


def topology_layer_table(prepared: Prepared, k: int = 12, max_points: int = 200, normalize: bool = False, morse_fn: str = "pc1", seed: int = 0, layers: list[int] | None = None) -> list[dict[str, Any]]:
    rows = []
    ls = layers if layers is not None else list(range(prepared.stages))
    for li in ls:
        if li < 0 or li >= prepared.stages:
            continue
        n = len(prepared.samples)
        idxs = _subsample_indices(n, max_points, seed=max(0, seed + 3 * li))
        Xraw = np.asarray(prepared.X[li], dtype=np.float64)[idxs]
        cloud = _prep_cloud(Xraw, normalize=normalize)
        geom = geometry_metrics(Xraw, k=k)
        topo = rips_topology(cloud, maxdim=1, seed=seed)
        adj = knn_adjacency(cloud, k=k)
        f = scalar_field(prepared, li, idxs, cloud, morse_fn, k=k)
        morse = morse_on_graph(adj, f)
        row = dict(layer=int(li), n_points=int(len(idxs)))
        row.update({key: float(val) for key, val in geom.items()})
        row.update({key: float(val) for key, val in topo["metrics"].items()})
        row.update(dict(morse_local_min=int(morse["local_min_count"]), morse_local_max=int(morse["local_max_count"]), morse_merge_saddles=int(morse["merge_saddle_count"]), morse_roots=int(morse["n_roots"]), morse_cycle_edges=int(morse["cycle_edges"])))
        rows.append(row)
    return rows


def morse_trajectory(adapter: BaseAdapter, text: str, token_index: int, fn: str = "norm") -> tuple[dict[str, Any], dict[str, Any]]:
    ids = adapter.tokenize_text(text)
    if isinstance(adapter, TinyAdapter) and len(ids) > int(adapter.cfg["block_size"]):
        raise ValueError(f"Text zu lang: {len(ids)} Tokens > block_size {adapter.cfg['block_size']}")
    if adapter.kind == "hf" and len(ids) > 256:
        ids = ids[:256]
    if not ids:
        raise ValueError("Leerer Text")
    t = len(ids)
    ti = int(token_index)
    if ti < 0:
        ti = t + ti
    if not (0 <= ti < t):
        raise ValueError(f"token_index {token_index} außerhalb von 0..{t-1}")
    resid, logits, _ = capture_forward(adapter, ids, need_logits=True)
    stages = len(resid)
    path = np.stack([resid[li][ti] for li in range(stages)], axis=0).astype(np.float64)
    if fn == "norm":
        f = np.linalg.norm(path, axis=1)
    elif fn == "pc1":
        f = pca_embed(path, 1)["scores"][:, 0]
    elif fn == "entropy":
        f = np.zeros(stages, dtype=float)
        for li in range(stages):
            lg = logit_lens_apply(adapter, resid[li])[ti][: adapter.vocab_size]
            f[li] = graph_entropy(lg)
    elif fn == "probe_like":
        f = np.linalg.norm(path - path[0], axis=1)
    else:
        raise ValueError(f"Unbekannte Trajektorien-Funktion {fn!r}")
    adj = [set() for _ in range(stages)]
    for i in range(stages - 1):
        adj[i].add(i + 1)
        adj[i + 1].add(i)
    m = morse_on_graph(adj, f)
    steps = np.diff(path, axis=0)
    if steps.shape[0] >= 2:
        sn = steps / np.maximum(np.linalg.norm(steps, axis=1, keepdims=True), 1e-12)
        cosang = np.clip((sn[:-1] * sn[1:]).sum(axis=1), -1.0, 1.0)
        curvature = np.arccos(cosang)
    else:
        curvature = np.zeros(0)
    pc = pca_embed(path, 3)
    report = dict(token_index=int(ti), token=token_repr(adapter, ids[ti]), text_tokens=len(ids), stages=stages, fn=fn, values=[float(x) for x in f], local_min_layers=[int(x) for x in m["local_min"]], local_max_layers=[int(x) for x in m["local_max"]], merge_saddles=[dict(birth=float(e["birth"]), death=float(e["death"]), edge=e["edge"]) for e in m["merge_events"]], finite_bars=[(float(a), float(b)) for a, b in m["finite_bars"]], step_angles=[float(x) for x in curvature], explained_variance=[float(x) for x in pc["ratios"]])
    details = dict(path=path, f=f, pca_scores=pc["scores"], pca_ratios=pc["ratios"], layers=np.arange(stages), morse=m, curvature=curvature)
    return report, details


def _gram_center(X: np.ndarray) -> np.ndarray:
    Xc = np.asarray(X, dtype=np.float64) - np.mean(X, axis=0, keepdims=True)
    return Xc @ Xc.T


def cka_matrix(prepared_a: Prepared, prepared_b: Prepared) -> np.ndarray:
    n = min(len(prepared_a.samples), len(prepared_b.samples))
    GA = [_gram_center(prepared_a.X[i][:n]) for i in range(prepared_a.stages)]
    GB = [_gram_center(prepared_b.X[j][:n]) for j in range(prepared_b.stages)]
    na = [float(np.linalg.norm(g, "fro")) for g in GA]
    nb = [float(np.linalg.norm(g, "fro")) for g in GB]
    M = np.zeros((prepared_a.stages, prepared_b.stages), dtype=float)
    for i, ga in enumerate(GA):
        for j, gb in enumerate(GB):
            den = na[i] * nb[j]
            if den > 1e-12:
                M[i, j] = float(np.sum(ga * gb) / den)
    return M


def _aligned_split(n: int, item_ids: np.ndarray, seed: int = 0, test_frac: float = 0.3) -> tuple[np.ndarray, np.ndarray]:
    uniq = np.array(sorted(set(item_ids.tolist())))
    rng = np.random.default_rng(seed)
    rng.shuffle(uniq)
    n_test = max(1, int(round(len(uniq) * test_frac))) if len(uniq) > 1 else 0
    test_items = set(uniq[:n_test].tolist())
    mask = np.array([int(x) in test_items for x in item_ids])
    if mask.sum() == 0 or (~mask).sum() == 0:
        perm = rng.permutation(n)
        mask = np.zeros(n, dtype=bool)
        mask[perm[: max(1, int(round(n * test_frac)))]] = True
    return np.where(~mask)[0], np.where(mask)[0]


def linear_translation_score(X: np.ndarray, Y: np.ndarray, item_ids: np.ndarray, lam: float = 1.0, seed: int = 0) -> dict[str, float]:
    X = np.asarray(X, dtype=np.float64)
    Y = np.asarray(Y, dtype=np.float64)
    n = min(len(X), len(Y))
    tr, te = _aligned_split(n, np.asarray(item_ids)[:n], seed=seed)
    if len(tr) < 2 or len(te) < 1:
        return dict(r2=float("nan"), cosine=float("nan"))
    try:
        m = fit_ridge(X[tr], Y[tr], lam=lam, standardize_y=True)
        P = ridge_predict(m, X[te])
        r2, _ = r2_score_dims(Y[te], P)
        Yc = Y[te] - Y[te].mean(axis=0, keepdims=True)
        Pc = P - P.mean(axis=0, keepdims=True)
        cos = float(np.mean(np.sum(Yc * Pc, axis=1) / (np.linalg.norm(Yc, axis=1) * np.linalg.norm(Pc, axis=1) + 1e-12)))
        return dict(r2=float(r2), cosine=cos)
    except Exception:
        return dict(r2=float("nan"), cosine=float("nan"))


def parameter_diff_tiny(a: TinyAdapter, b: TinyAdapter) -> dict[str, Any]:
    if not (isinstance(a, TinyAdapter) and isinstance(b, TinyAdapter)):
        return {}
    sa = a.model.state_dict()
    sb = b.model.state_dict()
    keys = sorted(set(sa) & set(sb))
    per_block: dict[int, list[float]] = {}
    total_num = 0.0
    total_den = 0.0
    total_dot = 0.0
    total_an = 0.0
    total_bn = 0.0
    for k in keys:
        xa = sa[k].detach().float().cpu().numpy().astype(np.float64)
        xb = sb[k].detach().float().cpu().numpy().astype(np.float64)
        if xa.shape != xb.shape:
            continue
        m = re.search(r"blocks\.(\d+)\.", k)
        if m:
            bi = int(m.group(1))
            per_block.setdefault(bi, []).append(float(np.sum((xb - xa) ** 2)))
        total_num += float(np.sum((xb - xa) ** 2))
        total_den += float(np.sum(xa ** 2) + 1e-12)
        total_dot += float(np.sum(xa * xb))
        total_an += float(np.sum(xa ** 2))
        total_bn += float(np.sum(xb ** 2))
    blocks = {}
    for bi, vals in sorted(per_block.items()):
        num = float(np.sum(vals))
        den = 0.0
        for k in keys:
            m = re.search(r"blocks\.(\d+)\.", k)
            if m and int(m.group(1)) == bi:
                den += float(np.sum(sa[k].detach().float().cpu().numpy().astype(np.float64) ** 2)) + 1e-12
        blocks[bi] = float(np.sqrt(num / den))
    return dict(relative_l2=float(np.sqrt(total_num / total_den)), cosine=float(total_dot / (math.sqrt(total_an * total_bn) + 1e-12)), per_block_relative_l2=blocks, same_arch=a.cfg.get("vocab_size") == b.cfg.get("vocab_size") and a.cfg.get("n_embd") == b.cfg.get("n_embd") and a.cfg.get("n_layer") == b.cfg.get("n_layer"))


def lora_param_stats(adapter: HFAdapter) -> dict[str, Any]:
    rows = []
    total = 0.0
    for name, p in adapter.model.named_parameters():
        if "lora_" in name:
            n = float(p.detach().float().norm().item())
            if n > 0:
                rows.append((name, n, tuple(p.shape)))
                total += n * n
    rows.sort(key=lambda r: -r[1])
    return dict(lora_total_l2=float(math.sqrt(total)), lora_tensors=len(rows), top_modules=[dict(name=r[0], l2=r[1], shape=list(r[2])) for r in rows[:12]])


def compare_models(adapter_a: BaseAdapter, adapter_b: BaseAdapter, dataset: str, params: dict[str, Any] | None = None, n_items: int = 48, seed: int = 7, lam: float = 1.0) -> tuple[dict[str, Any], dict[str, Any]]:
    pa, probes_a = get_analysis(adapter_a, dataset, params, n_items=n_items, seed=seed, lam=lam)
    pb, probes_b = get_analysis(adapter_b, dataset, params, n_items=n_items, seed=seed, lam=lam)
    if len(pa.samples) != len(pb.samples):
        raise ValueError(f"Sample-Zahlen passen nicht zusammen: {len(pa.samples)} vs {len(pb.samples)}")
    n = len(pa.samples)
    continuous = bool(pa.meta.get("continuous"))
    met_a = [primary_metric(p, continuous) for p in probes_a]
    met_b = [primary_metric(p, continuous) for p in probes_b]
    M = cka_matrix(pa, pb)
    ba, bb = np.unravel_index(int(np.argmax(M)), M.shape)
    ba, bb = int(ba), int(bb)
    item_ids = np.array([s.item_idx for s in pa.samples])
    Xa = pa.X[ba]
    Xb = pb.X[bb]
    trans_ab = linear_translation_score(Xa, Xb, item_ids, lam=lam, seed=seed)
    trans_ba = linear_translation_score(Xb, Xa, item_ids, lam=lam, seed=seed)
    k_same = min(pa.stages, pb.stages)
    act_cos = []
    act_cka = []
    for li in range(k_same):
        xa = np.asarray(pa.X[li], dtype=np.float64)
        xb = np.asarray(pb.X[li], dtype=np.float64)
        xac = xa - xa.mean(axis=0, keepdims=True)
        xbc = xb - xb.mean(axis=0, keepdims=True)
        c = np.sum(xac * xbc, axis=1) / (np.linalg.norm(xac, axis=1) * np.linalg.norm(xbc, axis=1) + 1e-12)
        act_cos.append(float(np.mean(c)))
        act_cka.append(float(M[li, li]))
    pdiff = parameter_diff_tiny(adapter_a, adapter_b)
    lora_stats = []
    if adapter_a.kind == "hf":
        st = lora_param_stats(adapter_a)
        if st.get("lora_tensors"):
            lora_stats.append(dict(model="A", **st))
    if adapter_b.kind == "hf":
        st = lora_param_stats(adapter_b)
        if st.get("lora_tensors"):
            lora_stats.append(dict(model="B", **st))
    report = dict(dataset=dataset, continuous=continuous, n_samples=int(n), model_a=adapter_a.summary(), model_b=adapter_b.summary(), metric_a=met_a, metric_b=met_b, best_layer_a=ba, best_layer_b=bb, best_cka=float(M[ba, bb]), cka_matrix=M.tolist(), cka_layerwise_same_index=[float(x) for x in act_cka], activation_cosine_same_index=[float(x) for x in act_cos], translation_a_to_b=trans_ab, translation_b_to_a=trans_ba, parameter_diff=pdiff, lora_stats=lora_stats)
    details = dict(prepared_a=pa, prepared_b=pb, probes_a=probes_a, probes_b=probes_b, cka=M, best_a=ba, best_b=bb)
    return report, details


def _fig_base_layout(fig, title: str = "", height: int = 420):
    fig.update_layout(template="plotly_white", title=title, height=height, margin=dict(l=45, r=25, t=55, b=40), font=dict(size=11))
    return fig


def fig_probe_curves(probes: list[dict[str, Any]], continuous: bool, title: str = "Probe-Metriken pro Layer") -> Any:
    import plotly.graph_objects as go
    xs = list(range(len(probes)))
    if continuous:
        y = [p.get("geom_r2", float("nan")) for p in probes]
        fig = go.Figure(go.Scatter(x=xs, y=y, mode="lines+markers", name="R² (held-out)", line=dict(color="#0ea5e9", width=2)))
        y2 = [p.get("geom_r2_full", float("nan")) for p in probes]
        fig.add_trace(go.Scatter(x=xs, y=y2, mode="lines", name="R² (fit all)", line=dict(color="#94a3b8", dash="dot")))
        fig.add_hline(y=0, line_dash="dash", line_color="#ef4444")
        fig.update_yaxes(title="R²")
    else:
        y = [p.get("metrics", {}).get("mean_acc", float("nan")) for p in probes]
        yr = [p.get("geom_r2", float("nan")) for p in probes]
        fig = go.Figure()
        fig.add_trace(go.Scatter(x=xs, y=y, mode="lines+markers", name="Decode-Accuracy (held-out)", line=dict(color="#0ea5e9", width=2)))
        fig.add_trace(go.Scatter(x=xs, y=yr, mode="lines+markers", name="Geometrie R² (held-out)", line=dict(color="#f97316", width=1.5)))
        fig.add_hline(y=1.0, line_dash="dash", line_color="#22c55e")
        fig.update_yaxes(title="Score", range=[-0.05, 1.05])
    fig.update_xaxes(title="Residual-Layer (0 = Embedding)")
    return _fig_base_layout(fig, title)


def fig_pca_scatter(scores: np.ndarray, colors: np.ndarray, hover: list[str], continuous_color: bool = False, title: str = "PCA", dims: int = 2, labels: list[str] | None = None, color_label: str = "", extra: dict[str, Any] | None = None) -> Any:
    import plotly.graph_objects as go
    scores = np.asarray(scores, dtype=float)
    if scores.shape[1] < 2:
        scores = np.pad(scores, ((0, 0), (0, 2 - scores.shape[1])))
    extra = extra or {}
    marker = dict(size=7, opacity=0.8, line=dict(width=0.5, color="rgba(255,255,255,0.6)"))
    if continuous_color:
        marker.update(color=colors, colorscale="Viridis", showscale=True, colorbar=dict(title=color_label or "Wert"))
    else:
        marker.update(color=colors, colorscale="Turbo" if len(np.unique(colors)) > 12 else None, showscale=False)
    if dims == 3 and scores.shape[1] >= 3:
        trace = go.Scatter3d(x=scores[:, 0], y=scores[:, 1], z=scores[:, 2], mode="markers+text" if labels is not None and len(labels) <= 30 else "markers", text=labels if labels is not None and len(labels) <= 30 else None, textposition="top center", textfont=dict(size=9), hovertext=hover, hoverinfo="text", marker=dict(size=4, opacity=0.8, color=colors, colorscale="Viridis" if continuous_color else "Turbo", showscale=continuous_color, colorbar=dict(title=color_label or "Wert") if continuous_color else None))
        fig = go.Figure(trace)
        fig.update_layout(scene=dict(xaxis_title="PC1", yaxis_title="PC2", zaxis_title="PC3"))
    else:
        trace = go.Scatter(x=scores[:, 0], y=scores[:, 1], mode="markers+text" if labels is not None and len(labels) <= 40 else "markers", text=labels if labels is not None and len(labels) <= 40 else None, textposition="top center", textfont=dict(size=9), hovertext=hover, hoverinfo="text", marker=marker)
        fig = go.Figure(trace)
        fig.update_xaxes(title="PC1")
        fig.update_yaxes(title="PC2")
    for nm, pts, sym, col in [("lokal min", extra.get("min_pts"), "triangle-down", "#ef4444"), ("lokal max", extra.get("max_pts"), "triangle-up", "#2563eb"), ("Morse-Paar", extra.get("merge_pts"), "diamond", "#f59e0b")]:
        if pts is not None and len(pts):
            pts = np.asarray(pts)
            if dims == 3 and scores.shape[1] >= 3:
                sym3 = "diamond" if "min" in nm else ("cross" if "max" in nm else "circle")
                fig.add_trace(go.Scatter3d(x=pts[:, 0], y=pts[:, 1], z=pts[:, 2], mode="markers", name=nm, marker=dict(symbol=sym3, size=7, color=col, line=dict(width=1, color="black"))))
            else:
                fig.add_trace(go.Scatter(x=pts[:, 0], y=pts[:, 1], mode="markers", name=nm, marker=dict(symbol=sym, size=10, color=col, line=dict(width=1, color="black"))))
    return _fig_base_layout(fig, title, height=460 if dims == 3 else 420)


def fig_topology_detail(detail: dict[str, Any], prepared: Prepared, layer_idx: int, dims: int = 2) -> Any:
    import plotly.graph_objects as go
    from plotly.subplots import make_subplots
    pc = detail["pca"]["scores"]
    f = np.asarray(detail["f"], dtype=float)
    morse = detail["morse"]
    topo = detail["topo"]
    min_pts = pc[morse["local_min"], :3] if morse["local_min"] else np.zeros((0, 3))
    max_pts = pc[morse["local_max"], :3] if morse["local_max"] else np.zeros((0, 3))
    merge_idx = sorted(set([e["edge"][0] for e in morse["merge_events"]] + [e["edge"][1] for e in morse["merge_events"]]))
    merge_pts = pc[merge_idx, :3] if merge_idx else np.zeros((0, 3))
    specs = [[{"type": "xy"}, {"type": "xy"}], [{"type": "xy"}, {"type": "xy"}]]
    if dims == 3:
        specs[0][0] = {"type": "scene"}
    fig = make_subplots(rows=2, cols=2, specs=specs, subplot_titles=("PCA-Färbung nach Morse-Funktion", "Persistenzdiagramm", "Betti-Kurven (VR)", "Merge-Barcode der Skalarfunktion"), vertical_spacing=0.16, horizontal_spacing=0.1)
    if dims == 3:
        fig.add_trace(go.Scatter3d(x=pc[:, 0], y=pc[:, 1], z=pc[:, 2], mode="markers", marker=dict(size=4, color=f, colorscale="Viridis", showscale=False, opacity=0.85), name="Punkte", hovertext=[f"f={v:.3f}" for v in f], hoverinfo="text"), row=1, col=1)
        for nm, pts, sym, col in [("lokal min", min_pts, "diamond", "#ef4444"), ("lokal max", max_pts, "cross", "#2563eb")]:
            if len(pts):
                fig.add_trace(go.Scatter3d(x=pts[:, 0], y=pts[:, 1], z=pts[:, 2], mode="markers", name=nm, marker=dict(symbol=sym, size=7, color=col)), row=1, col=1)
    else:
        fig.add_trace(go.Scatter(x=pc[:, 0], y=pc[:, 1], mode="markers", marker=dict(size=6, color=f, colorscale="Viridis", showscale=False, opacity=0.85), name="Punkte", hovertext=[f"f={v:.3f}" for v in f], hoverinfo="text"), row=1, col=1)
        for nm, pts, sym, col in [("lokal min", min_pts, "triangle-down", "#ef4444"), ("lokal max", max_pts, "triangle-up", "#2563eb")]:
            if len(pts):
                fig.add_trace(go.Scatter(x=pts[:, 0], y=pts[:, 1], mode="markers", name=nm, marker=dict(symbol=sym, size=10, color=col, line=dict(width=1, color="black"))), row=1, col=1)
    H0 = topo["dgms"][0]
    H1 = topo["dgms"][1]
    if H0.size:
        fin = H0[np.isfinite(H0[:, 1])]
        ess = H0[~np.isfinite(H0[:, 1])]
        if len(fin):
            fig.add_trace(go.Scatter(x=fin[:, 0], y=fin[:, 1], mode="markers", name="H0 (endlich)", marker=dict(size=7, color="#0ea5e9", opacity=0.8)), row=1, col=2)
        if len(ess):
            fig.add_trace(go.Scatter(x=ess[:, 0], y=ess[:, 0], mode="markers", name="H0 (essentiell)", marker=dict(size=6, symbol="x", color="#64748b")), row=1, col=2)
    if H1.size:
        fin1 = H1[np.isfinite(H1[:, 1])]
        ess1 = H1[~np.isfinite(H1[:, 1])]
        if len(fin1):
            fig.add_trace(go.Scatter(x=fin1[:, 0], y=fin1[:, 1], mode="markers", name="H1", marker=dict(size=8, color="#f97316", line=dict(width=1, color="black"))), row=1, col=2)
        if len(ess1):
            fig.add_trace(go.Scatter(x=ess1[:, 0], y=ess1[:, 0], mode="markers", name="H1 (essentiell)", marker=dict(size=7, symbol="x", color="#dc2626")), row=1, col=2)
    rmin, rmax = 0.0, float(np.nanmax(np.concatenate([topo["radii"], [1e-9]]))) + 1e-9
    fig.add_trace(go.Scatter(x=[rmin, rmax], y=[rmin, rmax], mode="lines", line=dict(color="#94a3b8", dash="dash"), showlegend=False), row=1, col=2)
    fig.add_trace(go.Scatter(x=topo["radii"], y=topo["beta0"], mode="lines", name="β0(r)", line=dict(color="#0ea5e9", width=2)), row=2, col=1)
    fig.add_trace(go.Scatter(x=topo["radii"], y=topo["beta1"], mode="lines", name="β1(r)", line=dict(color="#f97316", width=2)), row=2, col=1)
    bars = sorted(morse["finite_bars"], key=lambda b: (b[0], b[1]))
    if bars:
        for bi, (b, d) in enumerate(bars):
            fig.add_trace(go.Scatter(x=[b, d], y=[bi, bi], mode="lines", line=dict(color="#7c3aed", width=3), showlegend=(bi == 0), name="Merge-Bar"), row=2, col=2)
    else:
        fig.add_annotation(text="keine endlichen Merge-Paare", xref="x4", yref="y4", x=0.5, y=0.5, showarrow=False, row=2, col=2)
    fig.update_xaxes(title_text="PC1", row=1, col=1)
    fig.update_yaxes(title_text="PC2", row=1, col=1)
    fig.update_xaxes(title_text="Geburt", row=1, col=2)
    fig.update_yaxes(title_text="Tod", row=1, col=2)
    fig.update_xaxes(title_text="Radius", row=2, col=1)
    fig.update_yaxes(title_text="Anzahl", row=2, col=1)
    fig.update_xaxes(title_text="f-Wert", row=2, col=2)
    fig.update_yaxes(title_text="Merge-Ereignis", row=2, col=2)
    fig.update_layout(template="plotly_white", height=720, title=f"Topologie & Morse — Layer {layer_idx} (f={detail['features']['morse_fn']}, k={detail['features']['k']}, n={detail['features']['n_points']})", margin=dict(l=45, r=20, t=70, b=40), legend=dict(orientation="h", y=-0.12))
    return fig


def fig_layer_topology(table: list[dict[str, Any]]) -> Any:
    import plotly.graph_objects as go
    from plotly.subplots import make_subplots
    layers = [r["layer"] for r in table]
    fig = make_subplots(rows=1, cols=2, subplot_titles=("Geometrie pro Layer", "Topologie/Morse pro Layer"))
    for key, col, nm in [("two_nn", "#0ea5e9", "TwoNN-ID"), ("participation_ratio", "#22c55e", "Participation Ratio"), ("effective_rank", "#a855f7", "Effective Rank")]:
        fig.add_trace(go.Scatter(x=layers, y=[r.get(key, float("nan")) for r in table], mode="lines+markers", name=nm, line=dict(color=col)), row=1, col=1)
    for key, col, nm in [("h1_total_persistence", "#f97316", "H1 Total Persistence"), ("h0_total_persistence", "#eab308", "H0 Total Persistence"), ("morse_merge_saddles", "#ef4444", "Morse Merge-Saddles"), ("h1_count", "#7c3aed", "H1 Count")]:
        fig.add_trace(go.Scatter(x=layers, y=[r.get(key, float("nan")) for r in table], mode="lines+markers", name=nm, line=dict(color=col)), row=1, col=2)
    fig.update_xaxes(title_text="Residual-Layer")
    fig.update_layout(template="plotly_white", height=380, title="Layerweiser Verlauf (Vorsicht: Stichprobe/Metrik-abhängig)", margin=dict(l=45, r=20, t=55, b=40), legend=dict(orientation="h", y=-0.2))
    return fig


def fig_compare_cka(M: np.ndarray, best: tuple[int, int]) -> Any:
    import plotly.graph_objects as go
    fig = go.Figure(go.Heatmap(z=M, x=[f"B {j}" for j in range(M.shape[1])], y=[f"A {i}" for i in range(M.shape[0])], colorscale="Viridis", zmin=0, zmax=1, colorbar=dict(title="CKA")))
    fig.add_trace(go.Scatter(x=[f"B {best[1]}"], y=[f"A {best[0]}"], mode="markers", marker=dict(symbol="star", size=16, color="red", line=dict(width=1, color="white")), name="bestes Paar"))
    fig.update_xaxes(title_text="Modell B: Residual-Layer")
    fig.update_yaxes(title_text="Modell A: Residual-Layer")
    return _fig_base_layout(fig, f"CKA-Matrix (bestes Paar: A{best[0]} ↔ B{best[1]})", height=480)


def fig_compare_metrics(report: dict[str, Any]) -> Any:
    import plotly.graph_objects as go
    cont = bool(report.get("continuous"))
    xs_a = list(range(len(report["metric_a"])))
    xs_b = list(range(len(report["metric_b"])))
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=xs_a, y=report["metric_a"], mode="lines+markers", name="Modell A", line=dict(color="#0ea5e9", width=2)))
    fig.add_trace(go.Scatter(x=xs_b, y=report["metric_b"], mode="lines+markers", name="Modell B", line=dict(color="#f97316", width=2)))
    fig.add_trace(go.Scatter(x=list(range(len(report.get("cka_layerwise_same_index", [])))), y=report.get("cka_layerwise_same_index", []), mode="lines", name="CKA (gleicher Layer-Index)", line=dict(color="#22c55e", dash="dot")))
    fig.add_trace(go.Scatter(x=list(range(len(report.get("activation_cosine_same_index", [])))), y=report.get("activation_cosine_same_index", []), mode="lines", name="Aktivierungs-Cosinus", line=dict(color="#a855f7", dash="dash")))
    fig.update_xaxes(title_text="Layer")
    fig.update_yaxes(title_text="R²" if cont else "Score")
    return _fig_base_layout(fig, "Probe-Metriken A vs. B", height=380)


def fig_trajectory(detail: dict[str, Any], report: dict[str, Any], dims: int = 2) -> Any:
    import plotly.graph_objects as go
    from plotly.subplots import make_subplots
    layers = detail["layers"]
    fvals = detail["f"]
    fig = make_subplots(rows=1, cols=2, subplot_titles=("Morse-Skalarfunktion entlang der Layer", "Trajektorie im PCA-Raum"))
    fig.add_trace(go.Scatter(x=layers, y=fvals, mode="lines+markers", line=dict(color="#0ea5e9", width=2), name=report["fn"]), row=1, col=1)
    if report["local_min_layers"]:
        fig.add_trace(go.Scatter(x=report["local_min_layers"], y=[fvals[i] for i in report["local_min_layers"]], mode="markers", marker=dict(symbol="triangle-down", size=11, color="#ef4444"), name="lokal min"), row=1, col=1)
    if report["local_max_layers"]:
        fig.add_trace(go.Scatter(x=report["local_max_layers"], y=[fvals[i] for i in report["local_max_layers"]], mode="markers", marker=dict(symbol="triangle-up", size=11, color="#2563eb"), name="lokal max"), row=1, col=1)
    fig.update_xaxes(title_text="Layer", row=1, col=1)
    fig.update_yaxes(title_text=report["fn"], row=1, col=1)
    sc = detail["pca_scores"]
    if dims == 3 and sc.shape[1] >= 3:
        fig.add_trace(go.Scatter3d(x=sc[:, 0], y=sc[:, 1], z=sc[:, 2], mode="lines+markers+text", text=[str(i) for i in layers], textposition="top center", marker=dict(size=6, color=layers, colorscale="Turbo", showscale=False), line=dict(color="#94a3b8", width=3), name="Pfad"), row=1, col=2)
    else:
        fig.add_trace(go.Scatter(x=sc[:, 0], y=sc[:, 1], mode="lines+markers+text", text=[str(i) for i in layers], textposition="top center", marker=dict(size=8, color=layers, colorscale="Turbo", showscale=False), line=dict(color="#94a3b8", width=2), name="Pfad", hovertext=[f"Layer {i}" for i in layers], hoverinfo="text+name"), row=1, col=2)
    fig.update_xaxes(title_text="PC1", row=1, col=2)
    fig.update_yaxes(title_text="PC2", row=1, col=2)
    fig.update_layout(template="plotly_white", height=420, title=f"Layer-Trajektorie Token {report['token']!r} (Index {report['token_index']})", margin=dict(l=45, r=20, t=55, b=40))
    return fig


def fmt_metric(v: Any) -> str:
    if isinstance(v, (int, np.integer)):
        return str(int(v))
    if isinstance(v, (float, np.floating)):
        if not np.isfinite(v):
            return "n/a"
        return f"{float(v):.4f}"
    return str(v)


def md_table(rows: list[Any], headers: list[str] | None = None) -> str:
    if headers is None:
        headers = list(rows[0].keys()) if rows and isinstance(rows[0], dict) else []
    out = ["| " + " | ".join(str(h) for h in headers) + " |", "| " + " | ".join("---" for _ in headers) + " |"]
    for r in rows:
        if isinstance(r, dict):
            out.append("| " + " | ".join(fmt_metric(r.get(h)) for h in headers) + " |")
        else:
            out.append("| " + " | ".join(fmt_metric(v) for v in r) + " |")
    return "\n".join(out)


def md_kv_table(d: dict[str, Any], skip: set[str] | None = None, prefix: str = "") -> str:
    skip = skip or set()
    rows = []
    for k, v in d.items():
        if k in skip or prefix + k in skip:
            continue
        if isinstance(v, (dict, list, tuple)):
            continue
        if isinstance(v, (str, int, float, bool, np.floating, np.integer)):
            rows.append({"Metrik": prefix + k, "Wert": fmt_metric(v)})
    return md_table(rows, ["Metrik", "Wert"]) if rows else "_(keine Einträge)_"


def hover_for_samples(prepared: Prepared, max_words: int = 12) -> list[str]:
    out = []
    for s in prepared.samples:
        item = prepared.items[s.item_idx]
        ws = item.words
        snippet = " ".join(ws[:max_words]) + (" …" if len(ws) > max_words else "")
        out.append(f"Item {s.item_idx}, Position {s.word_idx}<br>{snippet}<br>primary={fmt_metric(s.primary)}")
    return out


def fig_hom_bar(report: dict[str, Any]) -> Any:
    import plotly.graph_objects as go
    skip = {"dataset", "layer", "n_layers", "n_samples", "mode", "n_pairs", "world", "group", "claim_hint", "test_metrics", "decode_all", "action_operators_fitted", "model_next_n", "model_next_acc_error"}
    items = []
    for k, v in report.items():
        if k in skip or not isinstance(v, (int, float, np.integer, np.floating)):
            continue
        if not np.isfinite(float(v)):
            continue
        items.append((k, float(v)))
    tm = report.get("test_metrics", {}) or {}
    for k in ("mean_acc", "r2", "mae"):
        if k in tm and isinstance(tm[k], (int, float)) and np.isfinite(tm[k]):
            items.append((f"test_{k}", float(tm[k])))
    if "decode_all" in report and report["decode_all"]:
        vals = [float(v) for v in report["decode_all"].values() if isinstance(v, (int, float)) and np.isfinite(v)]
        if vals:
            items.append(("decode_all_mean", float(np.mean(vals))))
    if not items:
        fig = go.Figure()
        fig.add_annotation(text="keine numerischen Diagnostiken", x=0.5, y=0.5, xref="paper", yref="paper", showarrow=False)
        return _fig_base_layout(fig, "Homomorphismus-Diagnostik")
    names = [x[0] for x in items]
    vals = [x[1] for x in items]
    colors = ["#ef4444" if ("residual" in n or "mae" in n) else ("#22c55e" if ("acc" in n or "r2" in n or "cka" in n or "procrustes" in n) else "#0ea5e9") for n in names]
    fig = go.Figure(go.Bar(x=names, y=vals, marker_color=colors, text=[f"{v:.3f}" for v in vals], textposition="outside"))
    fig.update_xaxes(tickangle=-35)
    fig.update_yaxes(title="Wert")
    return _fig_base_layout(fig, f"Homomorphismus-Diagnostik — Layer {report.get('layer')} (rot: Residual/Fehler, niedriger besser)", height=420)


def fig_world_scatter(prepared: Prepared, details: dict[str, Any], report: dict[str, Any]) -> Any:
    import plotly.graph_objects as go
    from plotly.subplots import make_subplots
    dec = details.get("decoded_geom")
    if dec is None:
        fig = go.Figure()
        fig.add_annotation(text="keine kontinuierliche Dekodierung", x=0.5, y=0.5, xref="paper", yref="paper", showarrow=False)
        return _fig_base_layout(fig, "Welt-Dekodierung")
    dec = np.asarray(dec, dtype=float)
    g = min(dec.shape[1], prepared.geom.shape[1])
    names = ["lat", "lon"] if prepared.dataset == "geo" else (["year"] if prepared.dataset == "time" else (["x", "y", "z"] if prepared.dataset == "points3d" else [f"dim{j}" for j in range(g)]))
    g = min(g, 3)
    fig = make_subplots(rows=1, cols=g, subplot_titles=[f"{names[j]}: wahr vs. dekodiert" for j in range(g)])
    hov = hover_for_samples(prepared)
    for j in range(g):
        xt = prepared.geom[:, j]
        yp = dec[:, j]
        fig.add_trace(go.Scatter(x=xt, y=yp, mode="markers", marker=dict(size=6, opacity=0.75, color="#0ea5e9"), text=hov, hoverinfo="text", name=names[j]), row=1, col=j + 1)
        lo, hi = float(np.nanmin(np.concatenate([xt, yp]))), float(np.nanmax(np.concatenate([xt, yp])))
        fig.add_trace(go.Scatter(x=[lo, hi], y=[lo, hi], mode="lines", line=dict(color="#ef4444", dash="dash"), showlegend=False), row=1, col=j + 1)
        fig.update_xaxes(title_text="Welt (wahr)", row=1, col=j + 1)
        fig.update_yaxes(title_text="aus Hidden States dekodiert", row=1, col=j + 1)
    return _fig_base_layout(fig, f"Welt → internes Modell (Layer {report.get('layer')})", height=420)


def fig_pca_side_by_side(pa: Prepared, pb: Prepared, ba: int, bb: int, label_a: str, label_b: str, dims: int = 2) -> Any:
    import plotly.graph_objects as go
    from plotly.subplots import make_subplots
    specs = [[{"type": "xy"}, {"type": "xy"}]]
    if dims == 3:
        specs = [[{"type": "scene"}, {"type": "scene"}]]
    fig = make_subplots(rows=1, cols=2, specs=specs, subplot_titles=(f"A: Layer {ba}", f"B: Layer {bb}"))
    for idx, (p, li) in enumerate([(pa, ba), (pb, bb)]):
        pc = pca_embed(p.X[li], max(2, dims))
        sc = pc["scores"]
        cont = bool(p.meta.get("continuous"))
        colors = p.primary
        hov = hover_for_samples(p)
        if dims == 3:
            fig.add_trace(go.Scatter3d(x=sc[:, 0], y=sc[:, 1], z=sc[:, 2], mode="markers", marker=dict(size=4, color=colors, colorscale="Viridis" if cont else "Turbo", showscale=False, opacity=0.8), text=hov, hoverinfo="text", name=f"Modell {'A' if idx == 0 else 'B'}"), row=1, col=idx + 1)
        else:
            fig.add_trace(go.Scatter(x=sc[:, 0], y=sc[:, 1], mode="markers", marker=dict(size=6, color=colors, colorscale="Viridis" if cont else "Turbo", showscale=False, opacity=0.8), text=hov, hoverinfo="text", name=f"Modell {'A' if idx == 0 else 'B'}"), row=1, col=idx + 1)
        fig.update_xaxes(title_text="PC1", row=1, col=idx + 1)
        fig.update_yaxes(title_text="PC2", row=1, col=idx + 1)
    return _fig_base_layout(fig, "PCA der Aktivierungen (gleicher Datensatz, bestes CKA-Paar)", height=460 if dims == 3 else 420)


def fig_causal(report: dict[str, Any]) -> Any:
    import plotly.graph_objects as go
    layers = report["layers"]
    rec = report["recovery"]
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=layers, y=rec, mode="lines+markers", name="Recovery", line=dict(color="#0ea5e9", width=2.5), marker=dict(size=8)))
    fig.add_hline(y=0, line_dash="dash", line_color="#64748b")
    fig.add_hline(y=1, line_dash="dash", line_color="#22c55e")
    fig.update_xaxes(title_text="gepatchter Residual-Layer (0 = Embedding)")
    fig.update_yaxes(title_text="Recovery = (m_patch − m_target) / (m_source − m_target)")
    return _fig_base_layout(fig, f"Activation Patching: {report['src_tok_str']!r} → {report['tgt_tok_str']!r} (best Layer {report['best_layer']})", height=400)


def md_model_summary(adapter: BaseAdapter) -> str:
    sm = adapter.summary()
    rows = [{"Feld": k, "Wert": fmt_metric(v)} for k, v in sm.items() if k not in ("task_params", "runs_path")]
    txt = "### Modell\n" + md_table(rows, ["Feld", "Wert"])
    if adapter.kind == "tiny":
        txt += "\n\n**Tiny-Vokabular:** " + " ".join(adapter.tokenizer.tokens[1:])
    return txt


def render_world_summary(adapter: BaseAdapter, prepared: Prepared, probes: list[dict[str, Any]], li: int, report: dict[str, Any]) -> str:
    cont = bool(prepared.meta.get("continuous"))
    pr = probes[li]
    tm = pr.get("metrics", {})
    main = "R² (held-out)" if cont else "Decode-Accuracy (held-out)"
    main_v = tm.get("r2", float("nan")) if cont else tm.get("mean_acc", float("nan"))
    best_li = max(range(len(probes)), key=lambda i: primary_metric(probes[i], cont))
    lines = [md_model_summary(adapter), "", f"**Datensatz:** `{prepared.dataset}`  |  **Samples:** {len(prepared.samples)}  |  **Residual-Stages:** {prepared.stages}  |  **gewählter Layer:** {li}  |  **bester Layer (Metrik):** {best_li}", "", f"**Test-Metrik Layer {li}:** {main} = `{fmt_metric(main_v)}`  |  **Geometrie R²:** `{fmt_metric(pr.get('geom_r2'))}`", "", md_kv_table(report, skip={"test_metrics", "decode_all", "claim_hint"}), ""]
    if report.get("decode_all"):
        vals = list(report["decode_all"].values())
        lines.append(f"**Decode (fit auf allen Samples, optimistisch):** Mittel = `{fmt_metric(float(np.mean(vals)))}`, min = `{fmt_metric(float(np.min(vals)))}`, max = `{fmt_metric(float(np.max(vals)))}`")
        lines.append("")
    ds = prepared.dataset
    if ds == "points3d":
        lines.append("**Lesart:** Das Tiny-Modell liest eine Textfolge von 3D-Punkten als Koordinaten-Tripel (`x y z x y z ...`) und muss die nächsten Koordinaten vorhersagen. Geprüft wird, ob (i) die 3D-Koordinaten am jeweils dritten Token linear dekodierbar sind, (ii) die Distanzgeometrie der Hidden States mit der echten 3D-Geometrie korreliert (Spearman/Procrustes), (iii) dekodierte aufeinanderfolgende Punkte gitterbenachbart sind und (iv) ein linearer Next-Punkt-Operator existiert. Das ist eine kontrollierte 3D-Welt mit exakter Ground Truth; die Keyword-/Template- und Kapazitätsprobleme von `geo` entfallen, die Frage der Übertragbarkeit auf reale LLMs bleibt.")
    elif ds in ("geo", "time"):
        r2 = pr.get("geom_r2", float("nan"))
        if np.isfinite(r2) and r2 > 0.5:
            lines.append("**Lesart:** Die lineare Dekodierung erklärt einen substanziellen Teil der Varianz der physischen Koordinaten auf gehaltenen Entitäten. Das ist Evidenz für eine lineare interne Karte der Weltkoordinaten (E1) und, bei erhaltener Distanzgeometrie, für strukturelle Nähe (E3) — kein Beweis für Platonische Formen.")
        else:
            lines.append("**Lesart:** Die lineare Dekodierung der Weltkoordinaten ist schwach. Kleine HF-Modelle (GPT-2/Pythia-70M) haben oft zu wenig Faktenwissen; das ist ein Kapazitäts-/Wissens-Befund, kein Widerlegen von PRH. Größere Modelle (SmolLM2-360M, Qwen2.5-0.5B, Llama) oder andere Templates testen.")
    elif ds == "anchors":
        lines.append("**Lesart:** Kategorien semantischer Anker sind dekodierbar. Das prüft semantische Geometrie, nicht Weltdynamik.")
    elif ds == "cyclic":
        lines.append("**Lesart:** `cyclic` ist ein Sanity-Test (nächster Wert = Vorgänger + 1; bigram-löslich). Hohe Werte zeigen, dass die Pipeline funktioniert, nicht dass ein tiefes Weltmodell entstanden ist.")
    elif ds == "modadd":
        lines.append("**Lesart:** Geprüft werden (i) lineare Dekodierbarkeit von a, b, c, (ii) ob dekodiertes c ≈ a+b mod p gilt, (iii) ob die Modell-Logits c korrekt vorhersagen, und (iv) ob gelernte lineare Shift-Operatoren die Gruppenrelationen A_2 ≈ A_1², AB ≈ BA, A_{1,1} ≈ A·B erfüllen. Hohe Dekodierbarkeit bei hohen Operator-Residuen ist ein wichtiger Kontrast: dekodierbar ≠ homomorph.")
    elif ds == "grid":
        lines.append("**Lesart:** Geprüft wird, ob die dekodierten (x,y)-Zustände unter der echten Zug-Richtung in den nächsten dekodierten Zustand übergehen (Transitionskonsistenz) und ob lineare Zug-Operatoren kommutieren. Begrenzungen am Rand machen die Kommutator-Relation nur approximativ gültig.")
    elif ds == "othello4":
        lines.append("**Lesart:** Geprüft wird, ob der aus Hidden States dekodierte Brettzustand unter der Othello-Regel plus dem gespielten Zug den nächsten dekodierten Brettzustand ergibt (Rollout-Konsistenz) — die OthelloGPT-Logik, aber mit linearen Probes auf kleinen Modellen. Hohe Zellgenauigkeit allein ist kein kausaler Beleg; der Patching-Test kommt separat.")
    lines += ["", "**Evidenzstufen (nicht verwechseln):** E1 dekodierbar · E3 Struktur/Transition · E2 kausal (Patching-Button) · E4 invariant über Modelle (Vergleich-Tab) · E5 OOD/Rollout · E6 Kompression. Dieser Report deckt E1 + Teile von E3 ab. **Kein Zugang zur Ding an sich:** nur domänenspezifische relationale Struktur relativ zu den gewählten Labels, Metriken und Stichproben.", "", "**Kausal-Test:** Button *Kausal-Test (Activation Patching)* unten. **Kontrolle:** Vergleiche mit einem anderen Seed/Modell im Vergleich-Tab; für HF-Modelle Permutations-/Größen-Nulls beachten (siehe Hilfe)."]
    return "\n".join(lines)


def render_causal_summary(report: dict[str, Any]) -> str:
    rows = [{"Layer": i, "Recovery": r, "Marge gepatcht": m, "Top-1 gepatcht": t} for i, r, m, t in zip(report["layers"], report["recovery"], report["margins"]["patched"], report["patched_top1_str"])]
    txt = [f"### Kausaler Activation-Patching-Test ({report['dataset']})", "", f"- **Quelle:** `{report['source']['text']}` → Top-1 `{report['src_tok_str']}` (nächster echter Token: `{report['source']['next_word']}`)", f"- **Ziel:** `{report['target']['text']}` → Top-1 `{report['tgt_tok_str']}` (nächster echter Token: `{report['target']['next_word']}`)", f"- **Margen:** Quelle `{fmt_metric(report['margins']['source'])}`, Ziel `{fmt_metric(report['margins']['target'])}`; Marge = logit(Quell-Token) − logit(Ziel-Token)", f"- **bester Layer:** `{report['best_layer']}` mit Recovery `{fmt_metric(report['best_recovery'])}`", "", md_table(rows, ["Layer", "Recovery", "Marge gepatcht", "Top-1 gepatcht"]), "", "**Lesart:** Recovery ≈ 1 bedeutet, dass das Ersetzen der Residual-Aktivierung am Ziel-Positionsindex durch die Quell-Aktivierung die Ziel-Vorhersage zum Quell-Token verschiebt; ≈ 0 bedeutet kein kausaler Effekt. Hohe Werte über mehrere Layer sind ein starkes Indiz für kausale Nutzung der Information an diesem Ort — aber der Patch ersetzt den *gesamten* Residual-Vektor (nicht nur die geprobte Variable). Für Variablen-Spezifität wären Subspace-/DAS-Interventionen und Random-Direction-Kontrollen nötig.", "", "**Kontrollen, die fehlen:** zufällige Richtung gleicher Norm, falscher Layer/Position, Dose-Response, OOD-Kontexte. Werte nicht als Beweis für ein vollständiges Weltmodell lesen."]
    return "\n".join(txt)


def render_topology_summary(prepared: Prepared, detail: dict[str, Any], table: list[dict[str, Any]]) -> str:
    feat = detail["features"]
    frows = [{"Metrik": k, "Wert": fmt_metric(v)} for k, v in feat.items()]
    rows_sel = [r for r in table if r["layer"] in (feat["layer"],)]
    txt = [f"### Topologie & Morse — `{prepared.dataset}`", "", f"**Layer:** {feat['layer']} · **n Punkte:** {feat['n_points']} (von {len(prepared.samples)}) · **d_model:** {feat['d_model']} · **kNN k:** {feat['k']} · **Morse-Funktion:** `{feat['morse_fn']}` · **L2-normalisiert:** {feat['normalized']}", "", md_table(frows, ["Metrik", "Wert"]), "", "**Wichtig:**", "- Persistente Homologie (Rips, H0/H1) ist eine Beschreibung der **endlichen Stichprobe unter der gewählten Metrik/Preprocessing** – nicht die Topologie des Modells, der Sprache oder der Realität.", "- H0 = Single-Linkage-/Merge-Struktur; H1 kann bei n≈100–300 in hohen Dimensionen stark rauschen. Prüfe Stabilität über Subsamples (Seed ändern, n erhöhen) und Gauß-/Permutations-Nulls.", "- `morse_local_min/max` sind **Graph-lokale** Extrema im kNN-Graph; `morse_merge_saddles` sind Lower-Star-Merge-Ereignisse (0D-Persistenz). Das sind keine glatten Morse-Indizes; auf einem Graphen gibt es keine 2-Zellen, also keine Index-2-Sättel/Loop-Tode. Der wahre Index eines PL-kritischen Punktes kann von der Degree abhängen.", "- `two_nn`, `mle_id`, `participation_ratio`, `effective_rank`, `stable_rank` sind unterschiedliche Intrinsische-Dimension-/Rang-Schätzer; PCA-EVR ist kein ID-Schätzer.", "", f"**Layer-Tabelle (Auszug):** {len(table)} Layer berechnet; vollständige Tabelle unten."]
    return "\n".join(txt)


def render_trajectory_summary(report: dict[str, Any]) -> str:
    return "\n".join([f"### Layer-Trajektorie & Morse (explorativ)", "", f"- **Token:** `{report['token']}` (Index {report['token_index']} von {report['text_tokens']} Tokens)", f"- **Skalarfunktion:** `{report['fn']}`", f"- **Layer-lokale Minima:** {report['local_min_layers']}", f"- **Layer-lokale Maxima:** {report['local_max_layers']}", f"- **endliche Merge-Bars (Pfadgraph):** {[(round(a, 4), round(b, 4)) for a, b in report['finite_bars']]}", f"- **Schritt-Winkel (Krümmung, rad):** {[round(x, 3) for x in report['step_angles']]}", "", "**Lesart:** Extremwerte einer skalaren Funktion entlang der Residual-Trajektorie eines Tokens über die Layer. Das ist eine **neue explorative Konstruktion**, keine etablierte „kritische-Layer“-Morse-Theorie; Layer-Extrema sind nicht automatisch kausal kritische Layer. Für Kausalität siehe Patching/Interventionen."])


def render_compare_summary(report: dict[str, Any]) -> str:
    pa = report["model_a"]
    pb = report["model_b"]
    def short(s: dict[str, Any]) -> str:
        return f"{s.get('kind')} · {s.get('model')} · stages={s.get('stages')} · d={s.get('d_model')} · params={s.get('params')}"
    cont = report["continuous"]
    lines = ["### Modellvergleich & Diff", "", f"- **A:** {short(pa)}", f"- **B:** {short(pb)}", f"- **Datensatz:** `{report['dataset']}` · n = {report['n_samples']} · Modus = {'Regression' if cont else 'Klassifikation'}", "", f"**Bestes CKA-Paar:** A Layer `{report['best_layer_a']}` ↔ B Layer `{report['best_layer_b']}` mit **CKA = `{fmt_metric(report['best_cka'])}`**", "", f"- Lineare Übersetzung A→B (held-out): R² = `{fmt_metric(report['translation_a_to_b'].get('r2'))}`, Cosinus = `{fmt_metric(report['translation_a_to_b'].get('cosine'))}`", f"- Lineare Übersetzung B→A (held-out): R² = `{fmt_metric(report['translation_b_to_a'].get('r2'))}`, Cosinus = `{fmt_metric(report['translation_b_to_a'].get('cosine'))}`", ""]
    rows = [{"A Layer": i, "A Metrik": v, "B Layer": i, "B Metrik": report["metric_b"][i] if i < len(report["metric_b"]) else None, "CKA (gleicher Index)": report["cka_layerwise_same_index"][i] if i < len(report["cka_layerwise_same_index"]) else None, "Aktivierungs-Cos": report["activation_cosine_same_index"][i] if i < len(report["activation_cosine_same_index"]) else None} for i, v in enumerate(report["metric_a"])]
    lines += [md_table(rows), ""]
    pdiff = report.get("parameter_diff") or {}
    if pdiff:
        prows = [{"Block": k, "relative L2-Differenz": v} for k, v in pdiff.get("per_block_relative_l2", {}).items()]
        lines += ["**Parameter-Diff (Tiny, gleiche Architektur):**", "", f"- relative L2: `{fmt_metric(pdiff.get('relative_l2'))}` · Gewichts-Cosinus: `{fmt_metric(pdiff.get('cosine'))}` · gleiche Architektur: `{pdiff.get('same_arch')}`", "", md_table(prows, ["Block", "relative L2-Differenz"]) if prows else "", ""]
    if report.get("lora_stats"):
        for st in report["lora_stats"]:
            lines += [f"**LoRA-Statistik {st.get('model')}:** L2 = `{fmt_metric(st.get('lora_total_l2'))}`, Tensoren = {st.get('lora_tensors')}", ""]
    lines += ["**Lesart & Fallstricke:**", "- CKA misst Ähnlichkeit der Gram-/Kernel-Matrizen (Relationen zwischen Samples), nicht Gleichheit der Koordinaten und nicht Kausalität. Hohe CKA kann durch geteilte Architektur, Tokenizer, Datenverteilung, Breite/Tiefe oder Ausreißer entstehen.", "- Layer-Auswahl per Maximum ist ein Selektionsbias; die Matrix zeigt alle Layer. Für konfirmative Aussagen: Permutations-Null (Zeilen mischen) und Breiten-/Tiefen-Kontrolle nötig.", "- Lineare Übersetzung mit R² auf held-out ist stärker als CKA allein (Functional/Alignment-Evidenz), aber bei kleinem n (z. B. 45 Städte) und d≫n instabil.", "- Parameter-Diff ist nur für Tiny-Snapshots mit identischer Architektur verfügbar; bei LoRA wird die Adapter-Norm gezeigt.", "- Ein Diff „vor/nach Finetuning“ belegt keine Änderung des Weltmodells ohne Verhaltens-, OOD- und Seed-Kontrollen."]
    return "\n".join(lines)


HELP_MD = r"""
# Plato Probe — Hilfe, Methodik, Literatur

## Was dieses Werkzeug ist

Plato Probe ist eine **mechanistische Interpretierbarkeits-Werkbank** für die Frage: *Finden kleine und mittlere Sprachmodelle interne Repräsentationen, die sich als (approximative) Homomorphismen einer bekannten Weltstruktur lesen lassen — und was davon ist kausal, invariant, OOD-fähig?*

Es ist **kein Beweis** der Platonischen Repräsentationshypothese (PRH) und kein Zugang zu Kants „Ding an sich“. Es operationalisiert eine schwächere, prüfbare These: *In kontrollierten Domänen lassen sich relationale Strukturen (Zustände, Transitionen, Gruppenrelationen, räumliche/zeitliche Koordinaten) aus Hidden States dekodieren, und man kann testen, wie weit diese Dekodierung Struktur, Kausalität und Modell-Invarianz erhält.*

## Start

```bash
chmod +x plato_probe.py
uv run plato_probe.py                 # installiert Abhängigkeiten automatisch (PEP 723) und öffnet die GUI
uv run plato_probe.py --self-test     # vollständiger Offline-Funktionstest (Tiny-Modelle, Probes, Homomorphismus, Topologie, Patching, Diff)
uv run plato_probe.py --test-hf       # testet HF-Adapter, Architektur-Mappings (GPT-2, GPT-NeoX/Pythia, Llama, Qwen2), Token-Mapping, Geo-Probes und LoRA
uv run plato_probe.py --check-gui     # baut und startet die GUI kurz headless
uv run plato_probe.py --no-autoseed   # kein Demo-Modell beim ersten Start trainieren
uv run plato_probe.py --host 0.0.0.0 --port 7860 --share
```

- **Python:** 3.12 (glibc-Linux, macOS, Windows). Auf **Alpine/musl** gibt es keine PyTorch-Wheels; dort entweder glibc-Container nutzen oder nur Analysen auf vorberechneten Aktivierungen (nicht in diesem Skript implementiert).
- **GPU:** Standard ist der explizite CPU-Index (`https://download.pytorch.org/whl/cpu`). Für CUDA in der PEP-723-Kopfzeile die URL auf den passenden PyTorch-CUDA-Index ändern (z. B. `.../whl/cu128`) oder die `[tool.uv.sources]`-Zeile entfernen und PyTorch passend installieren.
- **Erster Start:** Wenn kein lokaler Run existiert und `--no-autoseed` nicht gesetzt ist, trainiert Plato Probe einmalig ein kleines `demo_grid`-Modell (~10–30 s CPU) und wählt es als Default. HF-Modelle werden bei Bedarf von Hugging Face geladen.
- **Runs:** Checkpoints, LoRA-Adapter und `meta.json` landen in `./plato_runs/` (änderbar per `PLATO_RUNS` oder `--runs-dir`).

## Empfohlene Arbeitsweise (Forschungsloop)

1. **Tiny-Modell auf synthetischer Welt trainieren** (Tab *Modelle & Training*): `cyclic` (Sanity), `grid` (4×4-Lauf mit akkumuliertem Zustand), `modadd` (p=7 Addition), `othello4` (4×4 Othello mit Brettzustand, Seitenwechsel, Pass). Prüfe zuerst die **Verhaltensgates**: Legaler-Zug-Genauigkeit/Trainingsverlust, nicht nur Probe-Accuracy.
2. **Layer-Inspektion** (Tab *Layer-Inspektion*): Für einen konkreten Kontext Tokens, PCA pro Layer, globale PC1-Projektion über Token×Layer, Token-Trajektorie über Layer, Logit-Lens-Wahrscheinlichkeit des echten Folge-Tokens und Top-1-Tabelle. Achte auf **Shortcuts**: Wenn das letzte Token den Zustand trivial bestimmt (z. B. `cyclic`), ist die Probe kein Beleg für ein dynamisches Weltmodell.
3. **Welt & Homomorphismen** (Tab *Welt & Homomorphismen*): Probes über alle Layer, PCA gefärbt nach Weltvariable, Transitions-/Gruppen-/Rollout-Konsistenz, Geometrie (CKA/Procrustes/Distanz-Spearman), optional Kausal-Patching. Wähle Layer nicht nur nach dem Maximum; betrachte das Profil.
4. **Topologie & Morse** (Tab *Topologie & Morse*): Intrinsische Dimension, Rang, Betti-Kurven (H0/H1), Persistenzdiagramm, Graph-Lower-Star-Morse (lokale Minima/Maxima, Merge-Sättel, Merge-Barcode) und Layer-Trajektorien. Behandle H1 und Morse-Zahlen als **explorativ**; prüfe Seed/n/k/Metrik/Normalisierung und Gauß-/Permutations-Nulls.
5. **Finetune & Diff** (Tabs *Modelle & Training* + *Vergleichen*): Tiny weitertrainieren oder HF-LoRA; danach Probe-Kurven, CKA-Matrix, lineare Übersetzung, Gewichts-Delta und Aktivierungs-Kosinus vergleichen. Kontrollen: anderer Seed, geshuffelte Daten, gleiche Schritt-/LR-Kontrolle.
6. **Literatur & Einordnung** (unten): Prüfe, welche Stufe E1–E8 deine Evidenz wirklich trägt, bevor du von „Weltmodell“, „Struktur der Realität“ oder „Platonisch“ sprichst.

## Synthetische Welten & Ground Truth

| Welt | Zustand | Transition | Warum nützlich | Fallstricke |
|---|---|---|---|---|
| `cyclic` (Z_23) | Wert v; geom = (cos,sin) | v → v+1 mod 23 | Sanity-Test für Pipeline; exakte Gruppenstruktur | Sequenz ist bigram-löslich; letztes Token ≈ Zustand. Kein tiefes Weltmodell. |
| `grid` (4×4) | Position (x,y) nach akkumulierten Zügen; Start fest | Zug u/d/l/r, beschränkt | Zustand muss über Historie integriert werden; Randabhängigkeit | Nächster Zug ist uniform über legale Züge; Verteilung lernt Position, aber nur schwach (Entropie). Kommutator nur im Inneren exakt. |
| `points3d` (3×3×3) | 3D-Position (x,y,z) als Text-Tripel `x y z x y z ...`; annotiert am dritten Wert | 6-Nachbarschafts-Random-Walk im Würfel | Kontrollierte 3D-Geometrie mit exakter Ground Truth; Probe-tauglich für Rotations-/Distanz-/Procrustes-Tests | Die Eingabe sind reine Textzahlen, keine Objektnamen; das Tiny-Modell kann die Punktverteilung auswendig lernen. Für reale LLMs dieselbe Prozedur auf Text-Punktlisten anwenden. |
| `modadd` (Z_7) | a, b, c=a+b mod 7 am „=“-Token | algebraische Relation, keine Sequenztransition | Algebraische Struktur; Shift-Operatoren; Fourier/Kreis-Geometrie; Grokking-Literatur | Kleine p; mehrere Algorithmen/Seeds (Clock vs. Pizza); 49 Paare reichen für lineare Operatoren nur knapp; p=7 leicht, p=113 teuer. |
| `othello4` (4×4) | Brett (16 Zellen, 3 Werte) + Seite am Zug | Othello-Regel inkl. Flips/Pass | Echte zustandsabhängige legale Züge; Brett-Rollout; OthelloGPT-Tradition | 4×4 ist klein; Pass/Spielende; lineare Zellprobes vs. nichtlineare Darstellung; 8×8 ist CPU-teuer. |
| `geo` (45 Städte) | (lat, lon) | statisch | Physische Weltkoordinaten; direkter „Reality-Anker“ auf HF-Modellen | Kleine Modelle (GPT-2/Pythia-70M) wissen oft zu wenig; Template- und Tokenisierungsabhängigkeit; nur statische Karte, keine Dynamik. |
| `time` (52 Personen) | Geburtsjahr | statisch | Zeitachse; lineare Repräsentation von Zeit | Wissenslücken; negative/unsichere Jahreszahlen vermieden. |
| `anchors` (64 Wörter) | Kategorie (8 Klassen) | statisch | Semantische Geometrie; Cross-Model-Vergleich ohne Faktenwissen | Kategorien sind von uns gesetzt; kein „Weltzustand“. |

Die Ground Truth ist **von uns definiert**. Das ist Stärke (exakte Labels, Interventionaltests) und Grenze (externe Validität auf „die Wirklichkeit“ ist offen).

## Formale Grundlage: approximate Homomorphismen

Welt: \(\mathcal W=(S,A,T,O)\) mit Zuständen \(s\in S\), Aktionen \(a\in A\), Transition \(T_a:S\to S\), Beobachtung \(O:S\to Y\). Modell: \(\mathcal M=(X,A,f,g)\) mit Hidden States \(x\in X\), modellinterner Aktualisierung \(f_a:X\to X\), Readout \(g:X\to Y\).

Ein **Dekodierer** \(h:X\to S\) ist ein exakter Homomorphismus, wenn
\[
h(f_a(x)) = T_a(h(x)) \quad \forall x,a, \qquad O(h(x)) = g(x).
\]
Praktisch testen wir **approximative** Varianten:

- **Ein-Schritt-Defekt:** \(D_1=\mathbb E\,d_S(h(f_a(x)),T_a(h(x)))\).
- **Rollout-/Mehrschrittfehler:** Ist \(T_a\) \(L\)-Lipschitz und der Ein-Schrittfehler \(\le\varepsilon\), dann gilt für \(n\) Schritte \(\le \varepsilon\sum_{k=0}^{n-1}L^k\). Bei \(L=1\) linearer, bei \(L>1\) potenziell exponentieller Fehlerzuwachs. Othello-Rollout und Grid-Transitionen sind empirische Versionen davon.
- **Fiber-/Kernel-Invarianz:** \(h(x)=h(x')\Rightarrow h(f_a(x))=h(f_a(x'))\). Linear: \(HA_a(I-H^+H)\approx 0\). Testet, ob der dekodierte Zustand funktional wohldefiniert ist.
- **Nicht-Kollaps/Injectivität:** Behaviorally verschiedene Zustände dürfen nicht verschmelzen; sonst ist \(h\) nur ein grober Quotient. Achtung: \(A_a=I\) erfüllt alle Gruppengesetze trivial — deshalb Action-Separation testen.
- **Lineare Aktionsoperatoren:** Auf Hidden States \(x_t\) fitten wir \(A_a\) mit \(x_{t+1}\approx A_a x_t\) (Ridge) und testen Gruppen-/Kommutatorrelationen:
  \(A_e\approx I\), \(A_bA_a\approx A_{ba}\), \([A_a,A_b]\approx0\) (abelsch), \(A_a^{|a|}\approx I\).
  Für `modadd` (Z_p): \(A_2\approx A_1^2\), \(A_{(1,0)}A_{(0,1)}\approx A_{(0,1)}A_{(1,0)}\approx A_{(1,1)}\), und Dekodieren von \(A_1 x_{a,b}\) sollte c auf c+1 verschieben.
- **Gauge/Identifizierbarkeit:** Interne Koordinaten sind nur bis auf Bijektion/lineare Transformation bestimmt. \(A_a\mapsto PA_aP^{-1}\) lässt normalisierte Gruppenresiduen invariant; Probes identifizieren nur eine Umlaufbahn. CKA, Procrustes, SVCCA, Stitching haben unterschiedliche Invarianzen und sind keine Mechanismen.
- **Kausale Abstraktion:** Dekodierbarkeit ≠ kausale Nutzung. Interchange-/Activation-Patching, path patching, DAS, causal scrubbing und Interchange Intervention Accuracy (IIA) testen, ob Interventionen auf der Repräsentation das Verhalten wie das Weltmodell ändern. Unser Patching-Test ersetzt den **gesamten Residual-Vektor** an einer Position; für Variablen-Spezifität braucht es Subspace-Patching + Random-Direction-Kontrollen.

**Wichtig:** `h:X→S` surjektiv und homomorph heißt, die Welt ist ein Quotient des Modells (Modell verfeinert die Welt); ein Encoder \(e:S→X\) mit \(e(T_a s)\approx f_a(e(s))\) heißt, das Modell ist ein homomorphes Bild/Quotient der Welt (Modell vergröbert die Welt). Reine Decode-Tests unterscheiden das nicht; dafür braucht man Encoder-Vorhersagbarkeit, Fiber-Invarianz und Verhaltensseparation.

## Probes & Statistik — was sie sagen und was nicht

- Wir fitten **Ridge-Probes** (geschlossene Form, dual/primal) auf one-hot-Ziele bzw. kontinuierliche Geometrie; Feature-Standardisierung; Regularisierung \(\lambda\); **item-/trajektorienbasierte Train/Test-Splits** (keine Positions-Leaks über dasselbe Spiel/Item). Testmetriken sind held-out; der „full fit“-Decoder für Homomorphismus-Diagnostiken ist in-sample und optimistisch.
- **Probe-Kapazität & Selektivität:** Kontrolltasks (Hewitt & Liang 2019), MDL-Probing (Voita & Titov 2020), lineare vs. nichtlineare Probes; hohe Accuracy kann aus Oberflächenstatistik, Position, Token-Identität oder Korrelationen kommen.
- **Kausalität:** Aktivierungs-Patching (Zhang & Nanda 2023), causal abstraction (Geiger et al. 2023), DAS (Geiger et al. 2023), causal scrubbing (Chan et al. 2022). Subspace-Patching kann Illusionen erzeugen (Makelov et al. 2023).
- **Mehrfachvergleiche:** Alle Layer testen = viele Tests; FDR/Bonferroni oder vorab festgelegter Layer. Bootstrap-/Permutations-Nulls, Gauß-Nulls mit gematchter Kovarianz, Seed-Varianz.
- **Kleine HF-Modelle:** GPT-2 (124M), Pythia-70M/160M sind Piloten; Geo/Time/Truth-Hauptresultate der Literatur nutzen meist Llama-2-7B+. Für CPU besser SmolLM2-360M oder Qwen2.5-0.5B, aber auch die sind klein. Prüfe zuerst Basis-Wissensabfrage (nächster-Token-/QA-Genauigkeit), bevor du Probe-R² interpretierst.

## Topologie, Intrinsische Dimension, Morse — korrekte Lesart

- **Persistente Homologie (Rips, H0/H1):** H0 = Komponenten/Merge-Struktur (Single-Linkage); H1 = 1-Zyklen. Wir berichten Betti-Kurven, endliche/essentielle Bars, Total Persistence, Persistenz-Entropie. Stabilität existiert für beschränkte Störungen, **nicht** für Ausreißer; in 768-D sind euklidische Abstände stark norm-/anisotropiegetrieben; \(1-\cos\) ist kein metrischer Abstand (wir nutzen normiertes Euklid als Cosinus-Ersatz). H1 ist bei n≈100–300 und effektiver Dimension >50 **instabil**; n≥500–1000 oder starke Regularisierung/Subsampling-Stabilität nötig. PCA-Projektion kann H1 erzeugen oder zerstören — deshalb standardmäßig Rohraum + optional PCA als Sensitivität.
- **Intrinsische Dimension:** TwoNN (Facco et al. 2017), MLE (Levina & Bickel), Participation Ratio, Effective Rank, Stable Rank. Sie messen Verschiedenes; PCA-EVR ist kein ID. Anisotropie ist in Transformern inhärent (Godey et al. 2024).
- **Morse auf Punktwolken:** Wir konstruieren einen symmetrisierten kNN-Graph, wählen eine Skalarfunktion f (PC1, Norm, negative mittlere Nachbardistanz ≈ Dichte, Next-Token-Entropie) und führen eine **Lower-Star-Filtration** mit Union-Find aus. Resultat: Graph-lokale Minima/Maxima, Merge-Sättel (0D-Persistenzpaare), essentielle Komponenten. Das ist **diskrete/Graph-Topologie**, keine glatte Morse-Theorie: (i) lokale Maxima sind keine Index-2-kritischen Punkte; (ii) auf einem Graph fehlen 2-Zellen, H1-Loops sterben nie; (iii) PL-Indizes hängen von der Degree ab; (iv) lokale Extrema sind nicht invariant unter k/Wahl der Kanten. Für ReLU-Netze gibt es rigorose PL-/discrete-Morse-Arbeiten (Grigsby et al. 2022; Brooks & Masden 2024), aber sie analysieren die **Eingabe-Ausgabe-Funktion**, nicht gelernte Repräsentationen.
- **Layer-Trajektorien:** f(layer) für ein Token; lokale Extrema als „kritische Layer“ sind explorativ. Es gibt keine etablierte diskrete Morse-Theorie der Residual-Trajektorie; die Literatur nutzt Logit-Lens/Tuned-Lens, Repräsentationsdynamik und Persistenz (Malhotra et al. 2026).
- **Nullmodelle:** Gauß-Punktwolke mit gematchter Kovarianz, geshuffelte f-Werte, Untrained-/Random-Init-Modell, geshuffelte Labels, Subsample-Stabilität, k∈{5,10,15,20}, Normalisierung an/aus, Metrik euklidisch/normiert.

## Ergebnisse der Forschungsliteratur (Kurzfassung, verifizierte Quellen)

### PRH & Konvergenz
- **Huh, Cheung, Wang, Isola (2024), The Platonic Representation Hypothesis, arXiv:2405.07987:** Evidenz für Konvergenz über Architekturen/Modalitäten/Skalen; Hauptmetrik ist **mutual k-NN** (k=10), nicht globales CKA; kreuzmodale Alignment-Werte sind absolut niedrig (~0.16/1). Die Hypothese ist eine *Konjektur* über einen gemeinsamen statistischen Weltmodell-Endpunkt.
- **Nachfolgearbeiten 2025–2026:** Metriken wie CKA/RSA sind durch Breite/Tiefe und Layer-Maximierung konfundiert; Permutations-Null-Kalibrierung entfernt einen großen Teil des globalen Spektraltrends, lokale Nachbarschaftsstruktur bleibt (Gröger et al., arXiv:2602.14486). Bereichs-/Capability-Trends bleiben, aber kreuzmodal unterhalb same-modality (Herbst et al., arXiv:2611.12869). Kontrollierte Domänen (Schach: Litman & Sejnowski, arXiv:2612.09309; World Models: Li et al., arXiv:2608.23720) zeigen stärkere Struktur/Konvergenz. Theoretische „Beweise“ gelten nur unter starken Annahmen (JEPA: Balestriero & LeCun, arXiv:2610.39302; EDLN: Ziyin & Chuang, arXiv:2507.01098) und brechen unter realistischen Bedingungen. **Fazit:** starke globale PRH ist nach Kalibrierung nicht gestützt; schwache relationale/functional PRH ist plausibel und domänenabhängig.
- **Methoden:** CKA (Kornblith et al. 2019, arXiv:1905.00414), SVCCA/PWCCA, Procrustes/Stitching (Lenc & Vedaldi 2015; Bansal et al. 2021), Relative Representations (Moschella et al., arXiv:2209.15430), vec2vec (arXiv:2505.12540), mini-vec2vec (arXiv:2510.02348). Immer Permutations-Null, Breiten-/Tiefen-Kontrolle, mehrere Seeds, gehaltene Layer/Anker.

### Weltmodelle & OthelloGPT
- **Li et al. (2022/2023), arXiv:2210.13382:** Othello-GPT lernt eine intern dekodierbare Brettrepräsentation; Interventionen/Latent Saliency zeigen kausale Nutzung; nichtlineare Probes stark, lineare schwach.
- **Nanda, Lee, Wattenberg (2023), arXiv:2309.00941:** lineare „my colour vs opponent“-Darstellung; ~99% lineare Probes; Vektoraddition bearbeitet Zustand.
- **SAE-Benchmark (arXiv:2408.00113):** lineare Probes rekonstruieren Brettzustände besser als SAEs; SAEs sind Hypothesengeneratoren, keine Orakel.
- **Vafa et al. (2024), arXiv:2406.03689:** Myhill-Nerode-/World-Model-Evaluation: OthelloGPT komprimiert Zustände auf synthetischen Daten kaum (0.00) und erzeugt unter 10% Zufallsabweichungen nur 0.05 legale Spiele vs. 0.97 synthetisch — „gelerntes Brett“ ist brüchig.
- **2025–2026:** MetaOthello/Rule Neurons (arXiv:2511.00059, 2602.23164, 2611.29715), State-Tracking mit LLMs (arXiv:2508.19851), VISOTHELLO (2507.14520), Hanoi/Planung (2608.07077): Zustände sind oft enkodiert, aber kausale Nutzung/Wartung über Generierung ist fragil („present but barely used“).
- **Reale Welten:** Gurnee & Tegmark (2023), arXiv:2310.02207: lineare Karten von Raum/Zeit in Llama-2 (Welt-R² ~0.911, US 0.864, NYC 0.359) — statische semantische Geometrie, kein dynamisches Weltmodell. Marks & Tegmark (2023), arXiv:2310.06824: lineare Truth-Richtungen, Transfer und kausale Mediation; Wahrheitsrichtungen sind kontextsensitiv (Schouten et al. 2025).
- **Kognition:** Mental Models (Johnson-Laird 1980; Craik 1943), Structure-Mapping (Gentner 1983), World Models (Ha & Schmidhuber 2018), JEPA (LeCun 2022), Predictive Coding (Rao & Ballard 1999). Diese Begriffe sind nicht identisch mit „lineare Probe funktioniert“.

### Kausalität/Methodenkritik
- **Causal Abstraction** (Geiger et al., arXiv:2301.04709), **DAS** (arXiv:2303.02536), **ROME** (arXiv:2202.05262), **Activation Patching Best Practices** (Zhang & Nanda, arXiv:2309.16042), **Causal Scrubbing** (Chan et al. 2022), **Interchange Interventions**.
- **Probe-Kritik:** Hewitt & Liang (arXiv:1909.03368), Voita & Titov (arXiv:2003.12298), Belinkov (2022), Bolukbasi et al. „An Interpretability Illusion for BERT“ (arXiv:2104.07143), Makelov et al. subspace-patching-Illusion (arXiv:2311.17030), Wu et al. (arXiv:2401.12631), Kumar et al. (arXiv:2207.04153) zu Probes als Konzept-Proxies.
- **Grokking:** Power et al. (arXiv:2201.02177), Nanda et al. (arXiv:2301.05217), Gromov (arXiv:2301.02679), „Clock and the Pizza“ (arXiv:2306.17844), Varma et al. (arXiv:2309.02390), Kumar et al. (arXiv:2310.06110): mehrere Algorithmen, Seed-Varianz, Daten-/Curriculum-Abhängigkeit.
- **Topologie/Morse:** Naitzat, Zhitnikov, Lim (arXiv:2004.06093) Betti-Zerfall mit Tiefe; Malhotra et al. (arXiv:2606.19542) Persistenz der Aktivierungsdynamik beim Alignment; Fay et al. (arXiv:2505.20435)adversariale topologische Kompression; Grigsby, Lindsey, Masden (arXiv:2204.06062) PL-Morse für ReLU; Brooks & Masden (arXiv:2412.18005) relativ perfekte diskrete Morse-Felder; Wang & Ponce (arXiv:2212.13285) Level-Set-Analyse von Tuning-Landschaften; Basener (arXiv:2208.12562) Index-Theorie/Homologie; Ansuini et al. (arXiv:1905.12784) Intrinsic Dimension; Facco et al. (arXiv:1803.06992) TwoNN; Razzhigaev et al. (arXiv:2311.05928) Anisotropie/ID; Hosseini & Fedorenko (arXiv:2311.04930) Trajektorien-Geradheit; Belrose et al. (arXiv:2303.08112) Tuned Lens.
- **Finetuning/Diff:** PEFT/LoRA (Hu et al. 2021, arXiv:2106.09685; PEFT 0.22), Crosscoders (Anthropic Transformer Circuits Note 2024; BatchTopK-Kritik arXiv:2504.02922), Task Arithmetic (arXiv:2212.04089), Git Re-Basin (arXiv:2209.04836), CKA, Modell-Stitching (arXiv:2106.07682), Fine-tuning-Drift (z. B. arXiv:2402.14811, 2606.19542, 2610.14921). Ein direkter PRH-Finetuning-Befund in Huh et al. 2024 ist negativ (CLIP-Alignment sinkt nach ImageNet-Finetuning).

### Philosophische Einordnung (struktureller Realismus)
- **PRH ist nicht Platons Ideenlehre.** Huh et al. meinen mit „platonic representation“ einen gemeinsamen statistischen Weltmodell-Endpunkt; die Verbindung zu Platons Höhlengleichnis ist lose und in der Arbeit selbst als unsicher markiert.
- **Epistemischer Strukturalismus** (Worrall 1989): Was sich über Theoriewechsel hinweg erhält, ist Struktur/Relation, nicht intrinsische Natur. **Ontischer Strukturalismus** (Ladyman 1998) macht Relationen ontologisch primär — das ist eine metaphysische These, keine ML-Evidenz. **Newman-Problem (1928):** Reine Form/Isomorphie ist zu schwach, um etwas zu identifizieren; Struktur muss durch kausale/nomologische/messtechnische Anker gestützt werden.
- **Gauge & Identifizierbarkeit:** Interne Koordinaten sind willkürlich; nur gauge-invariante relationale Invarianten sind vergleichbar. Latentvariable Identifizierbarkeit braucht Auxiliarinformation (Khemakhem et al., arXiv:1907.04809); unüberwachte Disentanglement ist ohne Induktionsbias nicht identifizierbar (Locatello et al., arXiv:1811.12359); diskriminative Repräsentationen sind bis auf lineare Transformation identifizierbar (Roeder et al., arXiv:2007.00810).
- **Konvergenz als Evidenz?** Konvergenz kann durch geteilte Internetdaten, Sprache, Tokenizer, Architektur, Trainingsziele, Benchmarks, Breite/Tiefe, Hardware/Seeds entstehen. Sie stützt gemeinsame Struktur, beweist aber keine mind-unabhängige Realität. Unterbestimmung und pessimistische Meta-Induktion mahnen zur Vorsicht.
- **Ehrliche Rahmung:** „Struktureller Realismus über domänenspezifische relationale Rekonstruktion“ — nicht „Beweis der platonischen Formen“ und nicht „Zugang zum Ding an sich“. Ein endliches Set modellinterner Tests kann letzteres nicht etablieren.

## Evidenzstufen (Claim Matrix)

| Stufe | Was getestet wird | Methode hier | Was es lizenziert | Was es NICHT lizenziert |
|---|---|---|---|---|
| E1 | Dekodierbarkeit | Ridge-Probes, held-out | Variable ist linear (oder nicht) auslesbar | Kausalität, Mechanismus, Weltmodell |
| E2 | Kausale Nutzung | Activation Patching/Interchange | Information wird für Verhalten genutzt (an Ort/Position) | Spezifische Variable ohne Subspace/Random-Controls |
| E3 | Strukturerhaltung | Transitions-/Rollout-/Gruppen-/Operator-Tests | Approx. Homomorphismus auf Testverteilung | Gültigkeit außerhalb der Verteilung; Einzigkeit |
| E4 | Invarianz | CKA/Procrustes/lineare Übersetzung über Modelle/Seeds | Geteilte Relation (gauge-invariant) | Beweis von Realismus (Daten/Architektur-Konfund) |
| E5 | OOD/Kausal-Rollout | längere/linker-Kontexte, Counterfactuals | Generalisierung/Prädiktion | Vollständigkeit, MDP-Modell |
| E6 | Kompression/Identifikabilität | MDL, minimal sufficient, Interventional-Suffizienz | Sparsamkeit/Identifizierbarkeit unter Annahmen | Eindeutigkeit ohne Annahmen |
| E7 | Skalierung/Konvergenz | PRH-Metriken über Größe/Modalität | Trend zur Konvergenz | Kausale/mechanistische Erklärung |
| E8 | Messanker | physische Koordinaten/Zeit, externe Daten | Semantische Karte mit Weltbezug | Dynamisches Weltmodell, „Ding an sich“ |

**Merksatz:** E1+E3+E2+E4+E5 zusammen sind starke Evidenz für *strukturelle Rekonstruktion in einer Domäne*. Keine Kombination beweist Platonische Formen oder mind-unabhängige Realität.

## Grenzen dieses Skripts

- Keine SAEs/Transcoder/Crosscoders, keine Attention-Head-/Circuit-Analyse, keine DAS-Optimierung, kein path patching, keine automatische Permutations-Null-Kalibrierung (bitte im Vergleich-Tab manuell über Seeds/Shuffles ergänzen).
- Topologie/Morse sind beschreibend/explorativ; keine Konfidenzintervalle über Subsamples, keine Persistenz-Wasserstein-Distanzen zwischen Layern, keine 2-Komplex-Lower-Star-Filtration.
- HF-LoRA ist ein minimaler Trainer (kein Eval-Split, keine Scheduler, keine Gradient Accumulation); für belastbare Finetune-Experimente mehr Schritte/Daten und Kontrollen nötig.
- Geo/Time/Anchors sind kleine, fest eingebaute Listen (45/52/64 Einträge); Ergebnisse sind stark template- und modellabhängig. Keine Garantie, dass ein Modell die Fakten kennt.
- Probe-Metriken für `othello4` sind per-Zelle + Seite; das ist keine volle nichtlineare Zustandsdarstellung. 8×8 ist möglich (`params size=8` derzeit nicht in der UI freigeschaltet; Code unterstützt es über `dataset_spec`/`build_world_items`), aber CPU-teuer.
- Keine automatische Multi-Seed-/Breiten-Kontrolle; die GUI ist ein Explorationswerkzeug, kein Preregistrierungs-System.
- Netzwerk nötig für HF-Downloads; Hugging-Face-Modelle können lizenziert/gegated sein.

## Wichtigste Quellen (verifiziert)

1. Huh, Cheung, Wang, Isola (2024). The Platonic Representation Hypothesis. arXiv:2405.07987.
2. Gröger et al. (2026). Revisiting the Platonic Representation Hypothesis: An Aristotelian View. arXiv:2602.14486.
3. Herbst et al. (2026). Where Does Alignment Emerge and What Does It Mean? arXiv:2611.12869.
4. Litman & Sejnowski (2026). All Strong Chess AIs Are Alike. arXiv:2612.09309.
5. Li et al. (2026). Platonic Representation Hypothesis on World Models. arXiv:2608.23720.
6. Balestriero & LeCun (2026). Proving and Improving PRH with JEPAs. arXiv:2610.39302.
7. Li et al. (2023). Emergent World Representations (OthelloGPT). arXiv:2210.13382.
8. Nanda, Lee, Wattenberg (2023). Emergent Linear Representations in World Models. arXiv:2309.00941.
9. Karvonen et al. (2024/2025). Measuring Progress in Dictionary Learning with Board Game Models. arXiv:2408.00113.
10. Vafa et al. (2024). Evaluating the World Model Implicit in a Generative Model. arXiv:2406.03689.
11. Gurnee & Tegmark (2023). Language Models Represent Space and Time. arXiv:2310.02207.
12. Marks & Tegmark (2023). The Geometry of Truth. arXiv:2310.06824.
13. Park, Choe, Veitch (2023). The Linear Representation Hypothesis and the Geometry of LLMs. arXiv:2311.03658.
14. Geiger et al. (2023). Causal Abstraction: A Theoretical Foundation for Mechanistic Interpretability. arXiv:2301.04709.
15. Geiger et al. (2023). Finding Alignments Between Interpretable Causal Variables and Distributed Neural Representations (DAS). arXiv:2303.02536.
16. Zhang & Nanda (2023). Towards Best Practices of Activation Patching. arXiv:2309.16042.
17. Kornblith et al. (2019). Similarity of Neural Network Representations Revisited (CKA). arXiv:1905.00414.
18. Lenc & Vedaldi (2015). Understanding Image Representations by Measuring Their Equivariance and Equivalence. arXiv:1411.5908.
19. Bansal et al. (2021). Revisiting Model Stitching. arXiv:2106.07682.
20. Hewitt & Liang (2019). Designing and Interpreting Probes with Control Tasks. arXiv:1909.03368.
21. Voita & Titov (2020). Information-Theoretic Probing with Minimum Description Length. arXiv:2003.12298.
22. Belinkov (2022). Probing Classifiers: Promises, Shortcomings, and Advances. Computational Linguistics.
23. Bolukbasi et al. (2021). An Interpretability Illusion for BERT. arXiv:2104.07143.
24. Makelov et al. (2023). Is Localizing Features with Subspace Patches Faithful? arXiv:2311.17030.
25. Naitzat, Zhitnikov, Lim (2020). Topology of Deep Neural Networks. arXiv:2004.06093.
26. Malhotra et al. (2026). Tracking Representation Dynamics in LLMs with Persistent Homology. arXiv:2606.19542.
27. Fay et al. (2025). The Shape of Adversarial Influence. arXiv:2505.20435.
28. Grigsby, Lindsey, Masden (2022). Local and Global Topological Complexity Measures of ReLU Neural Network Functions. arXiv:2204.06062.
29. Brooks & Masden (2024). Relatively Perfect Discrete Morse Gradient Vector Fields of ReLU Neural Networks. arXiv:2412.18005.
30. Basener (2022). Understanding Deep Learning using Topological Dynamical Systems, Index Theory, and Homology. arXiv:2208.12562.
31. Ansuini et al. (2019). The Intrinsic Dimension of Data Representations. arXiv:1905.12784.
32. Facco et al. (2017). Estimating the Intrinsic Dimension of Datasets. arXiv:1803.06992.
33. Nanda et al. (2023). Progress Measures for Grokking via Mechanistic Interpretability. arXiv:2301.05217.
34. Gromov (2023). Grokking Modular Arithmetic. arXiv:2301.02679.
35. Zhong et al. (2023). The Clock and the Pizza. arXiv:2306.17844.
36. Keurti et al. (2022). Homomorphism AutoEncoder. arXiv:2207.12067.
37. Locatello et al. (2019). Challenging Common Assumptions in the Unsupervised Learning of Disentangled Representations. arXiv:1811.12359.
38. Khemakhem et al. (2020). Variational Autoencoders and Nonlinear ICA. arXiv:1907.04809.
39. Roeder, Metz, Kingma (2021). On Linear Identifiability of Learned Representations. arXiv:2007.00810.
40. Elhage et al. (2022). Toy Models of Superposition. arXiv:2209.10652.
41. Olsson et al. (2022). In-context Learning and Induction Heads. arXiv:2209.11895.
42. Hu et al. (2021). LoRA: Low-Rank Adaptation of Large Language Models. arXiv:2106.09685.
43. Worrall (1989). Structural Realism: The Best of Both Worlds? Dialectica.
44. Ladyman (1998). What is Structural Realism? Studies in History and Philosophy of Science.
45. Newman (1928). Mr. Russell's Causal Theory of Perception. Mind.
"""


INSPECT_EXAMPLES = {
    "English (HF)": "The city of Paris is located at coordinates",
    "cyclic (Tiny)": "0 1 2 3 4 5 6 7 8 9",
    "grid (Tiny)": "start u r d l u r d l u r d",
    "points3d (Tiny)": "1 2 2 2 2 2 2 1 2 2 0 2",
    "modadd (Tiny)": "3 4 = 0",
    "othello4 (Tiny)": "b1 a2 d3 c4 b1 a2 d3",
}

TASK_TO_EXAMPLE = {"cyclic": "cyclic (Tiny)", "grid": "grid (Tiny)", "points3d": "points3d (Tiny)", "modadd": "modadd (Tiny)", "othello4": "othello4 (Tiny)"}


def ensure_demo_model() -> str | None:
    if os.environ.get("PLATO_NO_AUTOSEED", "0") == "1":
        return None
    if list_local_runs():
        return None
    try:
        print("[Plato Probe] Trainiere Demo-Modell demo_grid (grid, 350 Steps) ...", flush=True)
        spec, _, _ = create_tiny_run("grid", steps=350, seed=11, run_name="demo_grid")
        print(f"[Plato Probe] Demo-Modell bereit: {spec}", flush=True)
        return spec
    except Exception as e:
        print(f"[Plato Probe] Demo-Modell konnte nicht trainiert werden: {e}", flush=True)
        return None


def build_ui():
    import gradio as gr
    import plotly.graph_objects as go
    from plotly.subplots import make_subplots
    import pandas as pd

    specs = list_model_specs()
    local_specs = [s for s in specs if s.startswith("local:")]
    hf_specs = [s for s in specs if s.startswith("hf:")]
    default_any = specs[0] if specs else None
    default_local = local_specs[0] if local_specs else default_any
    default_hf = next((s for s in hf_specs if s.endswith("distilgpt2")), hf_specs[0] if hf_specs else default_any)
    lower_specs = [s for s in specs if s != default_local]
    second_spec = lower_specs[0] if lower_specs else default_any

    ex_default = "English (HF)"
    inspect_text_default = INSPECT_EXAMPLES[ex_default]
    default_world_dataset = "grid"
    if default_local and default_local.startswith("local:"):
        meta = _read_meta(runs_dir() / default_local.split(":", 1)[1]) or {}
        if meta.get("kind") == "tiny" and meta.get("task") in TASK_TO_EXAMPLE:
            ex_default = TASK_TO_EXAMPLE[meta["task"]]
            inspect_text_default = INSPECT_EXAMPLES[ex_default]
        if meta.get("task") in WORLD_DATASETS:
            default_world_dataset = meta["task"]

    MODEL_DROPDOWNS: list[Any] = []

    def _updates_for(value: str | None = None):
        ch = list_model_specs()
        val = value if value in ch else (ch[0] if ch else None)
        return [gr.update(choices=ch, value=val) for _ in MODEL_DROPDOWNS]

    with gr.Blocks(title=APP_TITLE, analytics_enabled=False) as demo:
        gr.Markdown("# Plato Probe\n**Mechanistische Interpretierbarkeit von Weltmodellen:** kleine Modelle trainieren, Layer inspizieren, lineare Probes, approximative Homomorphismen, kausales Activation Patching, Persistenz/Morse, Finetune-Diff und Modellvergleich. Kein Beweis von Platonismus — ein prüfbarer Workbench für strukturelle Rekonstruktion. Siehe Tab *Hilfe & Literatur*.")

        with gr.Tab("1 · Modelle & Training"):
            gr.Markdown("### Modell laden / prüfen\nSpecs: `local:<run>` (Checkpoints in `plato_runs/`) oder `hf:<HuggingFace-ID>`. Eigene HF-ID kann direkt eingetragen werden.")
            with gr.Row():
                mdl_load = gr.Dropdown(choices=specs, value=default_any, label="Modell-Spec", allow_custom_value=True)
                mdl_custom = gr.Textbox(label="Oder HF-ID / lokaler Name", placeholder="z. B. HuggingFaceTB/SmolLM2-135M")
                btn_load = gr.Button("Laden / Prüfen", variant="primary")
            mdl_info = gr.Markdown()
            btn_refresh = gr.Button("Modellliste aktualisieren")

            with gr.Accordion("Neues Tiny-Modell trainieren (CPU-freundlich)", open=True):
                gr.Markdown("Trainiert einen kleinen GPT von Grund auf auf einer synthetischen Welt und speichert ihn als lokalen Run. Empfohlene Steps: `cyclic` 300 · `grid` 600 · `points3d` 1000 · `modadd` 2000 · `othello4` 1000. Laufzeit auf CPU ca. 10 s–2 min.")
                with gr.Row():
                    train_task = gr.Dropdown(choices=SYNTH_TASKS, value="grid", label="Welt / Aufgabe")
                    train_steps = gr.Number(value=600, precision=0, label="Trainingssteps")
                    train_seed = gr.Number(value=42, precision=0, label="Seed")
                    btn_train = gr.Button("Trainieren & speichern", variant="primary")
                train_info = gr.Markdown()
                train_plot = gr.Plot()

            with gr.Accordion("Lokales Tiny-Modell weitertrainieren / finetunen", open=False):
                gr.Markdown("Trainiert ein bestehendes Tiny-Modell auf derselben Welt mit neuen Daten weiter und speichert einen neuen Snapshot (`_ft_...`). Der alte Checkpoint bleibt unverändert — gut für Vorher/Nachher-Diffs im Vergleich-Tab.")
                with gr.Row():
                    ft_local = gr.Dropdown(choices=specs, value=default_local, label="Lokales Tiny-Modell", allow_custom_value=True)
                    ft_steps = gr.Number(value=300, precision=0, label="Zusätzliche Steps")
                    ft_lr = gr.Number(value=1e-3, label="Lernrate", precision=6)
                    ft_seed = gr.Number(value=43, precision=0, label="Seed")
                    btn_ft = gr.Button("Weitertrainieren")
                ft_info = gr.Markdown()
                ft_plot = gr.Plot()

            with gr.Accordion("HF-Modell mit LoRA finetunen", open=False):
                gr.Markdown("Minimaler Trainer ohne Eval-Split (PEFT LoRA). Auf CPU bei GPT-2 124M langsam; für einen schnellen Funktionstest `hf-internal-testing/tiny-random-gpt2` oder ein kleines Modell wählen, wenige Steps. Adapter + `meta.json` werden als `local:<name>` gespeichert.")
                with gr.Row():
                    ft_hf = gr.Dropdown(choices=specs, value=default_hf, label="HF-Basis", allow_custom_value=True)
                    ft_hf_custom = gr.Textbox(label="Oder eigene HF-ID", placeholder="z. B. HuggingFaceTB/SmolLM2-135M")
                ft_text = gr.Textbox(value=LORA_TEXT, lines=4, label="Finetune-Text")
                with gr.Row():
                    ft_hf_steps = gr.Number(value=12, precision=0, label="Steps")
                    ft_hf_lr = gr.Number(value=1e-4, label="Lernrate", precision=6)
                    ft_hf_r = gr.Number(value=4, precision=0, label="LoRA r")
                    ft_hf_maxlen = gr.Number(value=64, precision=0, label="Max. Tokens pro Chunk")
                    ft_hf_seed = gr.Number(value=42, precision=0, label="Seed")
                    btn_lora = gr.Button("LoRA-Finetune starten")
                lora_info = gr.Markdown()
                lora_plot = gr.Plot()

        with gr.Tab("2 · Layer-Inspektion"):
            gr.Markdown("Kontext durch das Modell schicken und **pro Residual-Layer** inspizieren: PCA der Token-Aktivierungen, Token×Layer-Heatmap (globale PC1), Layer-Trajektorie eines Tokens, Logit-Lens (Wahrscheinlichkeit des echten Folge-Tokens) und Top-1-Tabelle. Für Tiny-Modelle Tokens mit Leerzeichen trennen; Beispiele über das Dropdown.")
            with gr.Row():
                inspect_model = gr.Dropdown(choices=specs, value=default_local, label="Modell", allow_custom_value=True)
                inspect_example = gr.Dropdown(choices=list(INSPECT_EXAMPLES.keys()), value=ex_default, label="Beispiel-Kontext")
                btn_example = gr.Button("Beispiel setzen")
            inspect_text = gr.Textbox(value=inspect_text_default, lines=2, label="Kontext (Tokens/Text)")
            with gr.Row():
                inspect_layer = gr.Number(value=-1, precision=0, label="Layer (-1 = letzter)")
                inspect_token = gr.Number(value=-1, precision=0, label="Token-Index für Trajektorie (-1 = letzter)")
                inspect_dims = gr.Dropdown(choices=[2, 3], value=2, label="PCA-Dimension")
                btn_inspect = gr.Button("Kontext analysieren", variant="primary")
            inspect_info = gr.Markdown()
            with gr.Row():
                inspect_pca = gr.Plot(label="PCA der Token-Aktivierungen (gewählter Layer)")
                inspect_heat = gr.Plot(label="Globale PC1-Projektion: Token × Layer")
            with gr.Row():
                inspect_traj = gr.Plot(label="Layer-Trajektorie eines Tokens")
                inspect_lens = gr.Plot(label="Logit Lens: p(ehres Folge-Token)")
            inspect_table = gr.Dataframe(label="Logit Lens am letzten Token (Top-1-Vorhersage)", interactive=False, wrap=True)

        with gr.Tab("3 · Welt & Homomorphismen"):
            gr.Markdown("Lineare Probes pro Layer, PCA gefärbt nach Weltvariable, Transitions-/Gruppen-/Rollout-Konsistenz und Kausal-Patching. Die Ground Truth kommt aus der gewählten synthetischen Welt bzw. bei `geo`/`time`/`anchors` aus eingebauten Listen. **E1 (dekodierbar) ist nicht E3 (Struktur) und nicht E2 (kausal).**")
            with gr.Row():
                world_model = gr.Dropdown(choices=specs, value=default_local, label="Modell", allow_custom_value=True)
                world_dataset = gr.Dropdown(choices=WORLD_DATASETS, value=default_world_dataset, label="Welt / Datensatz")
                world_nitems = gr.Number(value=48, precision=0, label="Anzahl Items (synthetisch)")
                world_seed = gr.Number(value=7, precision=0, label="Datensatz-Seed")
            with gr.Row():
                world_lam = gr.Slider(0.01, 100.0, value=1.0, step=0.1, label="Ridge-Regularisierung λ")
                world_layer = gr.Number(value=-1, precision=0, label="Layer (-1 = bester nach Probe-Metrik)")
                world_dims = gr.Dropdown(choices=[2, 3], value=2, label="PCA-Dimension")
                btn_world = gr.Button("Welt analysieren", variant="primary")
                btn_causal = gr.Button("Kausal-Test (Activation Patching)")
            world_info = gr.Markdown()
            with gr.Row():
                world_probe_plot = gr.Plot(label="Probe-Metriken pro Layer")
                world_pca_plot = gr.Plot(label="PCA der Hidden States (Welt-Färbung)")
            world_hom_plot = gr.Plot(label="Homomorphismus-Diagnostik / Welt-Dekodierung")
            world_json = gr.JSON(label="Report (JSON)", open=False)
            gr.Markdown("### Kausaler Activation-Patching-Test\nSucht zwei Kontexte mit unterschiedlicher Top-1-Vorhersage und patcht schichtweise die Residual-Aktivierung der Quelle in das Ziel. Recovery ≈ 1 heißt: Vorhersage kippt zur Quelle; ≈ 0 heißt: kein Effekt.")
            causal_info = gr.Markdown()
            causal_plot = gr.Plot(label="Recovery pro Layer")
            causal_json = gr.JSON(label="Patching-Report (JSON)", open=False)

        with gr.Tab("4 · Topologie & Morse"):
            gr.Markdown("**Explorativ.** Persistente Homologie (Rips H0/H1), Betti-Kurven, Persistenzdiagramm, Merge-Barcode einer Skalarfunktion, Graph-Lower-Star-Morse (lokale Minima/Maxima, Merge-Sättel) und Geometrie (TwoNN, MLE, Participation Ratio, Effective/Stable Rank, Anisotropie) pro Layer. Ergebnisse hängen von Stichprobe, Metrik, Normalisierung, k und Layer ab.")
            with gr.Row():
                topo_model = gr.Dropdown(choices=specs, value=default_local, label="Modell", allow_custom_value=True)
                topo_dataset = gr.Dropdown(choices=WORLD_DATASETS, value=default_world_dataset, label="Welt / Datensatz")
                topo_nitems = gr.Number(value=48, precision=0, label="Anzahl Items (synthetisch)")
                topo_seed = gr.Number(value=7, precision=0, label="Datensatz-Seed")
            with gr.Row():
                topo_layer = gr.Number(value=-1, precision=0, label="Layer (-1 = letzter)")
                topo_points = gr.Number(value=160, precision=0, label="Max. Punkte (Subsample)")
                topo_k = gr.Number(value=12, precision=0, label="kNN k")
                topo_norm = gr.Checkbox(value=False, label="L2-normalisieren (zentriert)")
            with gr.Row():
                topo_fn = gr.Dropdown(choices=["pc1", "norm", "density", "entropy", "probe"], value="pc1", label="Morse-Skalarfunktion")
                topo_dims = gr.Dropdown(choices=[2, 3], value=2, label="PCA-Dimension")
                btn_topo = gr.Button("Topologie analysieren", variant="primary")
            topo_info = gr.Markdown()
            topo_table = gr.Dataframe(label="Layerweise Geometrie-/Topologie-/Morse-Tabelle", interactive=False, wrap=True)
            topo_detail_plot = gr.Plot(label="Detail: PCA/Morse, Persistenz, Betti, Merge-Barcode")
            topo_layers_plot = gr.Plot(label="Layerweiser Verlauf")
            topo_json = gr.JSON(label="Topologie-Report (JSON)", open=False)

            gr.Markdown("### Layer-Trajektorie eines Tokens (Morse-explorativ)\nSkalarfunktion entlang der Residual-Trajektorie eines Tokens über die Layer: lokale Minima/Maxima, Merge-Bars auf dem Pfadgraphen, Schritt-Winkel (Krümmung) und PCA-Pfad.")
            with gr.Row():
                traj_model = gr.Dropdown(choices=specs, value=default_local, label="Modell", allow_custom_value=True)
                traj_fn = gr.Dropdown(choices=["norm", "pc1", "entropy"], value="norm", label="Skalarfunktion")
                traj_token = gr.Number(value=-1, precision=0, label="Token-Index (-1 = letzter)")
                traj_dims = gr.Dropdown(choices=[2, 3], value=2, label="PCA-Dimension")
                btn_traj = gr.Button("Trajektorie analysieren", variant="primary")
            traj_text = gr.Textbox(value=inspect_text_default, lines=2, label="Kontext (Tokens/Text)")
            traj_info = gr.Markdown()
            traj_plot = gr.Plot(label="Morse-Skalar & PCA-Trajektorie")
            traj_json = gr.JSON(label="Trajektorien-Report (JSON)", open=False)

        with gr.Tab("5 · Vergleich & Finetune-Diff"):
            gr.Markdown("Zwei Modelle auf demselben Datensatz: Probe-Kurven, Layer×Layer-CKA-Matrix, lineare Übersetzung (held-out), PCA nebeneinander, Gewichts-Delta (Tiny-Snapshots) und LoRA-Statistik. **Achtung:** CKA ist keine Kausalität; Layer-Maxima sind Selektionsbias; kleine n und große d machen lineare Übersetzung instabil.")
            with gr.Row():
                cmp_a = gr.Dropdown(choices=specs, value=default_local, label="Modell A (z. B. vor Finetune)", allow_custom_value=True)
                cmp_b = gr.Dropdown(choices=specs, value=(default_hf if default_hf and default_hf != default_local else (second_spec or default_any)), label="Modell B (z. B. nach Finetune)", allow_custom_value=True)
                cmp_dataset = gr.Dropdown(choices=WORLD_DATASETS, value=default_world_dataset, label="Welt / Datensatz")
            with gr.Row():
                cmp_nitems = gr.Number(value=48, precision=0, label="Anzahl Items (synthetisch)")
                cmp_seed = gr.Number(value=7, precision=0, label="Seed")
                cmp_lam = gr.Slider(0.01, 100.0, value=1.0, step=0.1, label="Ridge λ")
                cmp_dims = gr.Dropdown(choices=[2, 3], value=2, label="PCA-Dimension")
                btn_compare = gr.Button("Vergleichen", variant="primary")
            cmp_info = gr.Markdown()
            with gr.Row():
                cmp_metrics_plot = gr.Plot(label="Probe-Metriken & CKA pro Layer")
                cmp_cka_plot = gr.Plot(label="CKA-Matrix A × B")
            cmp_pca_plot = gr.Plot(label="PCA A vs. B (bestes CKA-Paar)")
            cmp_json = gr.JSON(label="Vergleichs-Report (JSON)", open=False)

        with gr.Tab("6 · Hilfe & Literatur"):
            gr.Markdown(HELP_MD)

        MODEL_DROPDOWNS.extend([mdl_load, ft_local, ft_hf, inspect_model, world_model, topo_model, traj_model, cmp_a, cmp_b])

        def cb_load(spec, custom):
            try:
                s = _normalize_spec((custom or "").strip() if (custom or "").strip() else spec)
                ad = load_adapter(s)
                txt = md_model_summary(ad)
                if isinstance(ad, TinyAdapter):
                    txt += f"\n\n**Hinweis:** Tiny-Modell für Task `{ad.task}`; gültige Tokens: `{' '.join(ad.tokenizer.tokens[1:])}`"
                return txt
            except Exception as e:
                return short_err(e)

        def cb_refresh():
            return _updates_for(None)

        def cb_train_tiny(task, steps, seed):
            try:
                spec, hist, ad = create_tiny_run(str(task), steps=int(steps), seed=int(seed))
                status = f"### Tiny-Modell trainiert\n- **Spec:** `{spec}`\n- **Task:** `{task}` · **Steps:** {int(steps)} · **Seed:** {int(seed)} · **Dauer:** {hist.get('elapsed', 0):.1f}s\n- **Train loss (Ende):** {fmt_metric(np.mean(hist['train_losses'][-20:]) if hist['train_losses'] else float('nan'))}\n- **Val loss (Ende):** {fmt_metric(hist['val_losses'][-1] if hist.get('val_losses') else float('nan'))}\n\nDas neue Modell ist in den Modell-Dropdowns ausgewählt. Prüfe zuerst die Verhaltensqualität (z. B. Verlust, legale Züge), dann Probes."
                return [status, plot_loss_history(hist)] + _updates_for(spec)
            except Exception as e:
                return [short_err(e), None] + _updates_for(None)

        def cb_ft_tiny(spec, steps, lr, seed):
            try:
                s = _normalize_spec(spec)
                new_spec, hist, old_spec = finetune_tiny_run(s, int(steps), float(lr), int(seed))
                status = f"### Tiny-Modell weiter-trainiert\n- **Basis:** `{s}`\n- **Neuer Snapshot:** `{new_spec}`\n- **Zusätzliche Steps:** {int(steps)} · **LR:** {float(lr):g} · **Seed:** {int(seed)} · **Dauer:** {hist.get('elapsed', 0):.1f}s\n- **Val loss (Ende):** {fmt_metric(hist['val_losses'][-1] if hist.get('val_losses') else float('nan'))}\n\nVergleiche `{s}` (A) mit `{new_spec}` (B) im Tab *Vergleich & Finetune-Diff*."
                return [status, plot_loss_history(hist)] + _updates_for(new_spec)
            except Exception as e:
                return [short_err(e), None] + _updates_for(None)

        def cb_lora(base_spec, custom, text, steps, lr, r, maxlen, seed):
            try:
                raw = (custom or "").strip() if (custom or "").strip() else base_spec
                if not raw:
                    raise ValueError("Keine HF-Basis gewählt")
                raw = raw.strip()
                if raw.startswith("local:"):
                    meta = _read_meta(runs_dir() / raw.split(":", 1)[1]) or {}
                    if meta.get("kind") == "hf_lora" and meta.get("base_model"):
                        model_id = meta["base_model"]
                    else:
                        raise ValueError("LoRA-Finetune braucht eine HF-Basis (kein Tiny-Modell).")
                else:
                    model_id = raw.split(":", 1)[1] if raw.startswith("hf:") else raw
                new_spec, hist = finetune_hf(model_id, text or LORA_TEXT, steps=int(steps), lr=float(lr), r=int(r), max_len=int(maxlen), seed=int(seed))
                status = f"### LoRA-Finetune fertig\n- **Basis:** `{model_id}`\n- **Adapter-Run:** `{new_spec}`\n- **Steps:** {int(steps)} · **LR:** {float(lr):g} · **r:** {int(r)} · **max_len:** {int(maxlen)} · **Dauer:** {hist.get('elapsed', 0):.1f}s\n- **Train loss (Ende):** {fmt_metric(np.mean(hist['train_losses'][-5:]) if hist['train_losses'] else float('nan'))}\n\nVergleiche Basis (A) und Adapter (B) im Vergleich-Tab. **Kontrollen:** anderer Seed, geshuffelter Text, gleiche Steps ohne LoRA-Effekt; ein sinkender Loss allein ist kein Weltmodell-Beleg."
                return [status, plot_loss_history(hist)] + _updates_for(new_spec)
            except Exception as e:
                return [short_err(e), None] + _updates_for(None)

        def cb_example(key):
            return INSPECT_EXAMPLES.get(key, INSPECT_EXAMPLES["English (HF)"])

        def cb_inspect(model_spec, text, layer_in, token_in, dims_in):
            try:
                ad = load_adapter(model_spec)
                text = (text or "").strip()
                if not text:
                    raise ValueError("Bitte Kontext eingeben.")
                ids = ad.tokenize_text(text)
                if not ids:
                    raise ValueError("Text ergab keine Tokens.")
                warn = []
                if isinstance(ad, TinyAdapter) and len(ids) > int(ad.cfg["block_size"]):
                    raise ValueError(f"Text hat {len(ids)} Tokens; das Tiny-Modell hat block_size={ad.cfg['block_size']}. Bitte kürzen oder passendes Beispiel wählen.")
                if ad.kind == "hf" and len(ids) > 96:
                    ids = ids[:96]
                    warn.append("Kontext auf 96 Tokens gekürzt.")
                resid, logits, _ = capture_forward(ad, ids, need_logits=True)
                T = len(ids)
                stages = len(resid)
                D = int(resid[0].shape[1])
                toks = ad.display_tokens(ids)
                toks_short = [re.sub(r"\s+", "·", t) if t.strip() else "␣" for t in toks]
                li = int(layer_in)
                if li < 0:
                    li = stages - 1
                li = max(0, min(stages - 1, li))
                dims = 2 if int(dims_in) != 3 else 3
                Xl = np.stack([resid[li][t] for t in range(T)], axis=0)
                pc = pca_embed(Xl, dims)
                labels = [f"{i}:{toks_short[i]}" for i in range(T)]
                hover = [f"Token {i}: {toks[i]!r} (id {ids[i]})<br>Layer {li}" for i in range(T)]
                fig_pca = fig_pca_scatter(pc["scores"], np.arange(T), hover, continuous_color=True, title=f"PCA Layer {li} — EVR: {', '.join(f'{x:.2f}' for x in pc['ratios'])}", dims=dims, labels=labels, color_label="Token-Pos")
                Xcat = np.concatenate([resid[l] for l in range(stages)], axis=0)
                gpc = pca_embed(Xcat, 1)
                v = gpc["components"][0]
                mu = gpc["mean"][0]
                proj = np.stack([(resid[l] - mu) @ v for l in range(stages)], axis=0)
                fig_heat = go.Figure(go.Heatmap(x=list(range(stages)), y=labels, z=proj.T, colorscale="RdBu", zmid=0, colorbar=dict(title="PC1-Projektion"), hovertemplate="Layer %{x}<br>%{y}<br>Wert %{z:.3f}<extra></extra>"))
                fig_heat.update_layout(template="plotly_white", height=max(300, min(760, 20 * T + 120)), title=f"Globale PC1-Projektion (EVR1 global = {gpc['ratios'][0]:.2f})", xaxis_title="Residual-Layer", yaxis=dict(title="Token", autorange="reversed"), margin=dict(l=120, r=20, t=55, b=40))
                ti = int(token_in)
                if ti < 0:
                    ti = T + ti
                if not (0 <= ti < T):
                    raise ValueError(f"token_index {int(token_in)} außerhalb von 0..{T-1}")
                path = np.stack([resid[l][ti] for l in range(stages)], axis=0)
                tpc = pca_embed(path, max(2, dims))
                tsc = tpc["scores"]
                if tsc.shape[1] < 2:
                    tsc = np.pad(tsc, ((0, 0), (0, 2 - tsc.shape[1])))
                if dims == 3 and tsc.shape[1] >= 3:
                    fig_traj = go.Figure(go.Scatter3d(x=tsc[:, 0], y=tsc[:, 1], z=tsc[:, 2], mode="lines+markers+text", text=[str(i) for i in range(stages)], textposition="top center", marker=dict(size=5, color=np.arange(stages), colorscale="Turbo", showscale=False), line=dict(color="#94a3b8", width=3), hovertext=[f"Layer {i}" for i in range(stages)], hoverinfo="text"))
                    fig_traj.update_layout(scene=dict(xaxis_title="PC1", yaxis_title="PC2", zaxis_title="PC3"))
                else:
                    fig_traj = go.Figure(go.Scatter(x=tsc[:, 0], y=tsc[:, 1], mode="lines+markers+text", text=[str(i) for i in range(stages)], textposition="top center", marker=dict(size=8, color=np.arange(stages), colorscale="Turbo", showscale=False), line=dict(color="#94a3b8", width=2), hovertext=[f"Layer {i}" for i in range(stages)], hoverinfo="text+name"))
                    fig_traj.update_xaxes(title_text="PC1")
                    fig_traj.update_yaxes(title_text="PC2")
                fig_traj.update_layout(template="plotly_white", height=420, title=f"Layer-Trajektorie Token {ti}: {toks[ti]!r}", margin=dict(l=45, r=20, t=55, b=40))
                ll = logit_lens_stats(ad, resid, ids)
                if T >= 2:
                    ylab = [f"{i}:{toks_short[i]}→{toks_short[i+1]}" for i in range(T - 1)]
                    fig_lens = go.Figure(go.Heatmap(x=list(range(stages)), y=ylab, z=ll["probs"].T, colorscale="Viridis", zmin=0, zmax=1, colorbar=dict(title="p(wahr)"), hovertemplate="Layer %{x}<br>%{y}<br>p=%{z:.3f}<extra></extra>"))
                    fig_lens.update_layout(template="plotly_white", height=max(300, min(760, 20 * T + 120)), title="Logit Lens: Wahrscheinlichkeit des echten Folge-Tokens", xaxis_title="Residual-Layer", yaxis=dict(title="Position: Token → nächstes Token", autorange="reversed"), margin=dict(l=140, r=20, t=55, b=40))
                else:
                    fig_lens = go.Figure()
                    fig_lens.add_annotation(text="Kontext hat nur 1 Token — keine Folge-Token-Position.", x=0.5, y=0.5, xref="paper", yref="paper", showarrow=False)
                    fig_lens.update_layout(template="plotly_white", height=350)
                rows = [{"Layer": l, "Top-1 Folgetoken": token_repr(ad, int(ll["top1"][l, T - 1])), "p(Top-1)": float(ll["top1_prob"][l, T - 1]), "Entropie": float(ll["entropy"][l, T - 1])} for l in range(stages)]
                df = pd.DataFrame(rows)
                for c in ("p(Top-1)", "Entropie"):
                    if c in df.columns:
                        df[c] = df[c].astype(float).round(4)
                info = [md_model_summary(ad), "", f"**Kontext:** {T} Tokens · {stages} Residual-Stages · d_model = {D} · Layer = {li}" + (f" · **Hinweis:** {'; '.join(warn)}" if warn else ""), "", f"**Tokens (Modell-IDs):** `{ids}`", "", f"**Token-Strings:** `{toks}`", "", "**Lesart:** Die Heatmap zeigt eine *globale* PC1-Richtung (über alle Layer/Tokens) — Kovarianz kann Layer-Effekte mischen. Die Layer-Trajektorie ist ein explorativer Pfad im Aktivierungsraum, kein kausaler Mechanismus. Logit-Lens wendet die finale Norm + Unembedding auf jede Zwischenschicht an (Tuned-Lens ist eine trainierte Verbesserung, hier nicht implementiert)."]
                return "\n".join(info), fig_pca, fig_heat, fig_traj, fig_lens, df
            except Exception as e:
                return short_err(e), None, None, None, None, None

        def cb_world(model_spec, dataset, n_items, seed, lam, layer_in, dims_in):
            try:
                ad = load_adapter(model_spec)
                prepared, probes = get_analysis(ad, str(dataset), {}, n_items=int(n_items), seed=int(seed), lam=float(lam))
                cont = bool(prepared.meta.get("continuous"))
                li = int(layer_in)
                if li < 0:
                    li = max(range(len(probes)), key=lambda i: primary_metric(probes[i], cont))
                li = max(0, min(prepared.stages - 1, li))
                report, details = homomorphism_report(ad, prepared, probes, li, lam=float(lam))
                fig_probe = fig_probe_curves(probes, cont, title=f"Probe-Metriken — {prepared.dataset}")
                dims = 3 if int(dims_in) == 3 else 2
                X = prepared.X[li]
                pc = pca_embed(X, dims)
                hover = hover_for_samples(prepared)
                colors = prepared.primary if cont else prepared.primary.astype(int)
                fig_pca = fig_pca_scatter(pc["scores"], colors, hover, continuous_color=cont, title=f"PCA Layer {li} — EVR: {', '.join(f'{x:.2f}' for x in pc['ratios'])}", dims=dims, labels=None, color_label=prepared.meta.get("primary_var") or "Weltwert")
                if prepared.dataset in ("geo", "time", "points3d"):
                    fig_hom = fig_world_scatter(prepared, details, report)
                else:
                    fig_hom = fig_hom_bar(report)
                summary = render_world_summary(ad, prepared, probes, li, report)
                return summary, fig_probe, fig_pca, fig_hom, safe_json(report)
            except Exception as e:
                return short_err(e), None, None, None, {}

        def cb_causal(model_spec, dataset, n_items, seed, lam):
            try:
                ad = load_adapter(model_spec)
                prepared = get_prepared(ad, str(dataset), {}, n_items=int(n_items), seed=int(seed))
                report, details = run_causal_patch(ad, prepared)
                return render_causal_summary(report), fig_causal(report), safe_json(report)
            except Exception as e:
                return short_err(e), None, {}

        def cb_topology(model_spec, dataset, n_items, seed, layer_in, points, k, norm, fn, dims_in):
            try:
                ad = load_adapter(model_spec)
                prepared, _ = get_analysis(ad, str(dataset), {}, n_items=int(n_items), seed=int(seed), lam=1.0)
                li = int(layer_in)
                if li < 0:
                    li = prepared.stages - 1
                li = max(0, min(prepared.stages - 1, li))
                mp = max(20, min(400, int(points)))
                kk = max(2, int(k))
                detail = topology_detail(prepared, li, k=kk, max_points=mp, normalize=bool(norm), morse_fn=str(fn), seed=int(seed))
                table = topology_layer_table(prepared, k=kk, max_points=mp, normalize=bool(norm), morse_fn=str(fn), seed=int(seed))
                df = pd.DataFrame(table)
                for c in df.select_dtypes(include=[np.number]).columns:
                    df[c] = df[c].astype(float).round(4)
                summary = render_topology_summary(prepared, detail, table)
                fig_detail = fig_topology_detail(detail, prepared, li, dims=3 if int(dims_in) == 3 else 2)
                fig_layers = fig_layer_topology(table)
                return summary, df, fig_detail, fig_layers, safe_json(dict(features=detail["features"], table=table))
            except Exception as e:
                return short_err(e), None, None, None, {}

        def cb_trajectory(model_spec, text, token_in, fn, dims_in):
            try:
                ad = load_adapter(model_spec)
                text = (text or "").strip()
                if not text:
                    raise ValueError("Bitte Kontext eingeben.")
                report, details = morse_trajectory(ad, text, int(token_in), fn=str(fn))
                fig = fig_trajectory(details, report, dims=3 if int(dims_in) == 3 else 2)
                return render_trajectory_summary(report), fig, safe_json(report)
            except Exception as e:
                return short_err(e), None, {}

        def cb_compare(spec_a, spec_b, dataset, n_items, seed, lam, dims_in):
            try:
                ad_a = load_adapter(spec_a)
                ad_b = load_adapter(spec_b)
                report, details = compare_models(ad_a, ad_b, str(dataset), {}, n_items=int(n_items), seed=int(seed), lam=float(lam))
                fig_metrics = fig_compare_metrics(report)
                fig_cka = fig_compare_cka(details["cka"], (report["best_layer_a"], report["best_layer_b"]))
                fig_pca = fig_pca_side_by_side(details["prepared_a"], details["prepared_b"], details["best_a"], details["best_b"], str(spec_a), str(spec_b), dims=3 if int(dims_in) == 3 else 2)
                return render_compare_summary(report), fig_metrics, fig_cka, fig_pca, safe_json(report)
            except Exception as e:
                return short_err(e), None, None, None, {}

        btn_load.click(cb_load, inputs=[mdl_load, mdl_custom], outputs=[mdl_info])
        btn_refresh.click(cb_refresh, inputs=[], outputs=MODEL_DROPDOWNS)
        btn_train.click(cb_train_tiny, inputs=[train_task, train_steps, train_seed], outputs=[train_info, train_plot] + MODEL_DROPDOWNS)
        btn_ft.click(cb_ft_tiny, inputs=[ft_local, ft_steps, ft_lr, ft_seed], outputs=[ft_info, ft_plot] + MODEL_DROPDOWNS)
        btn_lora.click(cb_lora, inputs=[ft_hf, ft_hf_custom, ft_text, ft_hf_steps, ft_hf_lr, ft_hf_r, ft_hf_maxlen, ft_hf_seed], outputs=[lora_info, lora_plot] + MODEL_DROPDOWNS)
        btn_example.click(cb_example, inputs=[inspect_example], outputs=[inspect_text])
        btn_inspect.click(cb_inspect, inputs=[inspect_model, inspect_text, inspect_layer, inspect_token, inspect_dims], outputs=[inspect_info, inspect_pca, inspect_heat, inspect_traj, inspect_lens, inspect_table])
        btn_world.click(cb_world, inputs=[world_model, world_dataset, world_nitems, world_seed, world_lam, world_layer, world_dims], outputs=[world_info, world_probe_plot, world_pca_plot, world_hom_plot, world_json])
        btn_causal.click(cb_causal, inputs=[world_model, world_dataset, world_nitems, world_seed, world_lam], outputs=[causal_info, causal_plot, causal_json])
        btn_topo.click(cb_topology, inputs=[topo_model, topo_dataset, topo_nitems, topo_seed, topo_layer, topo_points, topo_k, topo_norm, topo_fn, topo_dims], outputs=[topo_info, topo_table, topo_detail_plot, topo_layers_plot, topo_json])
        btn_traj.click(cb_trajectory, inputs=[traj_model, traj_text, traj_token, traj_fn, traj_dims], outputs=[traj_info, traj_plot, traj_json])
        btn_compare.click(cb_compare, inputs=[cmp_a, cmp_b, cmp_dataset, cmp_nitems, cmp_seed, cmp_lam, cmp_dims], outputs=[cmp_info, cmp_metrics_plot, cmp_cka_plot, cmp_pca_plot, cmp_json])

    demo._plato_callbacks = dict(load=cb_load, refresh=cb_refresh, train_tiny=cb_train_tiny, ft_tiny=cb_ft_tiny, lora=cb_lora, example=cb_example, inspect=cb_inspect, world=cb_world, causal=cb_causal, topology=cb_topology, trajectory=cb_trajectory, compare=cb_compare)
    try:
        demo.queue(default_concurrency_limit=1)
    except Exception:
        pass
    return demo


def _clear_caches() -> None:
    _MODEL_CACHE.clear()
    PREPARED_CACHE.clear()
    ANALYSIS_CACHE.clear()
    gc.collect()
    clear_cuda()


def run_self_tests() -> bool:
    print("=== Plato Probe Self-Test ===", flush=True)
    old_runs = os.environ.get("PLATO_RUNS")
    old_auto = os.environ.get("PLATO_NO_AUTOSEED")
    tmp = tempfile.mkdtemp(prefix="plato_selftest_")
    os.environ["PLATO_RUNS"] = tmp
    os.environ["PLATO_NO_AUTOSEED"] = "1"
    torch.set_num_threads(max(1, min(8, os.cpu_count() or 2)))
    _clear_caches()
    results: list[tuple[str, bool]] = []

    def test(name: str, fn: Callable[[], None]) -> None:
        t0 = time.time()
        try:
            fn()
            print(f"PASS  {name}  ({time.time() - t0:.1f}s)", flush=True)
            results.append((name, True))
        except Exception as e:
            print(f"FAIL  {name}: {type(e).__name__}: {e}", flush=True)
            traceback.print_exc()
            results.append((name, False))

    def t_rules() -> None:
        b8 = othello_initial(8)
        assert len(othello_legal_moves(b8, 1)) == 4, "8x8 sollte 4 initiale legale Züge haben"
        b4 = othello_initial(4)
        ms = othello_legal_moves(b4, 1)
        assert len(ms) == 4, "4x4 sollte 4 initiale legale Züge haben"
        for x, y, flips in ms:
            res = othello_apply(b4, 1, othello_square(x, y))
            assert res is not None
            nb, ns = res
            assert flips and ns == -1 and int((nb != 0).sum()) == int((b4 != 0).sum()) + 1
        items, _ = build_world_items("othello4", {}, 20, 11)
        b_init = othello_initial(4)
        for it in items:
            def board_of(ann: dict[str, Any]) -> np.ndarray:
                vals = [ann["vars"][f"cell_{i}"] for i in range(16)]
                arr = np.where(np.array(vals) == 1, 1, np.where(np.array(vals) == 2, -1, 0)).astype(np.int8)
                return arr.reshape(4, 4)
            res0 = othello_apply(b_init, 1, it.words[0])
            assert res0 is not None, f"erster Zug ungültig: {it.words[0]}"
            assert np.array_equal(res0[0], board_of(it.anns[0])), "Board nach Zug 0 falsch"
            for t in range(len(it.words) - 1):
                a0, a1 = it.anns[t], it.anns[t + 1]
                side = 1 if a0["vars"]["side"] == 0 else -1
                res = othello_apply(board_of(a0), side, it.words[t + 1])
                assert res is not None, f"Transition ungültig: {it.words[t]} -> {it.words[t+1]}"
                assert np.array_equal(res[0], board_of(a1)), "Othello-Transition inkonsistent"
        git, _ = build_world_items("grid", {"width": 4, "height": 4}, 10, 5)
        deltas = {"u": (-1, 0), "d": (1, 0), "l": (0, -1), "r": (0, 1)}
        for it in git:
            assert it.words[0] == "start" and it.anns[0]["vars"]["x"] == 2 and it.anns[0]["vars"]["y"] == 2
            for t in range(len(it.words) - 1):
                dx, dy = deltas[it.words[t + 1]]
                x0, y0 = it.anns[t]["vars"]["x"], it.anns[t]["vars"]["y"]
                x1, y1 = it.anns[t + 1]["vars"]["x"], it.anns[t + 1]["vars"]["y"]
                assert (x0 + dx, y0 + dy) == (x1, y1) and 0 <= x1 < 4 and 0 <= y1 < 4
        cit, _ = build_world_items("cyclic", {"n": 23, "seq_len": 12}, 3, 2)
        for it in cit:
            vals = [int(w) for w in it.words]
            assert all(vals[t + 1] == (vals[t] + 1) % 23 for t in range(len(vals) - 1))
        mit, _ = build_world_items("modadd", {"p": 7}, 49, 4)
        assert {tuple(it.words[:2]) for it in mit} == {(str(a), str(b)) for a in range(7) for b in range(7)}
        for it in mit:
            a, b, c = int(it.words[0]), int(it.words[1]), int(it.words[3])
            assert it.words[2] == "=" and c == (a + b) % 7
            ann = it.anns[2]
            assert ann and ann["vars"]["c"] == c and ann["geom"].shape == (6,)
        pit, _ = build_world_items("points3d", {"size": 4, "n_points": 5}, 4, 6)
        for it in pit:
            assert len(it.words) == 15 and len(it.anns) == 15
            pts = [(int(it.words[i]), int(it.words[i + 1]), int(it.words[i + 2])) for i in range(0, 15, 3)]
            assert all(0 <= c < 4 for p in pts for c in p)
            for t in range(len(pts) - 1):
                assert sum(abs(pts[t][k] - pts[t + 1][k]) for k in range(3)) == 1
            for t in range(len(pts)):
                ann = it.anns[t * 3 + 2]
                assert ann is not None and ann["geom"].shape == (3,)
                assert (ann["vars"]["x"], ann["vars"]["y"], ann["vars"]["z"]) == pts[t]
                assert it.anns[t * 3:t * 3 + 2] == [None, None] and it.words[t * 3:t * 3 + 3] == [str(pts[t][0]), str(pts[t][1]), str(pts[t][2])]
        for nm, expected in [("geo", len(CITIES)), ("time", len(FIGURES)), ("anchors", sum(len(v) for v in ANCHORS.values()))]:
            its, meta = build_world_items(nm, {}, 1, 1)
            assert len(its) == expected and all(it.anns[-1] is not None for it in its)
            assert all(len(it.anns) == len(it.words) for it in its)

    def t_math() -> None:
        rng = np.random.default_rng(0)
        X = rng.normal(size=(140, 6))
        W = rng.normal(size=(6, 25))
        Y = X @ W + 0.01 * rng.normal(size=(140, 25))
        m = fit_ridge(X, Y, lam=1e-4)
        P = ridge_predict(m, X)
        r2, _ = r2_score_dims(Y, P)
        assert r2 > 0.995, f"Ridge R2 {r2}"
        labels = (X[:, 0] + 0.7 * X[:, 1] > 0).astype(int)
        Yc = np.eye(2)[labels]
        mc = fit_ridge(X, Yc, lam=1e-3, standardize_y=False)
        pc = ridge_predict(mc, X)
        assert np.mean(pc.argmax(axis=1) == labels) > 0.95
        A = rng.normal(size=(6, 6)) * 0.2
        Wop = fit_linear_operator(X, X @ A, lam=1e-6)
        assert normalized_residual(X @ Wop, X @ A) < 1e-3
        assert abs(linear_cka(X, X) - 1.0) < 1e-8
        Q, _ = np.linalg.qr(rng.normal(size=(6, 6)))
        assert abs(linear_cka(X, X @ Q) - 1.0) < 1e-6
        assert procrustes_corr(X, X @ Q) > 0.99
        pce = pca_embed(X, 3)
        assert pce["scores"].shape == (140, 3) and pce["ratios"][0] >= pce["ratios"][1] and pce["ratios"].sum() <= 1.00001
        line = rng.normal(size=(120, 1))
        assert 0.7 < two_nn_id(line) < 1.7, f"TwoNN line {two_nn_id(line)}"
        assert 0.5 < mle_id(line, k=10) < 2.2
        assert 0.85 < participation_ratio(line) < 1.15
        assert 0.85 < effective_rank(line) < 1.15
        th = np.linspace(0, 2 * np.pi, 90, endpoint=False)
        circ = np.stack([np.cos(th), np.sin(th)], axis=1)
        topo = rips_topology(circ)
        assert topo["metrics"]["h1_count"] >= 1 and topo["metrics"]["h1_total_persistence"] > 0.1
        cl = np.concatenate([rng.normal(loc=-5.0, scale=0.3, size=(30, 2)), rng.normal(loc=5.0, scale=0.3, size=(30, 2))], axis=0)
        tc = rips_topology(cl)
        assert tc["metrics"]["h0_finite_bars"] >= 1
        m = morse_on_graph([{1}, {0, 2}, {1}], np.array([0.0, 2.0, 1.0]))
        assert m["local_min_count"] == 2 and m["local_max_count"] == 1 and m["merge_saddle_count"] == 1 and len(m["finite_bars"]) == 1
        g = [set() for _ in range(8)]
        for i in range(8):
            for j in (i - 1, i + 1):
                if 0 <= j < 8:
                    g[i].add(j)
        mg = morse_on_graph(g, np.array([0.0, 2.0, 1.0, 3.0, 2.5, 4.0, 1.5, 5.0]))
        assert mg["local_min_count"] >= 1

    def t_tiny_pipeline() -> None:
        spec, hist, ad = create_tiny_run("cyclic", steps=70, seed=1, run_name="ut_cyclic")
        assert len(hist["train_losses"]) == 70 and np.isfinite(hist["val_losses"][-1])
        assert (runs_dir() / "ut_cyclic" / "model.pt").exists() and (runs_dir() / "ut_cyclic" / "meta.json").exists()
        meta = json.loads((runs_dir() / "ut_cyclic" / "meta.json").read_text())
        assert meta["kind"] == "tiny" and meta["task"] == "cyclic"
        ad2 = load_adapter(spec, use_cache=False)
        assert isinstance(ad2, TinyAdapter) and ad2.stages == 3 and len(ad2.tokenizer) == 24
        ids = ad2.tokenize_text("1 2 3 4 5")
        resid, logits, _ = capture_forward(ad2, ids, need_logits=True)
        assert len(resid) == 3 and resid[0].shape == (5, 64) and logits.shape[0] == 5
        assert logits.shape[1] == 24
        ll = logit_lens_stats(ad2, resid, ids)
        assert ll["probs"].shape == (3, 4) and ll["top1"].shape == (3, 5) and np.all(ll["top1_prob"] >= 0) and np.all(ll["top1_prob"] <= 1.00001)
        prep, probes = get_analysis(ad2, "cyclic", {}, n_items=5, seed=3, lam=1.0)
        assert len(prep.samples) == 5 * 24 and prep.stages == 3 and len(prep.pairs) > 0 and len(probes) == 3
        assert max(primary_metric(p, False) for p in probes) > 0.6, "cyclic sanity probe should learn"
        rep, det = homomorphism_report(ad2, prep, probes, 2, lam=1.0)
        assert rep["transition_acc"] > 0.5 and np.isfinite(rep["linear_next_r2"])
        crep, cdet = run_causal_patch(ad2, prep)
        assert len(crep["recovery"]) == 3 and np.all(np.isfinite(crep["recovery"]))
        det_t = topology_detail(prep, 2, k=8, max_points=60, normalize=False, morse_fn="pc1", seed=0)
        assert det_t["features"]["layer"] == 2 and np.isfinite(det_t["features"]["two_nn"]) and det_t["features"]["morse_merge_saddles"] >= 0
        fig_top = fig_topology_detail(det_t, prep, 2, dims=2)
        assert len(fig_top.data) >= 2
        table = topology_layer_table(prep, k=8, max_points=60, normalize=False, morse_fn="norm", seed=0, layers=[0, 1, 2])
        assert len(table) == 3
        fig_layers = fig_layer_topology(table)
        assert len(fig_layers.data) >= 4
        trep, tdet = morse_trajectory(ad2, "1 2 3 4", -1, fn="norm")
        assert trep["stages"] == 3 and len(trep["values"]) == 3
        assert len(fig_trajectory(tdet, trep).data) >= 2
        row = sample_next_behavior_acc(ad2, prep)
        assert np.isfinite(row[0]) and row[1] > 0

    def t_finetune_compare() -> None:
        spec = "local:ut_cyclic"
        new_spec, hist, old = finetune_tiny_run(spec, steps=15, lr=1e-3, seed=3)
        assert new_spec != spec and new_spec.startswith("local:") and hist["steps"] == 15
        ad_a = load_adapter(spec, use_cache=False)
        ad_b = load_adapter(new_spec, use_cache=False)
        report, details = compare_models(ad_a, ad_b, "cyclic", {}, n_items=4, seed=3, lam=1.0)
        assert 0.0 <= report["best_cka"] <= 1.000001 and details["cka"].shape == (3, 3)
        assert report["parameter_diff"]["same_arch"] and report["parameter_diff"]["relative_l2"] > 0.0
        assert np.isfinite(report["translation_a_to_b"]["r2"])
        assert len(fig_compare_metrics(report).data) >= 2 and len(fig_compare_cka(details["cka"], (report["best_layer_a"], report["best_layer_b"])).data) >= 2
        fig = fig_pca_side_by_side(details["prepared_a"], details["prepared_b"], details["best_a"], details["best_b"], spec, new_spec, dims=2)
        assert len(fig.data) == 2

    def t_other_tasks() -> None:
        for task, n_items in [("grid", 6), ("points3d", 6), ("modadd", 98), ("othello4", 8)]:
            preset = dict(TINY_PRESETS[task])
            meta = dataset_spec(task, preset)
            tok = TinyTokenizer(meta["alphabet"])
            V = len(tok)
            set_seed(7)
            model = TinyGPT(V, 2, 4, 16, 64)
            ad = TinyAdapter(model, tok, dict(vocab_size=V, n_layer=2, n_head=4, n_embd=16, block_size=64), task=task, task_params=preset)
            prep, probes = get_analysis(ad, task, {}, n_items=n_items, seed=5, lam=1.0)
            assert len(probes) == 3 and len(prep.samples) > 0
            rep, _ = homomorphism_report(ad, prep, probes, 1, lam=1.0)
            if task == "grid":
                assert np.isfinite(rep["transition_acc"])
            elif task == "points3d":
                assert np.isfinite(rep["r2"]) and np.isfinite(rep["transition_acc"]) and np.isfinite(rep["lattice_neighbor_acc"])
            elif task == "modadd":
                assert len(prep.samples) == 98 and np.isfinite(rep["relation_acc"])
                assert all(k in rep for k in ("group_law_residual_A2_vs_AA", "commutator_residual_A_B", "equivariance_decode_acc"))
            else:
                assert np.isfinite(rep["rollout_cell_acc"]) and "rollout_exact_acc" in rep
            if task != "points3d":
                crep, _ = run_causal_patch(ad, prep)
                assert len(crep["recovery"]) == 3 and np.all(np.isfinite(crep["recovery"]))

    def t_ui_build() -> None:
        demo = build_ui()
        assert demo is not None

    test("Regeln & synthetische Datensätze (Othello/Grid/Points3D/Cyclic/ModAdd/Geo/Time/Anchors)", t_rules)
    test("Mathematik: Ridge, CKA, Procrustes, PCA, TwoNN, Rips, Morse", t_math)
    test("Tiny-Training, Serialisierung, Layer-Capture, Probes, Homomorphismus, Patching, Topologie, Trajektorie", t_tiny_pipeline)
    test("Weitertrainieren & Modellvergleich/Diff", t_finetune_compare)
    test("Code-Pfade für Grid, Points3D, ModAdd, Othello mit Zufalls-Tiny-Adaptern", t_other_tasks)
    test("Gradio-UI baut fehlerfrei", t_ui_build)

    _clear_caches()
    if old_runs is None:
        os.environ.pop("PLATO_RUNS", None)
    else:
        os.environ["PLATO_RUNS"] = old_runs
    if old_auto is None:
        os.environ.pop("PLATO_NO_AUTOSEED", None)
    else:
        os.environ["PLATO_NO_AUTOSEED"] = old_auto
    shutil.rmtree(tmp, ignore_errors=True)
    passed = sum(1 for _, ok in results if ok)
    print(f"=== Self-Test: {passed}/{len(results)} bestanden ===", flush=True)
    for name, ok in results:
        print(("  OK   " if ok else "  FAIL ") + name)
    return passed == len(results)


def run_hf_tests() -> bool:
    print("=== Plato Probe HF-Tests ===", flush=True)
    old_runs = os.environ.get("PLATO_RUNS")
    old_auto = os.environ.get("PLATO_NO_AUTOSEED")
    tmp = tempfile.mkdtemp(prefix="plato_hftest_")
    os.environ["PLATO_RUNS"] = tmp
    os.environ["PLATO_NO_AUTOSEED"] = "1"
    torch.set_num_threads(max(1, min(8, os.cpu_count() or 2)))
    _clear_caches()
    results: list[tuple[str, bool]] = []

    def test(name: str, fn: Callable[[], None]) -> None:
        t0 = time.time()
        try:
            fn()
            print(f"PASS  {name}  ({time.time() - t0:.1f}s)", flush=True)
            results.append((name, True))
        except Exception as e:
            print(f"FAIL  {name}: {type(e).__name__}: {e}", flush=True)
            traceback.print_exc()
            results.append((name, False))

    def t_arch_parity() -> None:
        from transformers import GPT2Config, GPT2LMHeadModel, GPTNeoXConfig, GPTNeoXForCausalLM, LlamaConfig, LlamaForCausalLM, Qwen2Config, Qwen2ForCausalLM
        configs = [
            ("gpt2", GPT2Config(vocab_size=128, n_positions=64, n_embd=32, n_layer=2, n_head=4), GPT2LMHeadModel),
            ("gpt_neox", GPTNeoXConfig(vocab_size=128, max_position_embeddings=64, hidden_size=32, num_hidden_layers=2, num_attention_heads=4, intermediate_size=64, rotary_pct=0.25, use_parallel_residual=True), GPTNeoXForCausalLM),
            ("llama", LlamaConfig(vocab_size=128, max_position_embeddings=64, hidden_size=32, intermediate_size=64, num_hidden_layers=2, num_attention_heads=4, num_key_value_heads=2), LlamaForCausalLM),
            ("qwen2", Qwen2Config(vocab_size=128, max_position_embeddings=64, hidden_size=32, intermediate_size=64, num_hidden_layers=2, num_attention_heads=4, num_key_value_heads=2, tie_word_embeddings=True), Qwen2ForCausalLM),
        ]
        for mt, cfg, cls in configs:
            set_seed(0)
            model = cls(cfg)
            model.eval()
            ad = HFAdapter(model, None, spec=f"hf:local-{mt}", name=f"local-{mt}", base_model_id=None)
            assert ad.n_blocks == 2 and ad.stages == 3 and ad.d_model == 32 and ad.vocab_size == 128, f"{mt}: {ad.summary()}"
            ids = [1, 2, 3, 4, 5, 6]
            resid, logits, _ = capture_forward(ad, ids, need_logits=True)
            assert len(resid) == 3 and resid[0].shape == (6, 32) and logits.shape == (6, 128), f"{mt}: {[r.shape for r in resid]} {logits.shape}"
            lens = logit_lens_apply(ad, resid[-1])[:, :128]
            assert np.allclose(lens, logits, atol=1e-4), f"{mt}: logit lens != logits maxdiff {np.max(np.abs(lens - logits))}"
            x = torch.tensor([ids], dtype=torch.long)
            with torch.no_grad():
                out = model(input_ids=x, use_cache=False, output_hidden_states=True)
            hs = out.hidden_states
            assert hs is not None and len(hs) == 3, f"{mt}: hidden_states len {None if hs is None else len(hs)}"
            with torch.no_grad():
                w = ad.final_norm(torch.tensor(resid[-1], dtype=next(model.parameters()).dtype).unsqueeze(0))
            assert torch.allclose(hs[-1][0].float(), w[0].float(), atol=1e-4), f"{mt}: final norm parity maxdiff {(hs[-1][0].float()-w[0].float()).abs().max().item()}"
            vec = resid[1][2].copy()
            _, logits_p, _ = capture_forward(ad, ids, patch={1: (2, vec)}, need_logits=True)
            assert np.allclose(logits_p, logits, atol=1e-4), f"{mt}: identity patch changed logits"
            vec0 = resid[0][2].copy()
            _, logits_p0, _ = capture_forward(ad, ids, patch={0: (2, vec0)}, need_logits=True)
            assert np.allclose(logits_p0, logits, atol=1e-4), f"{mt}: identity patch layer 0 changed logits"

    def t_tiny_random_hf() -> None:
        mid = "hf-internal-testing/tiny-random-gpt2"
        ad = load_adapter("hf:" + mid, use_cache=False)
        assert isinstance(ad, HFAdapter) and ad.n_blocks == 5 and ad.stages == 6 and ad.d_model == 32
        text = "The city of Paris is located at coordinates"
        words = text.split()
        ids, wpos, ws = ad.tokenize_item(text, words)
        assert len(wpos) == len(words) and all(0 <= p < len(ids) for p in wpos)
        assert all(wpos[i] < wpos[i + 1] for i in range(len(wpos) - 1)), f"word positions not increasing: {wpos}"
        resid, logits, _ = capture_forward(ad, ids, need_logits=True)
        assert len(resid) == 6 and logits.shape[0] == len(ids)
        x = torch.tensor([ids], dtype=torch.long)
        with torch.no_grad():
            out = ad.model(input_ids=x, use_cache=False)
        assert np.allclose(logits, out.logits[0].float().cpu().numpy(), atol=1e-4)
        prep, probes = get_analysis(ad, "geo", {}, n_items=45, seed=3, lam=1.0)
        assert len(prep.samples) == len(CITIES) and len(probes) == 6 and prep.meta["mode"] == "regression"
        assert all(np.isfinite(p["geom_r2"]) for p in probes)
        rep, det = homomorphism_report(ad, prep, probes, 5, lam=1.0)
        assert rep["dataset"] == "geo" and "r2" in rep and np.isfinite(rep["cka_hidden_world"])
        det_t = topology_detail(prep, 5, k=8, max_points=45, morse_fn="pc1", seed=0)
        assert det_t["features"]["h1_count"] >= 0 and np.isfinite(det_t["features"]["two_nn"])
        assert len(fig_topology_detail(det_t, prep, 5, dims=2).data) >= 2

    def t_lora() -> None:
        mid = "hf-internal-testing/tiny-random-gpt2"
        spec_l, hist = finetune_hf(mid, LORA_TEXT, steps=2, lr=1e-4, r=4, max_len=32, seed=1, run_name="ut_lora")
        rd = runs_dir() / "ut_lora"
        assert (rd / "adapter_config.json").exists() and (rd / "meta.json").exists()
        meta = json.loads((rd / "meta.json").read_text())
        assert meta["kind"] == "hf_lora" and meta["base_model"] == mid and len(hist["train_losses"]) == 2
        ad_l = load_adapter(spec_l, use_cache=False)
        assert isinstance(ad_l, HFAdapter) and ad_l.base_model_id == mid and ad_l.stages == 6
        st = lora_param_stats(ad_l)
        assert st["lora_tensors"] > 0 and st["lora_total_l2"] > 0
        ad_base = load_adapter("hf:" + mid, use_cache=False)
        report, details = compare_models(ad_base, ad_l, "geo", {}, n_items=45, seed=3, lam=1.0)
        assert details["cka"].shape == (6, 6) and 0.0 <= report["best_cka"] <= 1.000001
        assert report["lora_stats"] and report["lora_stats"][0]["lora_total_l2"] > 0
        assert len(fig_compare_metrics(report).data) >= 2

    test("Architektur-Parität: GPT-2, GPT-NeoX/Pythia, Llama, Qwen2 (Hooks, Final-Norm, Logit-Lens, Patching)", t_arch_parity)
    test("HF tiny-random-gpt2: Token-Mapping, Capture, Geo-Probes, Topologie", t_tiny_random_hf)
    test("HF LoRA-Finetune, Laden, Compare, Adapter-Statistik", t_lora)

    _clear_caches()
    if old_runs is None:
        os.environ.pop("PLATO_RUNS", None)
    else:
        os.environ["PLATO_RUNS"] = old_runs
    if old_auto is None:
        os.environ.pop("PLATO_NO_AUTOSEED", None)
    else:
        os.environ["PLATO_NO_AUTOSEED"] = old_auto
    shutil.rmtree(tmp, ignore_errors=True)
    passed = sum(1 for _, ok in results if ok)
    print(f"=== HF-Tests: {passed}/{len(results)} bestanden ===", flush=True)
    for name, ok in results:
        print(("  OK   " if ok else "  FAIL ") + name)
    return passed == len(results)


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description="Plato Probe — mechanistic interpretability workbench")
    parser.add_argument("--self-test", action="store_true", help="Offline-Funktionstests ausführen und beenden")
    parser.add_argument("--test-hf", action="store_true", help="HF-Adapter/Architektur/LoRA-Tests ausführen und beenden")
    parser.add_argument("--check-gui", action="store_true", help="GUI bauen/headless starten und beenden")
    parser.add_argument("--no-autoseed", action="store_true", help="Kein Demo-Modell beim Start trainieren")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=7860)
    parser.add_argument("--share", action="store_true")
    parser.add_argument("--runs-dir", default=None)
    args = parser.parse_args(argv)
    os.environ.setdefault("GRADIO_ANALYTICS_ENABLED", "False")
    torch.set_num_threads(max(1, min(8, os.cpu_count() or 2)))
    if args.runs_dir:
        os.environ["PLATO_RUNS"] = args.runs_dir
    if args.self_test:
        ok = run_self_tests()
        sys.exit(0 if ok else 1)
    if args.test_hf:
        ok = run_hf_tests()
        sys.exit(0 if ok else 1)
    if args.check_gui:
        os.environ["PLATO_NO_AUTOSEED"] = "1"
        tmp = tempfile.mkdtemp(prefix="plato_guicheck_")
        os.environ["PLATO_RUNS"] = tmp
        try:
            demo = build_ui()
            app, local_url, _ = demo.launch(prevent_thread_lock=True, inbrowser=False, server_name=args.host, server_port=args.port, share=False, quiet=True, show_error=True)
            print(f"GUI_OK {local_url}", flush=True)
            time.sleep(1.0)
            demo.close()
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
        sys.exit(0)
    if args.no_autoseed:
        os.environ["PLATO_NO_AUTOSEED"] = "1"
    else:
        os.environ.setdefault("PLATO_NO_AUTOSEED", "0")
        ensure_demo_model()
    demo = build_ui()
    demo.launch(server_name=args.host, server_port=args.port, share=args.share, show_error=True)


if __name__ == "__main__":
    main()
