"""Convert a tightly framed, square portrait master to a native HUD sprite."""
import argparse

from PIL import Image, ImageFilter

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("master")
parser.add_argument("sprite")
args = parser.parse_args()

with Image.open(args.master) as master:
    face = master.convert("RGB").resize((32, 32), Image.Resampling.LANCZOS)
    # Restore local contrast around eyebrows, eyes and lips before palette reduction.
    face = face.filter(ImageFilter.UnsharpMask(radius=0.8, percent=120, threshold=3))
    face.quantize(colors=24, dither=Image.Dither.NONE).save(args.sprite, format="PNG")
