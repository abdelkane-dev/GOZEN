import sys, glob, os
from PIL import Image, ImageDraw
d, names, outp = sys.argv[1], sys.argv[2].split(','), sys.argv[3]
ims = [(n, Image.open(f'{d}/{n}.png')) for n in names if os.path.exists(f'{d}/{n}.png')]
w, h = 390, 844; cols = min(len(ims), int(sys.argv[4]) if len(sys.argv) > 4 else 4); rows = (len(ims)+cols-1)//cols
S = Image.new('RGB', (cols*(w+10), rows*(h+30)), 'white'); dr = ImageDraw.Draw(S)
for i,(n,im) in enumerate(ims):
    x, y = (i%cols)*(w+10), (i//cols)*(h+30)
    S.paste(im.resize((w,h)), (x, y+24)); dr.text((x+4, y+6), n, fill='black')
S.save(outp)
