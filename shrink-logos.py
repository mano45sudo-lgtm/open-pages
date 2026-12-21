"""Makes logos quick to load: python shrink-logos.py (needs Pillow). Run after update-data.mjs.
Stores each one as WebP, at most 180px wide, when that is smaller. Only JPEGs lose any detail. SVGs are left alone."""
import io, json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image


def invisible(image, ground):
    """True when next to nothing of the logo can be told from this ground."""
    flat = Image.new("RGBA", image.size, ground)
    flat.alpha_composite(image.convert("RGBA"))
    levels, base = flat.convert("L").histogram(), Image.new("RGB", (1, 1), ground).convert("L").getpixel((0, 0))
    return sum(n for level, n in enumerate(levels) if abs(level - base) > 40) < 0.02 * image.width * image.height


def shrink(file):
    raw = file.read_bytes()
    image = Image.open(io.BytesIO(raw))
    if getattr(image, "n_frames", 1) > 1:
        return None
    lossy, icc = image.format == "JPEG", image.info.get("icc_profile")
    if image.mode not in ("RGB", "RGBA"):
        image = image.convert("RGBA")
    if max(image.size) > 180:
        image.thumbnail((180, 180), Image.LANCZOS)
    out = io.BytesIO()
    image.save(out, "WEBP", lossless=not lossy, quality=92 if lossy else 80, method=4, **({"icc_profile": icc} if icc else {}))
    return out.getvalue() if out.tell() < len(raw) else None


def fix_pale(data):
    """Logos sit on white tiles: pale ones get a dark ground, blank ones are dropped and the site shows a letter."""
    for file in sorted(Path("logos").iterdir()):
        if file.suffix == ".svg":
            continue
        image = Image.open(io.BytesIO(file.read_bytes()))
        if not invisible(image, "#ffffff"):
            continue
        if invisible(image, "#161618") or image.convert("RGBA").getchannel("A").getextrema()[0] == 255:
            data = data.replace(f',"logo":{json.dumps(file.name)}', "")
            print("blank, dropped:", file.name)
        else:
            tile = Image.new("RGBA", image.size, "#161618")
            tile.alpha_composite(image.convert("RGBA"))
            tile.save(file.with_suffix(".webp"), "WEBP", lossless=True)
            data = data.replace(json.dumps(file.name), json.dumps(file.with_suffix(".webp").name))
            print("pale, now on dark:", file.name)
            if file.suffix == ".webp":
                continue
        Path("data.js").write_text(data, encoding="utf-8", newline="\n")
        file.unlink()
    Path("data.js").write_text(data, encoding="utf-8", newline="\n")
    return data


if __name__ == "__main__":
    data = fix_pale(Path("data.js").read_text(encoding="utf-8"))
    files = [f for f in sorted(Path("logos").iterdir()) if f.suffix not in (".svg", ".webp")]
    with ProcessPoolExecutor(6) as pool:
        done = [(f, small) for f, small in zip(files, pool.map(shrink, files, chunksize=8)) if small]
    # New files first, then the list, then the old files: stopping halfway never breaks the site.
    for file, small in done:
        data = data.replace(json.dumps(file.name), json.dumps(file.with_suffix(".webp").name))
        file.with_suffix(".webp").write_bytes(small)
    Path("data.js").write_text(data, encoding="utf-8", newline="\n")
    for file, _ in done:
        file.unlink()
    print(f"{len(done)} of {len(files)} logos made smaller")
