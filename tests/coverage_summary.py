#!/usr/bin/env python3
"""Aggregate browser-test coverage artifacts and prepare E2E line coverage.

Two modes:
  --prepare-e2e-dir DIR --prepare-output FILE
      Convert Playwright's per-test raw JS coverage files into a compact
      per-file line/function summary used by the overview.
  --coverage-dir DIR --e2e-dir DIR --summary FILE
      Append the GitHub Actions coverage overview. Main browser artifacts and
      E2E line coverage are merged per file so E2E hits count toward the total.
"""

import argparse
import glob
import json
import os
import sys
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tests"))
import js_coverage  # noqa: E402


def is_project_js(relative):
    relative = str(relative or "").replace("\\", "/")
    if not relative or not relative.endswith(".js") or relative.endswith(".min.js"):
        return False
    if relative in js_coverage.DEFAULT_EXCLUDED_FILES:
        return False
    parts = relative.split("/")
    if any(part in ("", ".", "..") for part in parts):
        return False
    return parts[0].lower() not in js_coverage.DEFAULT_EXCLUDED_DIRS


def relative_from_url(raw_url):
    try:
        parts = urllib.parse.urlsplit(str(raw_url or ""))
    except ValueError:
        return None
    if parts.scheme not in ("http", "https"):
        return None
    relative = urllib.parse.unquote(parts.path).lstrip("/")
    return relative if is_project_js(relative) else None


def analyze_functions(source, functions, starts=None, source_length=None):
    if starts is None or source_length is None:
        starts, source_length = js_coverage._line_starts(source)
    all_ranges = []
    for function in functions or []:
        all_ranges.extend(function.get("ranges") or [])

    executable = set()
    covered = set()
    for start, end, count in js_coverage._effective_segments(all_ranges, source_length):
        first_line = js_coverage._line_of(starts, start) + 1
        last_line = js_coverage._line_of(starts, end - 1) + 1
        for line in range(first_line, last_line + 1):
            executable.add(line)
            if count > 0:
                covered.add(line)

    function_map = {}
    for function in functions or []:
        ranges = function.get("ranges") or []
        if not ranges:
            continue
        first_range = ranges[0]
        key = (
            str(function.get("functionName") or ""),
            int(first_range.get("startOffset", 0)),
        )
        function_covered = int(first_range.get("count", 0)) > 0
        function_map[key] = function_map.get(key, False) or function_covered

    return executable, covered & executable, function_map


def merge_file_records(records, relative, executable, covered, function_map):
    record = records.setdefault(
        relative,
        {"executable": set(), "covered": set(), "functions": {}},
    )
    record["executable"].update(executable)
    record["covered"].update(covered)
    for key, function_covered in function_map.items():
        record["functions"][key] = record["functions"].get(key, False) or function_covered


def summarize_records(records):
    total_lines = sum(len(record["executable"]) for record in records.values())
    covered_lines = sum(
        len(record["covered"] & record["executable"])
        for record in records.values()
    )
    total_functions = sum(len(record["functions"]) for record in records.values())
    covered_functions = sum(
        sum(1 for covered in record["functions"].values() if covered)
        for record in records.values()
    )
    return {
        "files": len(records),
        "lines": {
            "covered": covered_lines,
            "total": total_lines,
            "percent": 100.0 * covered_lines / total_lines if total_lines else 0.0,
        },
        "functions": {
            "covered": covered_functions,
            "total": total_functions,
            "percent": 100.0 * covered_functions / total_functions if total_functions else 0.0,
        },
    }


def prepare_e2e_lines(raw_dir, output_path):
    records = {}
    for raw_file in sorted(glob.glob(os.path.join(raw_dir, "*.json"))):
        try:
            with open(raw_file, encoding="utf-8") as handle:
                data = json.load(handle)
        except (OSError, ValueError):
            continue
        for entry in data.get("entries") or []:
            relative = relative_from_url(entry.get("url"))
            if not relative or not (ROOT / relative).is_file():
                continue
            source = str(entry.get("source") or "")
            if not source:
                continue
            record = records.get(relative)
            if record is None or len(source) > len(record["source"]):
                starts, source_length = js_coverage._line_starts(source)
                record = {
                    "source": source,
                    "starts": starts,
                    "source_length": source_length,
                    "executable": set(),
                    "covered": set(),
                    "functions": {},
                }
                records[relative] = record
            executable, covered, function_map = analyze_functions(
                source,
                entry.get("functions") or [],
                record["starts"],
                record["source_length"],
            )
            merge_file_records(
                records,
                relative,
                executable,
                covered,
                function_map,
            )

    files = []
    for relative in sorted(records):
        record = records[relative]
        functions = [
            {"name": name, "startOffset": offset, "covered": covered}
            for (name, offset), covered in sorted(record["functions"].items())
        ]
        files.append({
            "file": relative,
            "executableLines": sorted(record["executable"]),
            "coveredLines": sorted(record["covered"] & record["executable"]),
            "functions": functions,
        })

    payload = {
        "summary": summarize_records(records),
        "files": files,
    }
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, separators=(",", ":"))
        handle.write("\n")


