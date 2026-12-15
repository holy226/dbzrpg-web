# encoding: UTF-8
# 사용자 원본 시트의 한자 칸만 목적지에 직접 그린다. 비트맵 소유권은 바꾸지 않는다.
module WebKanjiText
  SHEET = 'カード関係'
  # 6은 주황 아이콘, 25는 ZⅡ 그림이므로 글자로 대체하지 않는다.
  LABELS = ['火','亀','神','界','魔','惑',nil,'悟','超','造','北','術',
            '怒','無','闘','龍','気','助','防','仙','力','封','命','攻','食']

  def self.label(source, rect)
    return nil if source.disposed? || !source.instance_variable_get(:@web_kanji_sheet)
    return nil unless rect.y == 64 && rect.width == 32 && rect.height == 32
    return nil unless rect.x >= 0 && rect.x % 32 == 0
    LABELS[rect.x / 32]
  end

  module PictureCache
    def picture(filename)
      bitmap = super
      bitmap.instance_variable_set(:@web_kanji_sheet, true) if filename == WebKanjiText::SHEET
      bitmap
    end
  end

  module Blit
    def blt(x, y, source, rect, opacity = 255)
      label = WebKanjiText.label(source, rect)
      return super unless label
      # 현재 WASM draw_text는 글자 알파를 무시한다. 반투명 연출은 원래 blt로 보존한다.
      return super if opacity < 255
      # font=는 기존 native Font 객체 안에 값을 복사하므로 독립 복제본을 보관한다.
      previous = font.dup
      begin
        self.font = Font.new('Noto Sans KR', 36)
        font.bold = false
        font.italic = false
        font.shadow = false
        font.outline = false if font.respond_to?(:outline=)
        font.color = Color.new(0,0,0,255)
        # 원본 32px 칸의 가운데에 글리프를 놓고 Noto 행간을 보정한다.
        draw_text(x,y-4,32,40,label,1)
      ensure
        self.font = previous
      end
      self
    end
  end
end

Bitmap.prepend(WebKanjiText::Blit)
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  cache = $RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].match?(/^module Cache\s*$/) }
  raise 'Kanji text Cache script missing' unless cache
  cache[3] += "\nclass << Cache\n  prepend WebKanjiText::PictureCache\nend\n"
end
