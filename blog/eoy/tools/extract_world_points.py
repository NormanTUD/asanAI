#!/usr/bin/env python3
"""Extract the coloured place points from Gurnee & Tegmark (2023), Fig. 10.

The figure is a 2D projection of held-out world places onto learned
latitude/longitude directions.  The points are coloured by true continent.
The bottom-left legend is a set of large colour blocks inside a grey box and
must not become part of the point cloud.

The output is a compact JSON file consumed by demos/spacetime.js:

    demos/spacetime-points.json

Coordinates are normalised to the source image and stored as integers in
0..10000.  Points from dense, overlapping blobs are sampled as small surface
patches; isolated dots keep their measured centroid and radius.

Usage:
    uv run --with pillow --with numpy --with scipy \
        python tools/extract_world_points.py --image /path/to/world_large.png
"""
from __future__ import annotations

import argparse
import json
import math
import sys
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

SOURCE_URL = "https://ar5iv.labs.arxiv.org/html/2310.02207/assets/figures/world_large.png"
SOURCE_FILE = "gurnee-tegmark-world.png"
FIGURE = "Figure 10"

# Matplotlib tab10 colours used by the paper.  Keep the image's true-continent
# colour coding in the 3D view.
PALETTE = [
    ("blue", (31, 119, 180), "#1f77b4"),
    ("orange", (255, 127, 14), "#ff7f0e"),
    ("green", (44, 160, 44), "#2ca02c"),
    ("red", (214, 39, 40), "#d62728"),
    ("purple", (148, 103, 189), "#9467bd"),
    ("pink", (227, 119, 194), "#e377c2"),
]

# Grey legend box in the lower left: its colour swatches have exactly these
# bounding boxes.  We cut a slightly larger rectangle so no text or anti-alias
# fringe survives.  The only real point in that area is at x≈287, y≈672, well
# outside the cut.
LEGEND_X = 255
LEGEND_Y = 735
COLOR_TOLERANCE = 48.0
MIN_COMPONENT_AREA = 10
DOT_MAX_AREA = 230
DOT_MAX_EXTENT = 26
SURFACE_TARGET_POINTS = 180
SURFACE_MIN_STEP = 5.0


