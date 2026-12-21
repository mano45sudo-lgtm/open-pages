"""Makes logos quick to load: python shrink-logos.py (needs Pillow). Run after update-data.mjs.
Stores each one as WebP, at most 180px wide, when that is smaller. Only JPEGs lose any detail. SVGs are left alone."""
import io, json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image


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


if __name__ == "__main__":
    data = Path("data.js").read_text(encoding="utf-8")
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
