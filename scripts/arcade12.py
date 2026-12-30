"""Pack the supplied 3x4 sheets into one 12x27 transparent texture."""
from pathlib import Path
from zipfile import ZipFile
from io import BytesIO
import json
import numpy as np
from PIL import Image

W,H=300,126
sheet=Image.new('RGBA',(12*W,27*H))
for file in Path('materiales').glob('Basket_Arcade_*.zip'):
  with ZipFile(file) as z:
    for row,e in enumerate(json.loads(z.read('manifest.json'))['effects']):
        row=int(e['id'][:2])-1
        src=Image.open(BytesIO(z.read(e['file']))).convert('RGB')
        for n in range(12):
            x,y=n%3,n//3
            a=np.asarray(src.crop((round(x*src.width/3)+8,round(y*src.height/4)+7,
                round((x+1)*src.width/3)-8,round((y+1)*src.height/4)-7)),dtype=float)
            bg=np.median(a[::4,::4],axis=(0,1))
            # Remove the gray matte while retaining colored antialiasing.
            d=a-bg
            coverage=np.max(np.maximum(d/(255-bg),-d/bg),axis=2)
            alpha=np.clip((coverage-.14)/.72,0,1)
            rgb=np.clip(bg+d/np.maximum(.1,alpha[:,:,None]),0,255)
            tile=Image.fromarray(np.dstack((rgb,alpha*255)).astype('uint8'))
            sheet.paste(tile.resize((W,H),Image.Resampling.LANCZOS),(n*W,row*H))
for row,pattern in enumerate(['*ESP.png','*TOTAL FLASH.png'],25):
    src=Image.open(next(Path('materiales').glob(pattern))).convert('RGB')
    for n in range(9):
        x,y=n%3,n//3
        tile=src.crop((x*724+3,round(y*724/3)+2,x*724+721,round((y+1)*724/3)-2))
        sheet.paste(tile.resize((W,H),Image.Resampling.LANCZOS),(n*W,row*H))
sheet.save('public/vfx/arcade12.png')

Image.open(next(Path('materiales').glob('*3x3*.png'))).convert('RGB').save('public/models/publico9.png')
