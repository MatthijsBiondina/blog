"""Build the atlas lettering with fontTools. Each string describes a row of square pixels."""
import json
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

# Rows 0–6 sit above the baseline. Row 7 holds descenders.
font_dir = Path(__file__).resolve().parents[1] / 'public' / 'assets' / 'fonts'
patterns = json.loads((font_dir / 'atlas-eight.json').read_text())
glyphs, metrics, cmap = {}, {}, {}
for char, bitmap in [('.notdef', ('####',) + ('#..#',)*5 + ('####','....')), *patterns.items()]:
    name = char if char == '.notdef' else f'uni{ord(char):04X}'
    width = len(bitmap[0])
    assert len(bitmap) == 8 and all(len(row) == width for row in bitmap)
    pen = TTGlyphPen(None)
    for row, mask in enumerate(bitmap):
        for col in range(width):
            if mask[col] == "#":
                x, y = col*128, (6-row)*128
                pen.moveTo((x,y)); pen.lineTo((x,y+128))
                pen.lineTo((x+128,y+128)); pen.lineTo((x+128,y)); pen.closePath()
    glyphs[name] = pen.glyph()
    metrics[name] = ((width+1)*128, 0)
    if len(char)==1:
        cmap[ord(char)] = name
font = FontBuilder(1024, isTTF=True)
font.setupGlyphOrder(list(glyphs))
font.setupCharacterMap(cmap)
font.setupGlyf(glyphs)
font.setupHorizontalMetrics(metrics)
font.setupHorizontalHeader(ascent=896, descent=-128)
font.setupNameTable(dict(familyName='Atlas Eight', styleName='Regular',
                         psName='AtlasEight-Regular', fullName='Atlas Eight Regular'))
font.setupOS2(sTypoAscender=896, sTypoDescender=-128, usWinAscent=896, usWinDescent=128)
font.setupPost()
font.save(font_dir / 'AtlasEight.ttf')
