# encoding: UTF-8
# 경계 패치보다 아래에서 실제 코어에 전달되는 모든 문자표/메뉴 글꼴을 검사한다.
module QA8FontInvariant
  @calls=0
  @sizes={}
  def self.check(bitmap,args)
    scope=WebTextBounds.scope
    return unless scope
    rect=args[0].is_a?(Rect) ? args[0] : Rect.new(args[0],args[1],args[2],args[3])
    expected=scope==:menu ? (rect.height>=32 ? 36 : rect.height>=24 ? 32 : 28) : 22
    return if scope==:glyph && !(rect.width==16 && rect.height==24)
    raise "Font size regression: scope=#{scope} expected=#{expected} actual=#{bitmap.font.size}" unless bitmap.font.size==expected
    @calls+=1
    @sizes[expected]=(@sizes[expected] || 0)+1
  end
  def self.finish
    raise 'Font invariant did not observe glyphs' unless @calls>1000 && @sizes[22] && @sizes[36]
    puts "[QA8_FONT_INVARIANT] calls=#{@calls} glyph=22 menu=36 violations=0"
  end
  module Draw
    def draw_text(*args)
      QA8FontInvariant.check(self,args)
      super
    end
  end
end
WebKanjiText::Blit.include(QA8FontInvariant::Draw)
