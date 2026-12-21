# encoding: UTF-8
# 게임 안의 모든 문장을 같은 크기(32)로 그린다.
# 게임은 한 글자를 16px 칸에 하나씩 찍거나 draw_text를 직접 부른다. 두 경로를 모두 모아 두었다가
# 화면을 갱신하기 직전에 한 줄씩 그린다. 그래야 같은 줄의 옆 글자를 알고 겹치지 않게 폭을 맞출 수 있다.
module WebUniformText
  SIZE = 32
  CELL = 16
  # 이 비율까지는 가로만 좁힌다. 더 좁은 자리는 글자 크기도 함께 줄인다.
  SQUEEZE = 0.7
  GAP = 3
  # left/right: 원래 칸의 양 끝, middle: 글자 줄의 가운데 y, align: 0 왼쪽 1 가운데 2 오른쪽
  Piece = Struct.new(:left, :right, :middle, :text, :align, :color, :natural)

  # '名前' 그림에 도트로 그려진 동료 이름. 한 줄이 16px이고 순서는 동료 번호 - 3이다.
  NAMES = ['손오공','피콜로','손오반','크리링','야무치','천진반','차오즈','치치','야지로베','베지터',nil,'손오공','청년','버독','트랭크스',
           '손오반','베지터','트랭크스','18호','17호','16호','무천도사','미래 오반','미래 오반','토마','세리파','토테포','펌브킨',nil,'버독']

  # '이름 ：값' 한 줄. 문장 속 쌍점은 건드리지 않는다.
  LABEL = /\A([^ 　：※「][^：※「]{0,13}?)[ 　]*：[ 　]*([^：]*)\z/

  @pending = []
  @widths = {}
  class << self
    attr_reader :pending

    def font(color, size = SIZE)
      result = Font.new('Noto Sans KR', size)
      result.bold = false; result.italic = false; result.shadow = false
      result.outline = false if result.respond_to?(:outline=)
      result.color = color
      result
    end

    def natural(text, size = SIZE)
      @widths.clear if @widths.size > 4000
      @widths[[text, size]] ||= begin
        @ruler = Bitmap.new(8, 8) if !@ruler || @ruler.disposed?
        @ruler.font = font(Color.new(0,0,0,255), size)
        @ruler.text_size(text).width
      end
    end

    # 한 칸 띄어쓰기는 보통 띄어쓰기로, 칸 맞춤용 연속 공백은 원래 폭과 비슷하게 둔다.
    def tidy(text)
      text.gsub(/　+/) { |run| run.size == 1 ? ' ' : '   ' * run.size }
    end

    # 대사 창은 선택지 커서 자리로 연속 공백을 쓰므로 한 칸짜리만 바꾼다.
    def tidy_message(text)
      text.gsub(/(?<!　)　(?!　)/, ' ')
    end

    # draw_text 문장에서 연속 공백이나 ' ：'로 맞춘 열을 [시작 위치, 문장]으로 나눈다.
    # 열 위치는 원래 글꼴 크기(20)로 잰 자리를 조금 넓혀 쓴다. 그래야 줄마다 쌍점이 같은 자리에 온다.
    def columns(text)
      result = []
      rest = 0
      text.scan(/[^ 　]+(?:[ 　](?![ 　：])[^ 　]+)*/) do
        found = $~
        gap = found.begin(0) > rest || result.empty?
        rest = found.end(0)
        prefix = found.pre_match
        result << [prefix.empty? ? 0 : (natural(prefix, 20) * 1.2).round, tidy(found[0])] if gap
      end
      result
    end

    # 같은 창에 놓인 '이름 ：값' 줄의 쌍점을 가장 긴 이름에 맞춰 한 열로 세우고, 따로 그린 값도 그 뒤에 붙인다.
    def align_columns(queue)
      marks = queue.select { |p| p.text.start_with?('：') && p.text.instance_variable_get(:@web_label_left) }
      marks.group_by { |p| p.text.instance_variable_get(:@web_label_left) }.each do |left,rows|
        column = rows.map(&:left).max
        rows.each do |mark|
          mark.right += column - mark.left
          mark.left = column
          next unless mark.text == '：'
          value = queue.select { |p| p.align == 0 && (p.middle - mark.middle).abs < 14 && p.left > left + 16 && !p.equal?(mark) }.min_by(&:left)
          next unless value
          shift = column + mark.natural - value.left
          value.left += shift
          value.right += shift
        end
      end
      # 수량 글자가 넓으면 쌍점을 왼쪽으로 옮겨 자리를 만든다.
      queue.each do |piece|
        next unless piece.align == 2
        mark = queue.select { |p| p.text == ':' && (p.middle - piece.middle).abs < 14 && p.left < piece.right && p.left > piece.right - 72 }.max_by(&:left)
        next unless mark
        room = piece.right - piece.natural - mark.natural - 2
        mark.left = room if mark.left > room
      end
    end

    # 칸마다 놓인 글자를 [시작 칸, 끝 칸, 문장, 정렬]로 묶는다.
    def runs(cells)
      result = []
      index = 0
      while index < cells.size
        if blank?(cells[index])
          index += 1
          next
        end
        start = index
        index += 1 while index < cells.size && !(blank?(cells[index]) && (index + 1 >= cells.size || blank?(cells[index + 1])))
        text = cells[start...index].map { |c| blank?(c) ? ' ' : c }.join.gsub('無限', '무한')
        if text =~ /\A[：:]( *(?:[0-9]+|무한))\z/
          # 목록의 ': 수량'은 쌍점을 제자리에 두고 수량을 칸 오른쪽에 맞춘다.
          result << [start, start + 1, ':', 0]
          result << [start + 1, index, $1.strip, 2] unless $1.strip.empty?
        elsif text =~ /\A[：:]\z/
          result << [start, index, ':', 0]
        else
          result << [start, index, text, text =~ /\A[0-9０-９]+\z/ ? 2 : 0]
        end
      end
      result
    end

    def blank?(cell)
      cell.nil? || cell == ' ' || cell == '　'
    end

    # 문자표에서 해석한 한글 이름을 우선한다. 일본어 별칭 글자도 같은 한글로 나온다.
    def cells(source)
      value = source.instance_variable_get(:@web_message_text)
      list = WebImageText.resolve_particles(value).split(//u)
      tiles = source.instance_variable_get(:@web_text_tiles)
      if tiles
        marked = {}
        tiles.each { |x,y,label| marked[x / CELL] = true if y < 0 }
        tiles.each do |x,y,label|
          index = x / CELL
          list[index] = label if y == 8 && index < list.size && !marked[index] && !blank?(label)
        end
      end
      list
    end

    def pieces(source, x, y)
      color = source.instance_variable_get(:@web_uniform_color) || Color.new(0,0,0,255)
      runs(cells(source)).map do |from,to,text,align|
        Piece.new(x + from * CELL, x + to * CELL, y + 16, text, align, color, natural(text))
      end
    end

    # 오른쪽 맞춤 글자가 실제로 시작하는 곳
    def edge(piece)
      case piece.align
      when 2 then piece.right - piece.natural
      when 1 then [piece.left, (piece.left + piece.right - piece.natural) / 2].max
      else piece.left
      end
    end

    # [그릴 x, 폭]
    def place(piece, others, limit)
      if piece.align == 2 && piece.right > limit
        piece = piece.dup
        piece.right = limit
      end
      row = others.select { |o| o != piece && (o.middle - piece.middle).abs < 14 }
      if piece.align == 2
        low = row.select { |o| o.align == 0 && o.left < piece.right && o.natural <= CELL }.map { |o| o.left + o.natural + 1 }.max || 0
        width = [piece.natural, piece.right - [low, 0].max].min
        [piece.right - width, width]
      elsif piece.align == 1
        width = [piece.natural, piece.right - piece.left].min
        [(piece.left + piece.right - width) / 2, width]
      else
        stop = row.map { |o| edge(o) }.select { |e| e > piece.left + CELL / 2 }.min
        high = [stop ? stop - GAP : limit, limit].min
        [piece.left, [piece.natural, high - piece.left].min]
      end
    end

    def draw(bitmap, piece, x, width)
      return if width < 2
      size = SIZE
      ratio = width.to_f / piece.natural
      size = [(SIZE * ratio / SQUEEZE).floor, 12].max if ratio < SQUEEZE
      bitmap.font = font(piece.color, size)
      # 32 크기 글자는 32px 상자의 6~26줄에 놓인다. 창 위아래 끝에서 획이 잘리지 않게 안으로 민다.
      y = [[piece.middle - 16, bitmap.height - 28].min, -7].max
      bitmap.draw_text(x, y, width, 32, piece.text)
    end

    def flush(bitmap)
      queue = bitmap.instance_variable_get(:@web_uniform_queue)
      return unless queue
      bitmap.instance_variable_set(:@web_uniform_queue, nil)
      @pending.delete_if { |b| b.equal?(bitmap) }
      return if bitmap.disposed?
      queue.each { |p| p.right = [p.right, bitmap.width].min if p.align == 2 }
      align_columns(queue)
      drawn = (bitmap.instance_variable_get(:@web_uniform_drawn) || []).reject do |old|
        queue.any? { |new| (new.middle - old.middle).abs < 14 && old.left < new.right && old.right > new.left }
      end
      all = drawn + queue
      # 전투 필살기 목록은 오른쪽에 소모 KI 숫자 칸을 남긴다.
      skill = bitmap.instance_variable_get(:@web_selection_kind) == :skill
      previous = bitmap.font.dup
      begin
        bitmap.instance_variable_set(:@web_uniform_busy, true)
        queue.each do |piece|
          x, width = place(piece, all, skill && piece.left < 160 ? 198 : bitmap.width)
          draw(bitmap, piece, x, width)
        end
      ensure
        bitmap.instance_variable_set(:@web_uniform_busy, false)
        bitmap.font = previous
      end
      bitmap.instance_variable_set(:@web_uniform_drawn, all)
    end

    def flush_all
      flush(@pending.last) until @pending.empty?
    end

    def add(bitmap, list)
      return if list.empty?
      queue = bitmap.instance_variable_get(:@web_uniform_queue)
      unless queue
        queue = []
        bitmap.instance_variable_set(:@web_uniform_queue, queue)
        @pending << bitmap
      end
      list.each do |piece|
        # 지우지 않고 같은 자리에 다시 쓰는 화면은 마지막 문장만 그린다.
        queue.delete_if { |old| old.middle == piece.middle && old.left == piece.left && old.text == piece.text }
        queue << piece
      end
    end

    def forget(bitmap)
      if bitmap.instance_variable_get(:@web_uniform_queue)
        bitmap.instance_variable_set(:@web_uniform_queue, nil)
        @pending.delete_if { |b| b.equal?(bitmap) }
      end
      bitmap.instance_variable_set(:@web_uniform_drawn, nil) if bitmap.instance_variable_get(:@web_uniform_drawn)
    end

    # 그림이나 배경이 대기 중인 글자 위에 놓이면 먼저 그려 원래 순서를 지킨다.
    # 지우기는 그 칸에 속한 글자만 버린다. 커진 글자의 끝이 옆줄에 걸친 것은 남기고 다시 그린다.
    def erase(bitmap, x, y, width, height)
      gone = lambda { |p| p.left < x + width && [p.right, p.left + p.natural].max > x && p.middle >= y && p.middle < y + height && p.left >= x - 1 }
      queue = bitmap.instance_variable_get(:@web_uniform_queue)
      queue.delete_if(&gone) if queue
      drawn = bitmap.instance_variable_get(:@web_uniform_drawn)
      return unless drawn
      drawn.delete_if(&gone)
      cut = drawn.select { |p| p.left < x + width && p.left + p.natural > x && p.middle + 10 > y && p.middle - 10 < y + height && !(p.middle >= y && p.middle < y + height) }
      return if cut.empty?
      drawn.delete_if { |p| cut.include?(p) }
      add(bitmap, cut)
    end

    def before_paint(bitmap, x, y, width, height)
      hit = lambda { |p| p.left < x + width && [p.right, p.left + p.natural].max > x && p.middle - 16 < y + height && p.middle + 16 > y }
      queue = bitmap.instance_variable_get(:@web_uniform_queue)
      flush(bitmap) if queue && queue.any?(&hit)
    end

    # 메뉴 제목 그림에서 잘라 온 칸을 글자로 바꾼다. 칸째 복사하면 커진 획의 끝이 잘린다.
    def menu(source, x, y, rect)
      return nil unless source.instance_variable_get(:@web_menu_regions)
      area = 0
      list = []
      WebImageText::MENU_REGIONS.each do |sx,sy,w,h,label|
        across = [rect.x + rect.width, sx + w].min - [rect.x, sx].max
        down = [rect.y + rect.height, sy + h].min - [rect.y, sy].max
        next unless across > 0 && down > 0
        area += across * down
        # 절반도 안 걸친 칸은 옆 칸의 자투리다.
        next if down * 2 < h || across * 2 < w
        left = x + sx - rect.x
        list << Piece.new(left, left + w, y + [sy - rect.y, 0].max + down / 2, label, 0, Color.new(0,0,0,255), natural(label))
      end
      area == rect.width * rect.height && !list.empty? ? list : nil
    end

    def name(source, rect)
      return nil unless source.instance_variable_get(:@web_name_sheet)
      return nil unless rect.x == 0 && rect.height == 16 && rect.y % 16 == 0 && rect.y >= 0
      NAMES[rect.y / 16]
    end

    # 숫자·영문 그림표의 검은 글자(HP, KI, LV, /)를 바로 찍는 칸
    def label(source, rect)
      sheet = source.instance_variable_get(:@web_text_sheet)
      return nil unless sheet == '数字英語' && rect.height == 16 && rect.y == 16 && rect.x % 16 == 0 && rect.width % 16 == 0
      map = WebImageText::MAPS[sheet]
      letters = (0...rect.width / 16).map { |i| map[[rect.x / 16 + i, 1]] }
      letters.all? ? letters.join.strip : nil
    end
  end

  module Paint
    def blt(x, y, source, rect, opacity = 255)
      return super if @web_uniform_busy
      WebUniformText.flush(source) if source.instance_variable_get(:@web_uniform_queue)
      unless equal?($tec_mozi)
        kind = @web_selection_kind
        if source.equal?($tec_mozi) && source.instance_variable_get(:@web_message_text) && rect.x == 0 && rect.y == 0 &&
           opacity == 255 && !@web_battle_message && kind != :help
          WebUniformText.add(self, WebUniformText.pieces(source, x, y))
          return self
        end
        list = opacity == 255 ? WebUniformText.menu(source, x, y, rect) : nil
        if list
          WebUniformText.add(self, list)
          return self
        end
        name = opacity == 255 ? WebUniformText.name(source, rect) : nil
        if name
          WebUniformText.add(self, [WebUniformText::Piece.new(x, x + name.size * 16, y + 8, name, 0, Color.new(0,0,0,255), WebUniformText.natural(name))])
          return self
        end
        label = opacity == 255 ? WebUniformText.label(source, rect) : nil
        if label && !label.empty?
          WebUniformText.add(self, [WebUniformText::Piece.new(x, x + rect.width, y + 8, label, 1, Color.new(0,0,0,255), WebUniformText.natural(label))])
          return self
        end
      end
      WebUniformText.before_paint(self, x, y, rect.width, rect.height) if @web_uniform_queue
      super
    end

    def draw_text(*args)
      return super if @web_uniform_busy || @web_drawing_digits || equal?($tec_mozi) || font.size != WebUniformText::SIZE
      if args[0].is_a?(Rect)
        box, text, align = args
        x, y, width, height = box.x, box.y, box.width, box.height
      else
        x, y, width, height, text, align = args
      end
      text = text.to_s
      if (align || 0) == 0 && (row = WebUniformText::LABEL.match(text))
        color = font.color.dup
        name = WebUniformText.tidy(row[1])
        long = WebUniformText.natural(name)
        value = '：' + WebUniformText.tidy(row[2]).strip
        value.instance_variable_set(:@web_label_left, x)
        middle = y + height / 2
        WebUniformText.add(self, [
          WebUniformText::Piece.new(x, x + long, middle, name, 0, color, long),
          WebUniformText::Piece.new(x + long + 6, x + long + 7, middle, value, 0, color, WebUniformText.natural(value))])
        return self
      end
      if (align || 0) == 0 && text =~ /\S[ 　]{2,}/ && text !~ /\A[ 　]/
        color = font.color.dup
        list = WebUniformText.columns(text).map do |left,part|
          WebUniformText::Piece.new(x + left, x + left + 1, y + height / 2, part, 0, color, WebUniformText.natural(part))
        end
        WebUniformText.add(self, list)
        return self
      end
      text = WebUniformText.tidy(text)
      return self if text.strip.empty?
      lead = text[/\A */].size
      color = font.color.dup
      if (align || 0) == 0 && lead > 0
        x += lead * 5
        width -= lead * 5
      end
      text = text.strip
      WebUniformText.add(self, [WebUniformText::Piece.new(x, x + width, y + height / 2, text, align || 0, color, WebUniformText.natural(text))])
      self
    end

    # 대사처럼 한 글자씩 나타나는 문장은 모으지 않고 바로 그린다.
    def web_draw_now(*args)
      @web_uniform_busy = true
      draw_text(*args)
    ensure
      @web_uniform_busy = false
    end

    def change_tone(red, green, blue, simplify = 1)
      WebUniformText.flush(self)
      @web_uniform_color = Color.new(red, green, blue, 255) if equal?($tec_mozi)
      super
    end

    def clear
      WebUniformText.forget(self) unless @web_uniform_busy
      super
    end

    def dispose
      WebUniformText.forget(self)
      super
    end

    def clear_rect(*args)
      web_uniform_area(args) unless @web_uniform_busy
      super
    end

    def fill_rect(*args)
      web_uniform_area(args) unless @web_uniform_busy
      super
    end

    def stretch_blt(*args)
      WebUniformText.flush(self)
      source = args.find { |a| a.is_a?(Bitmap) }
      WebUniformText.flush(source) if source
      super
    end

    def get_pixel(*args)
      WebUniformText.flush(self) if @web_uniform_queue
      super
    end

    def web_uniform_area(args)
      return if @web_drawing_digits || !(@web_uniform_queue || @web_uniform_drawn)
      if args[0].is_a?(Rect)
        box = args[0]
        WebUniformText.erase(self, box.x, box.y, box.width, box.height)
      else
        WebUniformText.erase(self, args[0], args[1], args[2], args[3])
      end
    end
  end

  module Screen
    [:update, :freeze, :transition, :wait, :fadein, :fadeout, :snap_to_bitmap].each do |name|
      next unless Graphics.respond_to?(name)
      define_method(name) do |*args|
        WebUniformText.flush_all
        super(*args)
      end
    end
  end

  # 문장 그림을 스프라이트에 바로 붙이는 장면도 같은 크기로 다시 그린다.
  module Picture
    def bitmap=(value)
      if value && value.equal?($tec_mozi) && !value.disposed? && value.instance_variable_get(:@web_message_text)
        list = WebUniformText.pieces(value, 0, 0)
        value.clear
        value.instance_variable_set(:@web_uniform_busy, true)
        list.each do |piece|
          x, width = WebUniformText.place(piece, list, value.width)
          WebUniformText.draw(value, piece, x, width)
        end
        value.instance_variable_set(:@web_uniform_busy, false)
        value.instance_variable_set(:@web_message_text, nil)
      end
      super
    end
  end
end
module WebUniformText
  module PictureCache
    def picture(filename)
      bitmap = super
      bitmap.instance_variable_set(:@web_name_sheet, true) if filename == '名前'
      bitmap
    end
  end
end
Bitmap.prepend(WebUniformText::Paint)
Sprite.prepend(WebUniformText::Picture)
class << Graphics
  prepend WebUniformText::Screen
end
Font.default_size = WebUniformText::SIZE

if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  # 창마다 따로 정한 17~18 크기를 없앤다.
  $RGSS_SCRIPTS.each do |entry|
    next unless entry[3].is_a?(String) && entry[3].include?('.contents.font.size = 1')
    entry[3] = entry[3].gsub(/(\.contents\.font\.size = )1[78](?:\.5)?(?=\s)/) { $1 + WebUniformText::SIZE.to_s }
  end
  cache = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].match?(/^module Cache\s*$/) }
  battle = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Battle <') }
  anime = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Battle_Anime <') }
  raise 'Uniform text game scripts missing' unless cache && battle && anime
  cache[3] += "\nclass << Cache\n  prepend WebUniformText::PictureCache\nend\n"
  # 전투 상태창의 숫자 줄은 16px 간격이라 커진 숫자가 붙는다. 상태 화면과 같은 18px로 벌리고 창을 14px 늘린다.
  raise 'Uniform text battle rows changed' unless battle[3].scan(/Chastelv\+(?:16|32|48|64)/).size == 16 && battle[3].scan(/Chasteyend = 196/).size == 1
  battle[3] = battle[3].gsub(/Chastelv\+(16|32|48|64)/) { 'Chastelv+' + ($1.to_i / 16 * 18).to_s }.sub('Chasteyend = 196', 'Chasteyend = 210')
  # 커진 이름의 받침이 얼굴 그림에 덮이지 않게 얼굴과 그 아래 줄을 3px 내린다.
  face = /(\*Chastex\) (?:\+ 48 - \(y-1\)\*16 )?,)18(,picturec,rect|\+48,picture,rect)/
  raise 'Uniform text battle face changed' unless battle[3].scan(face).size == 2 && battle[3].scan('Chastelv = 84').size == 1
  battle[3] = battle[3].gsub(face) { $1 + '21' + $2 }.sub('Chastelv = 84', 'Chastelv = 87')
  raise 'Uniform text turn row changed' unless battle[3].scan('contents.blt(0 ,-8 + 16,picture,rect)').size == 1
  battle[3] = battle[3].sub('contents.blt(0 ,-8 + 16,picture,rect)', 'contents.blt(-4 ,-8 + 18,picture,rect)')
  # 타이틀 메뉴처럼 줄 수에 꼭 맞춘 창은 마지막 줄이 위로 밀리므로 4px 늘린다.
  command = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Window_Command <') }
  raise 'Uniform text command window changed' unless command && command[3].scan('row_max * WLH + 32, spacing').size == 1
  command[3] = command[3].sub('row_max * WLH + 32, spacing', 'row_max * WLH + 36, spacing')
  # 상태 화면 마지막 줄(레벨업까지)의 획 아래가 잘리지 않게 위 창을 4px 늘리고 아래 창을 그만큼 줄인다.
  detail = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Status <') }
  raise 'Uniform text status window changed' unless detail && detail[3].scan(/Status_win_sizey = 244/).size == 1 && detail[3].scan(/Technique_win_sizey = 236/).size == 1
  detail[3] = detail[3].sub('Status_win_sizey = 244', 'Status_win_sizey = 248').sub('Status_backwin_sizey = 244', 'Status_backwin_sizey = 248').sub('Technique_win_sizey = 236', 'Technique_win_sizey = 232').sub(/(Technique_backwin_sizey = )236/) { $1 + '232' }
  # 기술 연출 화면의 HP·KI 네 줄도 같은 간격으로 벌리고 바탕을 그만큼 늘린다.
  status = anime[3][/^  def output_status\r?\n.*?(?=^  def output_runskill)/m]
  raise 'Uniform text anime status missing' unless status
  wide = status.gsub(/,(48|64|80)\+tyousei_y,pictureb,/) { ",#{{'48'=>50,'64'=>68,'80'=>86}[$1]}+tyousei_y,pictureb," }
  wide = wide.gsub(/(@@chastex\+68\+tyousei_x|@@enestex\+70\+tyousei_x),64\+tyousei_y,picture,/) { $1 + ',68+tyousei_y,picture,' }
  wide = wide.gsub(/(tyousei_x *,0\+(?:10|tyousei_y),118,)98,color/) { $1 + '106,color' }
  raise 'Uniform text anime rows changed' if wide == status || wide.scan('106,color').size != 2
  anime[3] = anime[3].sub(status) { wide }
  message = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Window_Message <') }
  raise 'Uniform text message script missing' unless message
  old = /contents\.draw_text\(@contents_x, @contents_y, 40, WLH, c\)\r?\n\s*c_width = contents\.text_size\(c\)\.width/
  raise 'Uniform text message layout changed' unless message[3].scan(old).size == 1
  message[3] = message[3].sub(old) { 'c_width = web_uniform_char(c)' }
  message[3] += <<'RUBY'

class Window_Message
  alias_method :web_uniform_convert, :convert_special_characters
  def convert_special_characters
    web_uniform_convert
    @text = WebUniformText.tidy_message(@text)
  end
  # 넘치는 줄은 줄 전체를 같은 비율로 좁힌다.
  def web_uniform_char(c)
    if @web_line_mark != [@contents_y, @line_count] || @contents_x <= ($game_message.face_name.empty? ? 0 : 112)
      @web_line_mark = [@contents_y, @line_count]
      rest = (c + @text[/\A[^\x00]*/].to_s).gsub(/\x01\[[0-9]+\]/, '').gsub(/[\x01-\x08]/, '')
      total = rest.split(//u).inject(0) { |sum, letter| sum + WebUniformText.natural(letter) }
      room = contents.width - @contents_x
      @web_line_ratio = total > room ? room.to_f / total : 1.0
    end
    width = WebUniformText.natural(c) * @web_line_ratio
    contents.web_draw_now(@contents_x.to_i, @contents_y, [width.ceil, 1].max, WLH, c) unless c == ' ' || c == '　'
    width
  end
end
RUBY
end
puts "[web-patch] Uniform text ready: size=#{WebUniformText::SIZE}"
