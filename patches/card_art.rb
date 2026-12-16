# encoding: UTF-8
# 한 장의 독립 PNG만 보관한다. native hires= 소유권 변경이나 프레임별 생성은 하지 않는다.
module WebCardArt
  # 생성 그림 정책 변경을 기존 번들의 패치 본문 대조에도 반영한다.
  REVISION = 17
  @image = nil
  def self.image
    @image = Bitmap.new('Hires/Graphics/Pictures/カード関係') if !@image || @image.disposed?
    @image
  end
  def self.sheet?(source)
    source && !source.disposed? && source.instance_variable_get(:@web_kanji_sheet)
  end
  module Blit
    def blt(x,y,source,rect,opacity=255)
      return super unless WebCardArt.sheet?(source)
      stretch_blt(Rect.new(x,y,rect.width,rect.height),WebCardArt.image,
        Rect.new(rect.x*2,rect.y*2,rect.width*2,rect.height*2),opacity)
    end
    def stretch_blt(dest,source,rect,opacity=255)
      return super unless WebCardArt.sheet?(source)
      super(dest,WebCardArt.image,Rect.new(rect.x*2,rect.y*2,rect.width*2,rect.height*2),opacity)
    end
  end
  # 스카우터의 직접 Sprite 경로도 독립 표면을 소유한다. 캐시 시트는 Sprite에 넘기지 않는다.
  module DirectSprite
    def bitmap=(source)
      @web_card_source = WebCardArt.sheet?(source) ? source : nil
      if @web_card_source
        @web_card_copy.dispose if @web_card_copy && !@web_card_copy.disposed?
        @web_card_copy = Bitmap.new(64,96)
        super(@web_card_copy)
      else
        super
      end
    end
    def src_rect=(rect)
      return super unless @web_card_source
      @web_card_copy.clear
      @web_card_copy.stretch_blt(Rect.new(0,0,rect.width,rect.height),WebCardArt.image,
        Rect.new(rect.x*2,rect.y*2,rect.width*2,rect.height*2))
      super(Rect.new(0,0,rect.width,rect.height))
    end
    def dispose
      super
      @web_card_copy.dispose if @web_card_copy && !@web_card_copy.disposed?
    end
  end
end
Bitmap.prepend(WebCardArt::Blit)
Sprite.prepend(WebCardArt::DirectSprite)
