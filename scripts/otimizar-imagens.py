"""Gera as imagens do site (public/img, public/brand) a partir de assets-originais/.
Uso (na raiz do projeto): python3 -I scripts/otimizar-imagens.py

Nunca recolore nem redesenha o logo: só recorta a margem transparente e converte."""
from pathlib import Path
from PIL import Image, ImageOps

ORIG = Path('assets-originais')
UP = ORIG / 'uploads'
OUT = Path('public/img')
BRAND = Path('public/brand')
OUT.mkdir(parents=True, exist_ok=True)
BRAND.mkdir(parents=True, exist_ok=True)

# nome no site -> arquivo original
FOTOS = {
    # a única foto real de obra entregue (enviada pelo cliente)
    'casa-entregue-anoitecer': ORIG / 'cliente/foto-casa-entregue-anoitecer.webp',
    # destaques da home (condomínio informado no site antigo)
    'alphaville-jacuhy': UP / '2024/08/01.jpeg',
    'alphaville-3-praias': UP / '2024/10/WhatsApp-Image-2024-09-30-at-18.36.18.jpeg',
    'jardins-veneza': UP / '2024/08/Imagem-1.jpeg',
    # renders enviados pelo cliente
    'projeto-concreto-ripado-piscina': ORIG / 'cliente/render-fachada-concreto-ripado-piscina.webp',
    'projeto-ripado-garagem-preta': ORIG / 'cliente/render-fachada-ripado-garagem-preta.webp',
    'projeto-marmore-preto-palmeiras': ORIG / 'cliente/render-fachada-marmore-preto-palmeiras.webp',
}
# grade "Todos os Imóveis" do site antigo, na mesma ordem (renders sem legenda)
GRADE = ['01-1.jpeg', '2.png', '079-frente.png', '3.png', '1.png', '2-1.png', '3-1.png', '4.png', '5.png',
         '6.png', '7.png', '8.png', '9.png', '10.png', '11.png', '12.png', '13.png', '14.png', '15.png', '16.png']
for i, f in enumerate(GRADE, 1):
    FOTOS[f'projeto-{i:02d}'] = UP / '2024/08' / f


def save(im: Image.Image, name: str, width: int, q: int = 80):
    im = im.copy()
    if im.width > width:
        im.thumbnail((width, width * 4), Image.LANCZOS)
    im.save(OUT / f'{name}-{width}.webp', 'WEBP', quality=q, method=6)
    return im.size


sizes = {}
for name, src in FOTOS.items():
    im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
    sizes[name] = im.size
    for w in (800, 1600):
        save(im, name, w)

# logos: recorta a margem transparente e salva em PNG (o original só existe em PNG)
LOGOS = {
    'logo-horizontal': UP / '2024/06/Marca-4.png',        # grafite + dourado, para fundo claro
    'logo-horizontal-branco': UP / '2024/06/Marca-2.png', # branco + dourado, para fundo escuro
}
for name, src in LOGOS.items():
    im = Image.open(src).convert('RGBA')
    im = im.crop(im.getbbox())
    im.thumbnail((640, 640), Image.LANCZOS)
    im.save(BRAND / f'{name}.png', optimize=True)
    print(name, im.size)

# favicon: símbolo sobre branco (arquivo original do cliente)
sym = Image.open(UP / '2024/07/3-1.png').convert('RGB')
for s in (32, 180, 192, 512):
    sym.resize((s, s), Image.LANCZOS).save(BRAND / f'favicon-{s}.png', optimize=True)

print(len(FOTOS), 'imagens convertidas')
for k, v in sizes.items():
    print(f'  {k}: {v[0]}x{v[1]}')
