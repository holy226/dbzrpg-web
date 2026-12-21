# encoding: UTF-8
# 칸의 오른쪽 끝은 유지하고 연속 숫자를 한 문자열로 조판한다.
module WebTextRefinements
  def self.digit(source, rect)
    return nil unless source.instance_variable_get(:@web_numeric_sheet)
    return nil unless (rect.width == 16 && rect.height == 16 && rect.y == 0 && rect.x < 160 && rect.x % 16 == 0) ||
      (rect.width == 8 && [160,168].include?(rect.y) && rect.x < 80 && rect.x % 8 == 0)
    return nil if rect.x < 0
    (rect.x / rect.width).to_s
  end
  module PictureCache
    def picture(filename)
      bitmap = super
      bitmap.instance_variable_set(:@web_numeric_sheet, true) if filename == '数字英語'
      bitmap.instance_variable_set(:@web_text_sheet, filename) if WebImageText::MAPS.key?(filename)
      bitmap
    end
  end
  module Blit
    def clear
      @web_digit_run = nil
      @web_text_tiles = nil
      @web_text_unmapped = false
      super
    end
    def clear_rect(*args)
      @web_digit_run = nil unless @web_drawing_digits
      @web_text_unmapped = true if @web_text_tiles && !@web_drawing_digits
      super
    end
    def draw_text(*args)
      @web_digit_run = nil unless @web_drawing_digits
      @web_text_unmapped = true if @web_text_tiles && !@web_drawing_digits && !@web_recoloring
      super
    end
    def fill_rect(*args)
      @web_digit_run = nil
      @web_text_unmapped = true if @web_text_tiles
      super
    end
    def blt(x,y,source,rect,opacity=255)
      # 문자 조합 비트맵만 원래 글리프 좌표를 기억한다. 그림의 색 변환에는 관여하지 않는다.
      sheet = source.instance_variable_get(:@web_text_sheet)
      if equal?($tec_mozi) && sheet && rect.width == 16 && rect.height == 16 && opacity == 255
        label = WebImageText::MAPS[sheet][[rect.x/16,rect.y/16]]
        # 원래 output_mozi의 공백은 시트 바깥 (0,48)을 복사한다. 빈 칸을 유지한다.
        label = ' ' if !label && (rect.x >= source.width || rect.y >= source.height)
        (@web_text_tiles ||= []) << [x,y,label] if label
        @web_text_unmapped = true unless label
      elsif equal?($tec_mozi) && !@web_drawing_digits
        @web_text_unmapped = true
      end
      digit = WebTextRefinements.digit(source,rect) unless source.disposed?
      if digit && opacity == 255
        width = rect.width
        run = @web_digit_run
        # 다섯 자리 이상은 끝 두 자리만 8px 칸을 쓴다. 한 숫자로 묶어 같은 크기로 쓴다.
        if run && run[:source] == source && run[:y] == y && rect.height == run[:height] &&
           (x == run[:left]-width || x == run[:right])
          if x < run[:left]
            run[:text] = digit + run[:text]; run[:left] = x
          else
            run[:text] += digit; run[:right] += width
          end
        else
          run = {source:source,y:y,height:rect.height,left:x,right:x+width,text:digit}
        end
        wide = run[:right]-run[:left] >= run[:text].size*11
        previous = font.dup
        begin
          @web_drawing_digits = true
          clear_rect(run[:left],y,run[:right]-run[:left],rect.height)
          self.font = Font.new('Noto Sans KR',wide ? 32 : rect.y == 160 ? 12 : 20)
          font.bold = false; font.italic = false; font.shadow = false
          font.outline = false if font.respond_to?(:outline=)
          font.color = Color.new(5,5,5,255)
          # 각 칸에 가운데 정렬한 글자를 놓는 대신 전체 폭의 오른쪽에 붙인다.
          draw_text(run[:left],y+(wide ? -8 : 0),run[:right]-run[:left],wide ? 32 : rect.height,run[:text],2)
        ensure
          self.font = previous; @web_drawing_digits = false
        end
        @web_digit_run = run
        return self
      end
      @web_digit_run = nil
      label = WebKanjiText.label(source,rect)
      return super unless label && opacity == 255
      previous = font.dup
      begin
        self.font = Font.new('Noto Sans KR',36)
        font.bold = true; font.italic = false; font.shadow = false
        font.outline = false if font.respond_to?(:outline=)
        font.color = Color.new(0,0,0,255)
        draw_text(x,y-4,32,40,label,1)
      ensure
        self.font = previous
      end
      self
    end
    def change_tone(red,green,blue,simplify=1)
      # get_pixel/set_pixel 재착색이 Hires 글자를 저해상도로 되돌리던 경로를 피한다.
      return super unless equal?($tec_mozi) && @web_text_tiles && !@web_text_unmapped
      tiles = @web_text_tiles.dup
      previous = font.dup
      begin
        @web_recoloring=true
        clear
        self.font = Font.new('Noto Sans KR',22)
        font.bold=false; font.italic=false; font.shadow=false
        font.outline=false if font.respond_to?(:outline=)
        font.color=Color.new(red,green,blue,255)
        tiles.each { |x,y,label| draw_text(x,y-4,16,24,label,1) }
      ensure
        self.font=previous
        @web_text_tiles=tiles
        @web_recoloring=false
      end
      0
    end
  end
end
Bitmap.prepend(WebTextRefinements::Blit)
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  cache = $RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].match?(/^module Cache\s*$/) }
  raise 'Text refinement Cache script missing' unless cache
  cache[3] += "\nclass << Cache\n  prepend WebTextRefinements::PictureCache\nend\n"
end