def download(url: str, dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    print(f"downloading {url}", file=sys.stderr)
    urllib.request.urlretrieve(url, dest)
    return dest


def load_rgb(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGB"), dtype=np.int16)


def extract(img: np.ndarray) -> tuple[list[tuple[int, int, int, int, int]], dict]:
    height, width = img.shape[:2]
    points: list[tuple[int, int, int, int, int]] = []
    stats: dict[str, dict[str, int]] = {}

    for color_index, (name, rgb, _hex) in enumerate(PALETTE):
        delta = img - np.asarray(rgb, dtype=np.int16)
        mask = np.sqrt(np.sum(delta.astype(np.float64) ** 2, axis=2)) < COLOR_TOLERANCE
        # Remove the large lower-left legend blocks before component analysis.
        mask[LEGEND_Y:, :LEGEND_X] = False

        labels, _count = ndimage.label(mask, structure=np.ones((3, 3), dtype=bool))
        objects = ndimage.find_objects(labels)
        color_stats = {"components": 0, "dots": 0, "surface": 0, "source_pixels": 0}

        for label_index, slc in enumerate(objects, start=1):
            if slc is None:
                continue
            ys, xs = slc
            area = int(np.count_nonzero(labels[slc] == label_index))
            if area < MIN_COMPONENT_AREA:
                continue

            color_stats["components"] += 1
            color_stats["source_pixels"] += area
            comp = labels[slc] == label_index
            yy, xx = np.nonzero(comp)
            gx = xs.start + xx
            gy = ys.start + yy
            box_w = xs.stop - xs.start
            box_h = ys.stop - ys.start

            if area <= DOT_MAX_AREA and box_w <= DOT_MAX_EXTENT and box_h <= DOT_MAX_EXTENT:
                # An isolated place dot: one point at the measured centroid.
                cx = int(round(float(np.mean(gx))))
                cy = int(round(float(np.mean(gy))))
                radius = int(round(max(2.0, min(6.0, math.sqrt(area / math.pi)))))
                points.append((color_index, cx, cy, radius, 0))
                color_stats["dots"] += 1
                continue

            # Overlapping points: sample the blob on a coarse grid so it turns
            # into a small, filled surface in 3D instead of a single centroid.
            step = max(SURFACE_MIN_STEP, math.sqrt(area / SURFACE_TARGET_POINTS))
            cols = max(1, int(math.ceil(box_w / step)))
            rows = max(1, int(math.ceil(box_h / step)))
            for iy in range(rows):
                py_local = min(box_h - 1, int((iy + 0.5) * box_h / rows))
                for ix in range(cols):
                    px_local = min(box_w - 1, int((ix + 0.5) * box_w / cols))
                    if comp[py_local, px_local]:
                        cx = xs.start + px_local
                        cy = ys.start + py_local
                        points.append((color_index, cx, cy, 5, 1))
                        color_stats["surface"] += 1

        stats[name] = color_stats

    # Stable order makes the generated file diff-friendly.
    points.sort(key=lambda p: (p[0], p[2], p[1]))
    return points, {"width": width, "height": height, "colors": stats}


def write_json(points: list[tuple[int, int, int, int, int]], meta: dict, out: Path) -> None:
    width, height = meta["width"], meta["height"]
    xs = [int(round(p[1] * 10000 / width)) for p in points]
    ys = [int(round(p[2] * 10000 / height)) for p in points]
    cs = [p[0] for p in points]
    rs = [p[3] for p in points]
    ks = [p[4] for p in points]
    # Top-left and bottom-right of the actual point cloud.  The front-end maps
    # this box onto the real displayed image width so the dots stay 1:1 on the
    # map, independently of the element size.
    x0 = min(p[1] for p in points) / width
    x1 = max(p[1] for p in points) / width
    y0 = min(p[2] for p in points) / height
    y1 = max(p[2] for p in points) / height
    payload = {
        "version": 1,
        "source": {
            "file": SOURCE_FILE,
            "figure": FIGURE,
            "url": "https://arxiv.org/abs/2310.02207",
            "download": SOURCE_URL,
        },
        "width": width,
        "height": height,
        "legend_excluded": {"x": LEGEND_X, "y": LEGEND_Y},
        "content": {"x0": x0, "y0": y0, "x1": x1, "y1": y1},
        "palette": [hex_value for _name, _rgb, hex_value in PALETTE],
        "point_count": len(points),
        "dot_count": sum(1 for p in points if p[4] == 0),
        "surface_count": sum(1 for p in points if p[4] == 1),
        "x": xs,
        "y": ys,
        "c": cs,
        "r": rs,
        "k": ks,
    }
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--image", type=Path, help="local copy of Figure 10 (world_large.png)")
    parser.add_argument("--out", type=Path, default=Path(__file__).resolve().parents[1] / "demos/spacetime-points.json")
    parser.add_argument("--cache", type=Path, default=Path(".cache/gurnee-tegmark-world.png"))
    args = parser.parse_args()

    image_path = args.image
    if image_path is None:
        if args.cache.exists():
            image_path = args.cache
        else:
            image_path = download(SOURCE_URL, args.cache)

    img = load_rgb(image_path)
    points, meta = extract(img)
    write_json(points, meta, args.out)

    dots = sum(1 for p in points if p[4] == 0)
    surfaces = len(points) - dots
    print(f"source: {image_path} ({meta['width']}×{meta['height']})")
    for name, stats in meta["colors"].items():
        print(f"  {name:7s} components={stats['components']:4d} dots={stats['dots']:4d} surface={stats['surface']:4d}")
    print(f"wrote {args.out} with {len(points)} points ({dots} dots, {surfaces} surface samples)")


if __name__ == "__main__":
    main()
