"""한국어판 자료에서 비교용 그림만 local/에 추출한다."""
import io
import json
import struct
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'local/feedback/lane-hires-images'

def scale2x(image):
    image = image.convert('RGBA')
    w, h = image.size
    src, dst = image.load(), Image.new('RGBA', (w*2, h*2))
    pixels = dst.load()
    for y in range(h):
        for x in range(w):
            e = src[x, y]
            b, d = src[x, max(0,y-1)], src[max(0,x-1),y]
            f, g = src[min(w-1,x+1),y], src[x,min(h-1,y+1)]
            values = [e]*4
            if b != g and d != f:
                values = [d if d == b else e, f if b == f else e,
                          d if d == g else e, f if g == f else e]
            for i, value in enumerate(values):
                pixels[x*2+i%2,y*2+i//2] = value
    return dst

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    archive = ROOT.parent/'rpg-web/local/kopatch/Game.rgss2a'
    found = {}
    with archive.open('rb') as stream:
        assert stream.read(8) == b'RGSSAD\0\1'
        key = 0xdeadcafe
        while stream.tell() < archive.stat().st_size:
            length = struct.unpack('<I',stream.read(4))[0]^key
            key = (key*7+3)&0xffffffff
            raw = bytearray(stream.read(length))
            for i in range(length):
                raw[i] ^= key&255
                key = (key*7+3)&0xffffffff
            try:
                name = raw.decode('utf8')
            except UnicodeDecodeError:
                name = raw.decode('cp932')
            name = name.replace('\\','/')
            size = struct.unpack('<I',stream.read(4))[0]^key
            key = (key*7+3)&0xffffffff
            if name.startswith('Graphics/') and any(s in name for s in ['カード','漢字','文字','数字']):
                print(name, size)
            if name.startswith('Graphics/') and any(s in name for s in ['カード関係','顔カード','漢字']):
                data = bytearray(stream.read(size))
                bk = key
                for i in range(0,size,4):
                    for j in range(min(4,size-i)):
                        data[i+j] ^= (bk>>(8*j))&255
                    bk = (bk*7+3)&0xffffffff
                image = Image.open(io.BytesIO(data)).convert('RGBA')
                image.save(OUT/Path(name).name)
                found[name] = list(image.size)
            else:
                stream.seek(size,1)
    (OUT/'sources.json').write_text(json.dumps(found,ensure_ascii=False,indent=2),encoding='utf8')
    print(found)
    font = ImageFont.truetype(str(ROOT/'app/public/fonts/NotoSansKR-Regular.ttf'),20)
    sheet = Image.open(OUT/'カード関係.png').convert('RGBA')
    faces = Image.open(OUT/'顔カード.png').convert('RGBA')
    records = []
    for kind in ['cards','kanji']:
        panel = Image.new('RGB',((900 if kind=='kanji' else 600),5*180+70),'#eeeeee')
        draw = ImageDraw.Draw(panel)
        labels = [(20,'원본 최근접 2배'),(300,'Scale2x 2배')]
        if kind=='kanji': labels.append((600,'폰트 재작성 (MS YaHei)'))
        for x,label in labels:
            draw.text((x,10),label,font=font,fill='black')
        for i in range(5):
            row = [8,9,10,12,16][i]
            box = (0,row*64,64,row*64+64) if kind=='cards' else (i*32,64,i*32+32,96)
            source = (faces if kind=='cards' else sheet).crop(box)
            nearest = source.resize((source.width*2,source.height*2),Image.Resampling.NEAREST)
            scaled = scale2x(source)
            y = 70+i*180
            for x,img in [(30,nearest),(310,scaled)]:
                panel.paste(img,(x,y),img)
            if kind=='kanji':
                redraw = Image.new('RGBA',(64,64))
                glyph = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',56)
                ImageDraw.Draw(redraw).text((32,32),'火亀神界魔'[i],font=glyph,anchor='mm',fill='black')
                panel.paste(redraw,(620,y),redraw)
            records.append({'kind':kind,'index':i,'box':box})
        panel.save(OUT/('compare-'+kind+'.png'))
    (OUT/'comparison.json').write_text(json.dumps(records,ensure_ascii=False,indent=2),encoding='utf8')

if __name__ == '__main__':
    main()
