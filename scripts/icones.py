"""Gera os ícones PNG do app (rodar uma vez: python3 scripts/icones.py)."""
from PIL import Image, ImageDraw

VERDE = (31, 77, 53)
CLARO = (242, 245, 239)
LARANJA = (217, 83, 30)

def icone(tamanho, margem_segura=False):
    escala = 4
    s = tamanho * escala
    img = Image.new("RGB", (s, s), VERDE)
    d = ImageDraw.Draw(img)
    zona = 0.62 if margem_segura else 0.74
    r = s * zona / 2
    cx, cy = s / 2, s * 0.54
    largura = max(2, int(s * 0.085))
    # arco do velocímetro
    d.arc([cx - r, cy - r, cx + r, cy + r], start=150, end=390, fill=CLARO, width=largura)
    # ponteiro
    import math
    ang = math.radians(-35)
    px, py = cx + r * 0.72 * math.cos(ang), cy + r * 0.72 * math.sin(ang)
    d.line([cx, cy, px, py], fill=LARANJA, width=largura)
    rc = largura * 0.9
    d.ellipse([cx - rc, cy - rc, cx + rc, cy + rc], fill=CLARO)
    return img.resize((tamanho, tamanho), Image.LANCZOS)

icone(192).save("public/icon-192.png")
icone(512).save("public/icon-512.png")
icone(512, margem_segura=True).save("public/icon-512-maskable.png")
icone(180).save("public/apple-touch-icon.png")
