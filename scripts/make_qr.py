"""Makes the website QR code (PNG for printing, SVG for scaling) and checks that it reads back correctly.
Run: python scripts/make_qr.py [url]   (needs: pip install segno opencv-python-headless)
"""
import os, sys
import cv2
import segno

URL = sys.argv[1] if len(sys.argv) > 1 else 'https://amaldo123.github.io/lanail/'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'qr')
os.makedirs(OUT, exist_ok=True)
INK, PAPER = '#21101a', '#ffffff'   # dark ink on white scans best; border is 4 modules, the standard quiet zone

# Error level H survives scuffs and creases on printed cards.
qr = segno.make(URL, error='h', boost_error=False)
qr.save(os.path.join(OUT, 'la-nail-studio-qr.svg'), scale=10, border=4, dark=INK, light=PAPER, xmldecl=False)
qr.save(os.path.join(OUT, 'la-nail-studio-qr.png'), scale=40, border=4, dark=INK, light=PAPER)

for name in ('la-nail-studio-qr.png',):
    img = cv2.imread(os.path.join(OUT, name))
    # Also try a small, noisy copy, the way a phone camera sees a printed card.
    small = cv2.resize(img, (260, 260), interpolation=cv2.INTER_AREA)
    for label, im in (('full size', img), ('260px', small)):
        got, _, _ = cv2.QRCodeDetector().detectAndDecode(im)
        print(f'{label:10} decodes to: {got!r}', 'OK' if got == URL else 'MISMATCH')
        if got != URL:
            sys.exit(1)
print(f'version {qr.version}, error level {qr.error.upper()}, {qr.symbol_size(scale=1, border=0)[0]}x{qr.symbol_size(scale=1, border=0)[1]} modules')
print('saved to', OUT)