def find_one(directory, name):
    direct = os.path.join(directory, name)
    if os.path.isfile(direct):
        return direct
    matches = sorted(glob.glob(os.path.join(directory, "**", name), recursive=True))
    return matches[0] if matches else None


def load_json(path):
    if not path:
        return None
    try:
        with open(path, encoding="utf-8") as handle:
            return json.load(handle)
    except (OSError, ValueError):
        return None


def collect_merged_records(coverage_dir, e2e_lines):
    records = {}
    for raw_path in sorted(glob.glob(os.path.join(coverage_dir, "**", "coverage-raw.json"), recursive=True)):
        data = load_json(raw_path) or {}
        for script in data.get("scripts") or []:
            relative = script.get("path") or relative_from_url(script.get("url"))
            if not relative or not is_project_js(relative):
                continue
            try:
                source = (ROOT / relative).read_text(encoding="utf-8", errors="replace")
            except OSError:
                continue
            executable, covered, function_map = analyze_functions(
                source,
                script.get("functions") or [],
            )
            merge_file_records(records, relative, executable, covered, function_map)

    if e2e_lines:
        for item in e2e_lines.get("files") or []:
            relative = item.get("file")
            if not relative or not is_project_js(relative):
                continue
            executable = {int(line) for line in item.get("executableLines") or []}
            covered = {int(line) for line in item.get("coveredLines") or []}
            function_map = {
                (str(function.get("name") or ""), int(function.get("startOffset", 0))): bool(function.get("covered"))
                for function in item.get("functions") or []
            }
            merge_file_records(records, relative, executable, covered, function_map)

    return records


def format_row(label, lines_summary, functions_summary, files):
    if lines_summary is None:
        line_cell = "—"
    elif "bytes" in label:
        line_cell = (
            f"{lines_summary['percent']:.2f}% "
            f"({lines_summary['covered']:,}/{lines_summary['total']:,} bytes)"
        )
    else:
        line_cell = (
            f"**{lines_summary['percent']:.2f}%** "
            f"({lines_summary['covered']:,}/{lines_summary['total']:,})"
        )
    if functions_summary is None:
        function_cell = "—"
    else:
        function_cell = (
            f"{functions_summary['percent']:.2f}% "
            f"({functions_summary['covered']:,}/{functions_summary['total']:,})"
        )
    return f"| `{label}` | {line_cell} | {function_cell} | {files} |"


def main_coverage_rows(coverage_dir, summary_files):
    headline_path = next(
        (path for path in summary_files if "ubuntu" in path),
        summary_files[0] if summary_files else None,
    )
    ordered_paths = ([headline_path] if headline_path else []) + [
        path for path in summary_files if path != headline_path
    ]
    rows = []
    for path in ordered_paths:
        data = load_json(path) or {}
        summary = data.get("summary")
        if not summary:
            continue
        parts = os.path.relpath(path, coverage_dir).split(os.sep)
        label = next(
            (part for part in parts if part.startswith("js-coverage-")),
            parts[0],
        )
        rows.append((label, summary["lines"], summary["functions"], summary["files"]))
    return rows


