# Draws the game's app icon as 32x32 pixel art and writes the PNG sizes the web app needs.
from PIL import Image
import sys, os
out = sys.argv[1]
G = [
"................................",
"................................",
"......................XXX.......",
".....................XPPXX......",
"..................XXXXPnnYY.....",
".................XpppPPPnX......",
"................XpppPPPPX.......",
".................XXpPPPX........",
"...................XXXX.........",
"......d...............S.........",
".....ddd..............S.........",
"...ddddddd......................",
"..ddddddddd..XXXXXXXXXSX........",
"..ddddddddd.XHHHHHSSSSSHX.......",
"..ddddddddmXGGGgXHHSSsSgGX......",
"mmmmmmmmmmXGGGGgXBBGsGGGgGXmmmmm",
"mmmmmmmmmXGGGGGgXBBGGGGGGgGXmmmm",
"mmmmmXXXXXXXXXXXXXXXXXXXXXXXXXmm",
"mmmmXHHHHHHHHHHHHHHHHHHHHHHHHHLX",
"mmmmXBBBBBBBBBBBBDBBBBBBBBBBBBLX",
"kkkkXBBBBBBBBBBBBDBBBBBBBBBBBBBX",
"kkkkXDBBXXXXBBBBBDBBBBBXXXXBBBDX",
"rrrrXDDXTTTTXDDDDDDDDDXTTTTXDDDX",
"rrrrrXXTThhTTXXXXXXXXXTThhTTXXXr",
"rrrrrrrTThhTTrrrrrrrrrTThhTTrrrr",
"rrrrrrrrTTTTrrrrrrrrrrrTTTTrrrrr",
"rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr",
"rrwwwwrrrrwwwwrrrrwwwwrrrrwwwwrr",
"rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr",
"rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr",
"rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr",
"rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr",
]
SKY = ["#ffe08a","#ffe08a","#ffd27a","#ffd27a","#ffc46a","#ffc46a","#ffb85c","#ffb85c","#fbaa52","#fbaa52","#f59c4a","#f59c4a","#ef8e44","#ef8e44","#e8803e","#e8803e","#e07438"]
C = {"X":"#2b1410","P":"#8c96aa","p":"#5a6074","n":"#3fa088","e":"#ffffff","Y":"#e8a040",
     "S":"#fbf6e6","s":"#c8bfa0","d":"#b8603a","m":"#a8482c","k":"#c8a27a","r":"#3b3640","w":"#f4e8c8",
     "B":"#d0202a","H":"#ff5a48","D":"#8a1218","G":"#8fd0f0","g":"#3c6a88","T":"#1c1418","h":"#c8c8c8","L":"#ffe066"}
assert len(G)==32 and all(len(r)==32 for r in G), [len(r) for r in G]
art = Image.new("RGB",(32,32))
for y,row in enumerate(G):
    for x,ch in enumerate(row):
        col = SKY[min(y,len(SKY)-1)] if ch=="." else C[ch]
        art.putpixel((x,y), tuple(int(col[i:i+2],16) for i in (1,3,5)))
BG = (0x2b,0x14,0x10)
def make(size, scale, name, bg=BG):
    im = Image.new("RGB",(size,size),bg)
    a = art.resize((32*scale,32*scale), Image.NEAREST)
    o = (size-32*scale)//2
    im.paste(a,(o,o)); im.save(os.path.join(out,name), optimize=True)
os.makedirs(out, exist_ok=True)
make(512,16,"icon-512.png")
make(192,6,"icon-192.png")

# Maskable icon (Android adaptive icons, e.g. Pixel launchers): the launcher crops it to a circle, squircle or
# rounded square, so it must be full-bleed. The 32x32 scene is extended to 48x48 (more sky above, more road below,
# wall, pavement and road continued at the sides) so no dark frame shows around a cut-off square, and the car and
# pigeon sit inside the central safe circle.
M, PAD = 48, 8
STRIPE = "rrwwwwrr"
def mchar(x, y):
    gx, gy = x - PAD, y - PAD
    if 0 <= gx < 32 and 0 <= gy < 32:
        return G[gy][gx]
    row = G[min(max(gy, 0), 31)]
    if gy < 0:
        return "."
    if gy == 27:
        return STRIPE[x % 8]
    return row[0]   # left edge of each row: sky, wall, pavement or road
mart = Image.new("RGB", (M, M))
for y in range(M):
    for x in range(M):
        ch = mchar(x, y)
        col = SKY[min(max(y - PAD, 0), len(SKY) - 1)] if ch == "." else C[ch]
        mart.putpixel((x, y), tuple(int(col[i:i+2], 16) for i in (1, 3, 5)))
def make_maskable(size, name):
    scale = -(-size // M)   # round up, then trim the edges evenly
    big = mart.resize((M * scale, M * scale), Image.NEAREST)
    o = (M * scale - size) // 2
    big.crop((o, o, o + size, o + size)).save(os.path.join(out, name), optimize=True)
make_maskable(512, "maskable-512.png")
make_maskable(192, "maskable-192.png")
make(180,5,"apple-touch-icon.png")
make(32,1,"favicon.png")
make(1024,32,"/tmp/icon-preview.png")
