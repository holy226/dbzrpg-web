# encoding: UTF-8
# 제품 코드에 시험 분기를 넣지 않고 동일 코어에서 상태 표기 전후를 비교한다.
module QA9Badge
  IDS=(1..6).to_a+(8..25).to_a
  @before=true;@calls=0
  class << self;attr_accessor :before,:expected;end
  def self.observe(target,dest,source,rect)
    expected=@expected
    return unless expected
    id,x,y,bitmap=*expected
    slot=IDS.index(id)
    raise 'Status badge absolute placement mismatch' if QA9Copy.stage=='status-after' && [x,y]!=[0,64]
    raise 'Badge destination bitmap mismatch' unless target.equal?(bitmap)
    raise 'Badge destination layout mismatch' unless [dest.x,dest.y,dest.width,dest.height]==[x+2,y,60,32]
    raise 'Badge source layout mismatch' unless [rect.x,rect.y,rect.width,rect.height]==[slot*128,928,128,68]
    raise 'Badge source bitmap mismatch' unless source.equal?(WebCardArt.image)
    @calls+=1
    puts "[QA9_BADGE] class_id=#{id} slot=#{slot} dest=#{dest.x},#{dest.y},#{dest.width},#{dest.height} source=#{rect.x},#{rect.y},#{rect.width},#{rect.height}"
  end
  def self.grid
    QA9Copy.stage='badge-grid'
    sprite=Sprite.new;sprite.z=10000;sprite.bitmap=Bitmap.new(640,480)
    sprite.bitmap.fill_rect(0,0,640,480,Color.new(25,35,48))
    IDS.each_with_index do |id,index|
      raise 'Badge mapping mismatch' unless WebStatusBadge.slot(id)==index
      raise 'Badge draw missing' unless WebStatusBadge.draw(sprite.bitmap,id,12+(index%6)*102,16+(index/6)*96)
    end
    [0,7,26,-1].each { |id| raise 'Invalid badge mapping' unless WebStatusBadge.slot(id).nil? }
    QA9.capture('badges-24')
    sprite.bitmap.dispose;sprite.dispose
    puts "[QA9_BADGE_DONE] schools=#{IDS.size} observed_calls=#{@calls} mapping=ok placement=ok"
  end
  module Toggle
    def draw(target,id,x,y)
      return false if QA9Badge.before
      QA9Badge.expected=[id,x,y,target] if QA9Badge::IDS.include?(id)
      super
    ensure
      QA9Badge.expected=nil
    end
  end
  module Blit
    def stretch_blt(dest,source,rect,opacity=255)
      QA9Badge.observe(self,dest,source,rect)
      super
    end
  end
end
class << WebStatusBadge
  prepend QA9Badge::Toggle
end
Bitmap.prepend(QA9Badge::Blit)
