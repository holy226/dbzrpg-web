# encoding: UTF-8
# 원래 팔레트와 22px 직접 렌더를 독립 기준으로 삼아 실제 Cache→문자 조합→blt를 검사한다.
module QA8OverflowProof
  def self.reference(original,name,position,label)
    x,y=position.map { |v| v*16 }
    ref=Bitmap.new(24,24)
    colors={}
    16.times do |dy|
      16.times do |dx|
        p=original.get_pixel(x+dx,y+dy)
        next if p.alpha<128
        key=[p.red.to_i,p.green.to_i,p.blue.to_i,p.alpha.to_i]
        colors[key]=(colors[key] || 0)+1
      end
    end
    if colors.empty?
      ref.blt(4,4,original,Rect.new(x,y,16,16))
      return ref
    end
    ref.font=Font.new('Noto Sans KR',22)
    ref.font.bold=false;ref.font.italic=false;ref.font.shadow=false
    ref.font.outline=false if ref.font.respond_to?(:outline=)
    if name=='数字英語' && position[1]==0 && position[0]<10
      ref.font.color=Color.new(5,5,5,255)
      ref.draw_text(4,0,16,24,label,2)
      return ref
    end
    palette=colors.sort_by { |color,count| -count }.map { |pair| pair[0] }
    fill=palette[0];background=nil
    if name=='数字英語' && position[0]<10 && position[1].between?(2,7)
      row=position[1]
      fill=row<=3 ? [255,255,255,255] : row<=5 ? [112,224,144,255] : [144,64,240,255]
      background=[144,64,240,255] if row==3
    end
    ref.fill_rect(4,4,16,16,Color.new(*background)) if background
    if palette.size>1 && !background
      ref.font.color=Color.new(*palette.find { |color| color!=fill })
      [[-1,0],[1,0],[0,-1],[0,1]].each { |dx,dy| ref.draw_text(4+dx,dy,16,24,label,1) }
    end
    ref.font.color=Color.new(*fill)
    ref.draw_text(4,0,16,24,label,1)
    ref
  end
  def self.run
    checked=0;previous=$tec_mozi
    WebImageText::MAPS.each do |name,cells|
      original=Bitmap.new('Graphics/Pictures/'+name)
      source=Cache.picture(name)
      cells.each do |position,label|
        x,y=position.map { |v| v*16 }
        next if x+16>source.width || y+16>source.height
        composition=Bitmap.new(32,32);$tec_mozi=composition
        composition.blt(0,8,source,Rect.new(x,y,16,16))
        actual=Bitmap.new(24,24)
        actual.blt(4,4,composition,Rect.new(0,8,16,16))
        ref=reference(original,name,position,label)
        mismatch=0
        24.times do |py|
          24.times do |px|
            a=actual.get_pixel(px,py);b=ref.get_pixel(px,py)
            mismatch+=1 if a.alpha!=b.alpha || (a.alpha>0 && [a.red,a.green,a.blue]!=[b.red,b.green,b.blue])
          end
        end
        raise "Overflow pipeline mismatch: #{name} #{position.inspect} #{label} pixels=#{mismatch}" unless mismatch==0
        composition.dispose;actual.dispose;ref.dispose
        checked+=1
        Graphics.update if checked%25==0
      end
      original.dispose
    end
    raise 'Overflow pipeline incomplete' unless checked==1039
    puts "[QA8_OVERFLOW_PROOF] cells=#{checked} size=22 rgba_mismatch=0"
  ensure
    $tec_mozi=previous
  end
end