def write_overview(coverage_dir, e2e_dir, summary_path):
    summary_files = sorted(
        glob.glob(os.path.join(coverage_dir, "**", "summary.json"), recursive=True)
    )
    main_rows = main_coverage_rows(coverage_dir, summary_files)
    e2e_rows = []

    e2e_js = load_json(find_one(e2e_dir, "js-coverage.json"))
    e2e_lines = load_json(find_one(e2e_dir, "js-coverage-lines.json"))
    e2e_php = load_json(find_one(e2e_dir, "e2e-php-coverage.json"))

    e2e_line_summary = e2e_lines.get("summary") if e2e_lines else None
    if e2e_line_summary:
        e2e_rows.append((
            "toolkit-e2e-artifacts (JS)",
            e2e_line_summary["lines"],
            e2e_line_summary["functions"],
            e2e_line_summary["files"],
        ))
    elif e2e_js and e2e_js.get("totalBytes"):
        e2e_rows.append((
            "toolkit-e2e-artifacts (JS bytes)",
            {
                "covered": int(e2e_js.get("coveredBytes") or 0),
                "total": int(e2e_js.get("totalBytes") or 0),
                "percent": float(e2e_js.get("overall") or 0.0),
            },
            None,
            len(e2e_js.get("files") or []),
        ))

    if e2e_php and e2e_php.get("totalLines") is not None:
        php_lines = int(e2e_php.get("totalLines") or 0)
        php_covered = int(e2e_php.get("coveredLines") or 0)
        e2e_rows.append((
            "toolkit-e2e-artifacts (PHP lines)",
            {
                "covered": php_covered,
                "total": php_lines,
                "percent": 100.0 * php_covered / php_lines if php_lines else 0.0,
            },
            None,
            len(e2e_php.get("files") or []),
        ))

    lines = ["## Test coverage", ""]
    merged = collect_merged_records(coverage_dir, e2e_lines)
    use_merged = bool(merged) and (
        bool(glob.glob(os.path.join(coverage_dir, "**", "coverage-raw.json"), recursive=True))
        or not summary_files
    )
    if use_merged:
        merged_summary = summarize_records(merged)
        lines.append(
            f"**Overall JS line coverage (all runs): {merged_summary['lines']['percent']:.2f}%** "
            f"({merged_summary['lines']['covered']:,}/{merged_summary['lines']['total']:,}) · "
            f"functions {merged_summary['functions']['percent']:.2f}% "
            f"({merged_summary['functions']['covered']:,}/{merged_summary['functions']['total']:,})"
        )
        if e2e_php and e2e_php.get("totalLines"):
            php_lines = int(e2e_php.get("totalLines") or 0)
            php_covered = int(e2e_php.get("coveredLines") or 0)
            lines.append(
                f"**E2E PHP line coverage: {100.0 * php_covered / php_lines:.2f}%** "
                f"({php_covered:,}/{php_lines:,})"
            )
    elif summary_files:
        headline_path = next(
            (path for path in summary_files if "ubuntu" in path), summary_files[0]
        )
        headline = (load_json(headline_path) or {}).get("summary") or {}
        if headline:
            lines.append(
                f"**Overall line coverage: {headline['lines']['percent']:.2f}%** "
                f"({headline['lines']['covered']:,}/{headline['lines']['total']:,}) · "
                f"functions {headline['functions']['percent']:.2f}% "
                f"({headline['functions']['covered']:,}/{headline['functions']['total']:,})"
            )

    rows = main_rows + e2e_rows
    if not rows:
        lines.append("No coverage artifact was produced.")
    else:
        if len(lines) > 2:
            lines.append("")
        lines.append("| Job | Lines | Functions | Files |")
        lines.append("|---|---:|---:|---:|")
        for label, line_summary, function_summary, files in rows:
            lines.append(format_row(label, line_summary, function_summary, files))

    text = "\n".join(lines) + "\n"
    if summary_path:
        prefix = ""
        if os.path.exists(summary_path):
            try:
                existing = Path(summary_path).read_text(encoding="utf-8")
                if existing and not existing.endswith("\n"):
                    prefix = "\n"
            except OSError:
                prefix = ""
        with open(summary_path, "a", encoding="utf-8") as handle:
            handle.write(prefix + text)
    else:
        sys.stdout.write(text)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--prepare-e2e-dir")
    parser.add_argument("--prepare-output")
    parser.add_argument("--coverage-dir", default="coverage-artifacts")
    parser.add_argument("--e2e-dir", default="e2e-coverage")
    parser.add_argument("--summary", default=os.environ.get("GITHUB_STEP_SUMMARY", ""))
    args = parser.parse_args()

    if args.prepare_e2e_dir:
        if not args.prepare_output:
            parser.error("--prepare-output is required with --prepare-e2e-dir")
        prepare_e2e_lines(args.prepare_e2e_dir, args.prepare_output)
        return
    write_overview(args.coverage_dir, args.e2e_dir, args.summary)


if __name__ == "__main__":
    main()
