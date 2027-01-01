#!/usr/bin/env python3
"""
Standalone pixel-perfect PNG comparison using only the standard library.

This is a tiny helper that compares two PNG files by decoding them to raw
RGB pixels and checking that every single pixel is identical. It is kept
for ad-hoc comparisons; take_screenshot.py already calls this logic
internally.

Usage:
    compare.py REFERENCE CURRENT

Exit codes:
    0  - pixel-perfect match
    1  - pixel difference (or size mismatch)
    2  - invalid arguments / I/O error
"""

from __future__ import annotations

import os
import struct
import sys
import zlib

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
_CHANNELS = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}
_BIT_DEPTHS = {
	0: {1, 2, 4, 8, 16},
	2: {8, 16},
	3: {1, 2, 4, 8},
	4: {8, 16},
	6: {8, 16},
}
_ADAM7 = (
	(0, 0, 8, 8),
	(4, 0, 8, 8),
	(0, 4, 4, 8),
	(2, 0, 4, 4),
	(0, 2, 2, 4),
	(1, 0, 2, 2),
	(0, 1, 1, 2),
)


class PngError(Exception):
	pass


def _unfilter(data: bytes, offset: int, width: int, height: int,
		bit_depth: int, channels: int) -> tuple[list[bytes], int]:
	row_bytes = (width * channels * bit_depth + 7) // 8
	bpp = max(1, channels * bit_depth // 8)
	prev = bytearray(row_bytes)
	rows: list[bytes] = []
	for _ in range(height):
		if offset + 1 + row_bytes > len(data):
			raise PngError("truncated image data")
		filter_type = data[offset]
		offset += 1
		line = bytearray(data[offset:offset + row_bytes])
		offset += row_bytes
		if filter_type == 1:
			for i in range(bpp, row_bytes):
				line[i] = (line[i] + line[i - bpp]) & 0xFF
		elif filter_type == 2:
			for i in range(row_bytes):
				line[i] = (line[i] + prev[i]) & 0xFF
		elif filter_type == 3:
			for i in range(row_bytes):
				left = line[i - bpp] if i >= bpp else 0
				line[i] = (line[i] + ((left + prev[i]) >> 1)) & 0xFF
		elif filter_type == 4:
			for i in range(row_bytes):
				left = line[i - bpp] if i >= bpp else 0
				up = prev[i]
				up_left = prev[i - bpp] if i >= bpp else 0
				p = left + up - up_left
				pa = abs(p - left)
				pb = abs(p - up)
				pc = abs(p - up_left)
				if pa <= pb and pa <= pc:
					predictor = left
				elif pb <= pc:
					predictor = up
				else:
					predictor = up_left
				line[i] = (line[i] + predictor) & 0xFF
		elif filter_type != 0:
			raise PngError(f"unsupported PNG filter {filter_type}")
		rows.append(bytes(line))
		prev = line
	return rows, offset


def _row_to_rgb(row: bytes, width: int, bit_depth: int, color_type: int,
		palette: bytes) -> bytes:
	if bit_depth == 8:
		if color_type == 0:
			out = bytearray(width * 3)
			for x, value in enumerate(row[:width]):
				pos = x * 3
				out[pos:pos + 3] = bytes((value, value, value))
			return bytes(out)
		if color_type == 2:
			return row[:width * 3]
		if color_type == 3:
			table = [palette[i:i + 3] for i in range(0, len(palette), 3)]
			out = bytearray()
			for index in row[:width]:
				if index >= len(table):
					raise PngError("palette index out of range")
				out.extend(table[index])
			return bytes(out)
		if color_type == 4:
			out = bytearray(width * 3)
			for x in range(width):
				value = row[x * 2]
				pos = x * 3
				out[pos:pos + 3] = bytes((value, value, value))
			return bytes(out)
		if color_type == 6:
			out = bytearray(width * 3)
			for x in range(width):
				src = x * 4
				dst = x * 3
				out[dst:dst + 3] = row[src:src + 3]
			return bytes(out)
	if bit_depth == 16:
		out = bytearray(width * 3)
		if color_type == 0:
			for x in range(width):
				value = min((row[x * 2] << 8) | row[x * 2 + 1], 255)
				pos = x * 3
				out[pos:pos + 3] = bytes((value, value, value))
			return bytes(out)
		if color_type == 2:
			for x in range(width):
				src = x * 6
				dst = x * 3
				out[dst:dst + 3] = bytes((row[src], row[src + 2], row[src + 4]))
			return bytes(out)
		if color_type == 4:
			for x in range(width):
				value = row[x * 4]
				pos = x * 3
				out[pos:pos + 3] = bytes((value, value, value))
			return bytes(out)
		if color_type == 6:
			for x in range(width):
				src = x * 8
				dst = x * 3
				out[dst:dst + 3] = bytes((row[src], row[src + 2], row[src + 4]))
			return bytes(out)
	if color_type in (0, 3):
		max_value = (1 << bit_depth) - 1
		samples = []
		mask = max_value
		for byte in row:
			for shift in range(8 - bit_depth, -1, -bit_depth):
				samples.append((byte >> shift) & mask)
				if len(samples) == width:
					break
			if len(samples) == width:
				break
		if len(samples) != width:
			raise PngError("truncated PNG row")
		if color_type == 0:
			out = bytearray(width * 3)
			for x, value in enumerate(samples):
				scaled = value * 255 // max_value
				pos = x * 3
				out[pos:pos + 3] = bytes((scaled, scaled, scaled))
			return bytes(out)
		table = [palette[i:i + 3] for i in range(0, len(palette), 3)]
		out = bytearray()
		for index in samples:
			if index >= len(table):
				raise PngError("palette index out of range")
			out.extend(table[index])
		return bytes(out)
	raise PngError(f"unsupported PNG colour type {color_type} / bit depth {bit_depth}")


def _decode_png(data: bytes) -> tuple[int, int, bytes]:
	if not data.startswith(PNG_SIGNATURE):
		raise PngError("not a PNG file")
	offset = len(PNG_SIGNATURE)
	width = height = bit_depth = color_type = interlace = -1
	palette = b""
	idat = bytearray()
	seen_ihdr = False
	while offset + 8 <= len(data):
		length = struct.unpack(">I", data[offset:offset + 4])[0]
		chunk_type = data[offset + 4:offset + 8]
		start = offset + 8
		end = start + length
		if end + 4 > len(data):
			raise PngError("truncated PNG chunk")
		chunk_data = data[start:end]
		expected_crc = struct.unpack(">I", data[end:end + 4])[0]
		actual_crc = zlib.crc32(chunk_type + chunk_data) & 0xFFFFFFFF
		if expected_crc != actual_crc:
			raise PngError("PNG CRC mismatch")
		offset = end + 4
		if chunk_type == b"IHDR":
			if length != 13:
				raise PngError("invalid IHDR chunk")
			width, height, bit_depth, color_type, compression, filter_method, interlace = struct.unpack(
				">IIBBBBB", chunk_data
			)
			if width == 0 or height == 0:
				raise PngError("invalid image dimensions")
			if compression != 0 or filter_method != 0 or interlace not in (0, 1):
				raise PngError("unsupported PNG parameters")
			if color_type not in _BIT_DEPTHS or bit_depth not in _BIT_DEPTHS[color_type]:
				raise PngError("unsupported PNG colour type or bit depth")
			seen_ihdr = True
		elif chunk_type == b"PLTE":
			palette = bytes(chunk_data)
			if len(palette) % 3 != 0:
				raise PngError("invalid PLTE chunk")
		elif chunk_type == b"IDAT":
			idat.extend(chunk_data)
		elif chunk_type == b"IEND":
			break
	if not seen_ihdr:
		raise PngError("missing IHDR chunk")
	if not idat:
		raise PngError("missing IDAT chunk")
	if color_type == 3 and not palette:
		raise PngError("missing PLTE chunk")
	try:
		raw = zlib.decompress(bytes(idat))
	except zlib.error as exc:
		raise PngError(f"invalid compressed image data: {exc}") from exc
	channels = _CHANNELS[color_type]
	out = bytearray()
	if interlace == 0:
		rows, _ = _unfilter(raw, 0, width, height, bit_depth, channels)
		for row in rows:
			out.extend(_row_to_rgb(row, width, bit_depth, color_type, palette))
		return width, height, bytes(out)
	canvas = bytearray(width * height * 3)
	offset = 0
	for x0, y0, dx, dy in _ADAM7:
		if x0 >= width or y0 >= height:
			continue
		pass_width = (width - x0 + dx - 1) // dx
		pass_height = (height - y0 + dy - 1) // dy
		rows, offset = _unfilter(raw, offset, pass_width, pass_height, bit_depth, channels)
		for py, row in enumerate(rows):
			rgb = _row_to_rgb(row, pass_width, bit_depth, color_type, palette)
			y = y0 + py * dy
			for px in range(pass_width):
				x = x0 + px * dx
				src = px * 3
				dst = (y * width + x) * 3
				canvas[dst:dst + 3] = rgb[src:src + 3]
	return width, height, bytes(canvas)


def load_rgb(path: str) -> tuple[int, int, bytes]:
	try:
		with open(path, "rb") as handle:
			data = handle.read()
	except OSError as exc:
		raise PngError(str(exc)) from exc
	return _decode_png(data)


def compare(reference_path: str, current_path: str) -> int:
	if not os.path.isfile(reference_path):
		print(f"Reference image not found: {reference_path}", file=sys.stderr)
		return 2
	if not os.path.isfile(current_path):
		print(f"Current image not found: {current_path}", file=sys.stderr)
		return 2

	try:
		ref_width, ref_height, ref_bytes = load_rgb(reference_path)
	except PngError as exc:
		print(f"Could not open image '{reference_path}': {exc}", file=sys.stderr)
		return 2
	try:
		cur_width, cur_height, cur_bytes = load_rgb(current_path)
	except PngError as exc:
		print(f"Could not open image '{current_path}': {exc}", file=sys.stderr)
		return 2

	if (ref_width, ref_height) != (cur_width, cur_height):
		print(
			f"Size mismatch: reference={ref_width}x{ref_height}, "
			f"current={cur_width}x{cur_height}",
			file=sys.stderr,
		)
		return 1

	if ref_bytes == cur_bytes:
		print("Pixel-perfect match")
		return 0

	total = ref_width * ref_height
	diff = 0
	first_x = -1
	first_y = -1
	for i in range(0, len(ref_bytes), 3):
		if ref_bytes[i:i + 3] != cur_bytes[i:i + 3]:
			if first_x == -1:
				pixel_index = i // 3
				first_x = pixel_index % ref_width
				first_y = pixel_index // ref_width
			diff += 1

	pct = (diff * 100.0) / total if total else 0.0
	print(
		f"{diff}/{total} pixels differ ({pct:.2f}%); first diff at "
		f"({first_x}, {first_y})",
		file=sys.stderr,
	)
	return 1


def main(argv: list[str]) -> int:
	if len(argv) != 3:
		print(
			f"Usage: {os.path.basename(argv[0])} REFERENCE CURRENT",
			file=sys.stderr,
		)
		return 2
	return compare(argv[1], argv[2])


if __name__ == "__main__":
	sys.exit(main(sys.argv))
