"""The pictures of Twelve Yards' footballers and pitch, from CC0 sources (see twelve-yards-players.mjs): skins, hair, the shirt's folds, and grass.

  python3 tools/generators/twelve-yards-players.py <system assets> <ambientCG folder with Grass004 and Grass001>

Writes public/labs/twelve-yards/players/*.webp: skin-0 and skin-1 (the eye's picture put where the mouth's inside was), hair,
cloth (red and green: the folds' slope; blue: how much light gets in) and grass (colour, with its height as alpha).
"""
import os, sys
from PIL import Image, ImageFilter, ImageChops, ImageEnhance
A, G = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'labs', 'twelve-yards', 'players')
def save(im, name, q): p = os.path.join(OUT, name + '.webp'); im.save(p, quality=q, method=6, exact=True); print(name, im.size, os.path.getsize(p) // 1024, 'KB')
for k, f in enumerate(['young_caucasian_male/young_lightskinned_male_diffuse.png', 'young_african_male/young_darkskinned_male_diffuse.png']):
    save(Image.open(os.path.join(A, 'skins', f)).convert('RGB').resize((1024, 1024), Image.LANCZOS), f'skin-{k}', 82)
h = Image.open(os.path.join(A, 'hair/short02/short02_diffuse.png')).convert('RGBA')
g = ImageEnhance.Contrast(h.convert('L')).enhance(1.5); save(Image.merge('RGBA', (g, g, g, h.getchannel('A'))).resize((512, 512), Image.LANCZOS), 'hair', 70)
# (a shoe with nobody's mark on it: only its light and dark, which the game tints)
b = Image.open(os.path.join(A, 'clothes/shoes02/shoes02_diffuse.png')).convert('RGB').convert('L'); save(ImageEnhance.Brightness(ImageEnhance.Contrast(b).enhance(1.25)).enhance(1.9).resize((512, 512), Image.LANCZOS).convert('RGB'), 'boot', 72)
n = Image.open(os.path.join(A, 'clothes/male_casualsuit06/male_casualsuit06_normal.png')).convert('RGB'); a = Image.open(os.path.join(A, 'clothes/male_casualsuit06/male_casualsuit06_ao.png')).convert('L')
r, gg, _ = n.split(); save(Image.merge('RGB', (r, gg, a)).resize((1024, 1024), Image.LANCZOS), 'cloth', 86)
for name in ['Grass004', 'Grass001']:
    c = Image.open(f'{G}/{name}/{name}_1K-JPG_Color.jpg').convert('RGB'); d = Image.open(f'{G}/{name}/{name}_1K-JPG_Displacement.jpg').convert('L'); m = Image.open(f'{G}/{name}/{name}_1K-JPG_NormalGL.jpg').convert('RGB')
    if name == 'Grass004': save(Image.merge('RGBA', (*c.split(), d)).resize((512, 512), Image.LANCZOS), 'grass', 58); x, y, _ = m.split(); save(Image.merge('RGB', (x, y, Image.open(f'{G}/{name}/{name}_1K-JPG_AmbientOcclusion.jpg').convert('L'))).resize((512, 512), Image.LANCZOS), 'grass-slope', 62)
