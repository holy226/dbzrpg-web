# encoding: UTF-8
# 사용자 번들의 문자표를 읽는다. 게임 스크립트나 추출된 문자표를 배포하지 않는다.
# Cache의 같은 좌표를 교체하므로 output_mozi 외의 직접 blt도 함께 적용된다.
module WebImageText
  MAPS = {}
  SHEETS = {'suuzi_eigo'=>'数字英語', 'tokusyumozi'=>'文字_特殊',
            'enemy'=>'文字_enemy', 'skill'=>'文字_skill', 'item'=>'文字_item', 'etc'=>'文字_etc'}
  # 글리프가 아닌 메뉴 문구 아틀라스. 실제 그림과 호출 Rect를 대조한 영역만 교체한다.
  MENU_REGIONS = [
    [0,0,64,32,'이동'],[64,0,64,32,'싸우다'],[0,32,64,32,'메뉴'],[64,32,64,32,'메뉴'],
    [0,64,64,32,'맵'],[64,64,64,32,'도망'],
    [0,96,128,32,'능력치'],[128,96,128,32,'줄거리'],[256,96,128,32,'전투 기록'],
    [0,128,128,32,'카드'],[128,128,128,32,'S 콤보'],[256,128,128,32,'카드 합성'],
    [0,160,128,32,'세이브'],[128,160,128,32,'작전'],[256,160,128,32,'옵션'],
    [128,192,128,32,'오토'],[128,224,128,32,'매뉴얼'],
    [0,192,112,24,'전투력'],[0,216,112,24,'방어력'],[0,240,112,24,'스피드'],
    [0,264,112,24,'경험치'],[0,288,112,24,'레벨업까지'],[0,312,112,24,'필살기'],
    [0,336,112,20,'소모 KI'],[0,356,112,20,'횟수'],[0,376,112,20,'격파수'],
    [0,396,112,20,'고유 스킬'],[0,416,112,20,'추가 스킬']
  ]

  def self.read_map(source, ending = false)
    maps = {}
    seen = {}
    source.scan(/when "([^"\n]*)"([^\n]*)\n(.*?)(?=\n\s*(?:when |else\b))/m) do |character, note, body|
      next if character.empty? || seen[character]
      seen[character] = true
      x = body[/mozi_x = (\d+)/, 1]
      y = body[/mozi_y = (\d+|listnoy)/, 1]
      next unless x && y
      sheet = ending ? '文字_Z1_スタッフロール' : '文字_Z3'
      SHEETS.each { |flag, name| sheet = name if body.include?(flag + ' = true') } unless ending
      # 탁점은 별도 이미지이며 같은 칸의 한글을 일본어로 덮어쓰면 안 된다.
      next if body.include?('dakuten = true') || body.include?('handakuten = true')
      label = note[/#\s*([가-힣])/, 1] || character
      label = ' ' if ending && character == '_'
      maps[sheet] ||= {}
      maps[sheet][[x.to_i, y == 'listnoy' ? 3 : y.to_i]] ||= label
    end
    maps
  end

  def self.install(source)
    ordinary = source[/  def output_mozi .*?(?=  def output_ed_mozi)/m]
    ending = source[/  def output_ed_mozi .*?(?=  def output_technique_detail)/m]
    raise 'Image text source layout changed' unless ordinary && ending
    [read_map(ordinary), read_map(ending, true)].each do |maps|
      maps.each { |name, cells| MAPS[name] = (MAPS[name] || {}).merge(cells) }
    end
    # 직접 숫자 blt가 쓰는 흰색/녹색/보라색 행도 같은 숫자다.
    (0..9).each do |digit|
      # 두 번째 행은 HP/KI/LV/NO 등의 영문자이며 숫자 행이 아니다.
      [0,2,3,4,5,6,7].each { |row| MAPS['数字英語'][[digit, row]] = digit.to_s }
    end
    MAPS['数字英語'][[21,0]] = 'LV'
    # 원본 그림과 직접 헤더 Rect를 대조했다. 문자열용 B/P/O와 다른 중복 칸이다.
    {5=>'V',6=>'B',7=>'P',9=>'O'}.each { |column, letter| MAPS['数字英語'][[column,1]] = letter }
    raise 'Image text Korean mapping failed' unless MAPS['文字_Z3'][[35,0]] == '컨' && MAPS['文字_Z3'][[36,0]] == '트'
    puts "[web-patch] Image text mapping ready: #{MAPS.map { |name, cells| name + '=' + cells.size.to_s }.join(',')}"
  end

  # 한글 패치는 「을(를)」 같은 두 칸 조사를 안 쓰는 한글 두 글자로 적는다.
  # 앞말의 받침을 보고 조사 하나를 골라 띄어쓰기 없이 붙인다.
  PARTICLES = {'읈릀'=>['을','를'], '읁늕'=>['은','는'], '잋갗'=>['이','가']}
  # 0~9를 한국어로 읽었을 때 받침이 있는지 (영 일 이 삼 사 오 육 칠 팔 구)
  DIGIT_FINAL = [true,true,false,true,false,false,true,true,true,false]
  NORMALIZE = {'０'=>'0','１'=>'1','２'=>'2','３'=>'3','４'=>'4','５'=>'5','６'=>'6','７'=>'7','８'=>'8','９'=>'9'}

  def self.final_consonant?(word)
    word = word.to_s.gsub(/[０-９]/) { |c| NORMALIZE[c] }.sub(/[\s　！!？?。、．.,）)」』]+\z/, '')
    last = word[-1]
    return nil unless last
    code = last.ord
    return (code - 0xAC00) % 28 != 0 if code.between?(0xAC00, 0xD7A3)
    if last =~ /\d/
      digits = word[/\d+\z/]
      # 끝자리가 0이면 십·백·천·만으로 읽으므로 받침이 있다. 0 하나는 영.
      return true if digits.end_with?('0')
      return DIGIT_FINAL[last.to_i]
    end
    nil
  end

  def self.resolve_particles(text)
    return text unless text.is_a?(String)
    text = text.dup.force_encoding('UTF-8') if text.encoding == Encoding::ASCII_8BIT
    return text unless text.valid_encoding? && PARTICLES.keys.any? { |key| text.include?(key) }
    text.gsub(/[ 　]*(#{PARTICLES.keys.join('|')})/) do
      pair = PARTICLES[$1]
      before = $`
      final = final_consonant?(before)
      final.nil? ? pair[1] : (final ? pair[0] : pair[1])
    end
  end

  def self.redraw(original, name)
    cells = MAPS[name]
    cells = {} if name == 'メニュー文字関係'
    return original unless cells && !original.instance_variable_get(:@web_image_text_ready)
    # 파일 Bitmap에는 Hires 표면이 없으므로 크기 생성자로 Hires 표면을 만든다.
    # 원본의 미매핑 장식 칸도 보존한다. 픽셀 판독은 수정 전 원본에서만 한다.
    bitmap = Bitmap.new(original.width, original.height)
    bitmap.blt(0,0,original,Rect.new(0,0,original.width,original.height))
    original_font = bitmap.font
    begin
      bitmap.font = Font.new('Noto Sans KR', 22)
      bitmap.font.bold = false
      bitmap.font.italic = false
      bitmap.font.shadow = false
      bitmap.font.outline = false if bitmap.font.respond_to?(:outline=)
      cells.each do |position, label|
        x, y = position.map { |v| v * 16 }
        next if x + 16 > bitmap.width || y + 16 > bitmap.height
        colors = {}
        (0...16).each do |dy|
          (0...16).each do |dx|
            pixel = original.get_pixel(x + dx, y + dy)
            next if pixel.alpha < 128
            key = [pixel.red.to_i, pixel.green.to_i, pixel.blue.to_i, pixel.alpha.to_i]
            colors[key] = (colors[key] || 0) + 1
          end
        end
        next if colors.empty?
        palette = colors.sort_by { |color, count| -count }.map { |pair| pair[0] }
        fill = palette[0]
        # 숫자 효과 행은 배경색/외곽선을 보존해서 다시 그린다.
        background = nil
        if name == '数字英語' && position[0] < 10 && position[1].between?(2,7)
          row = position[1]
          fill = row <= 3 ? [255,255,255,255] : row <= 5 ? [112,224,144,255] : [144,64,240,255]
          background = [144,64,240,255] if row == 3
        end
        bitmap.clear_rect(x,y,16,16)
        bitmap.fill_rect(x,y,16,16,Color.new(*background)) if background
        # 16px 칸에 Noto의 행간을 포함하는 24px 사각형을 중앙 배치한다.
        if palette.size > 1 && !background
          outline = palette.find { |color| color != fill }
          bitmap.font.color = Color.new(*outline)
          [[-1,0],[1,0],[0,-1],[0,1]].each { |dx,dy| bitmap.draw_text(x+dx,y-4+dy,16,24,label,1) }
        end
        bitmap.font.color = Color.new(*fill)
        bitmap.draw_text(x,y-4,16,24,label,1)
      end
      if name == '数字英語'
        # 전투·숙련도·HP가 직접 잘라 쓰는 8px 폭 숫자는 16px 격자와 별도 영역이다.
        bitmap.font.color = Color.new(5,5,5,255)
        (0..9).each do |digit|
          [[160,8,12],[168,16,20]].each do |y,height,size|
            bitmap.clear_rect(digit*8,y,8,height)
            bitmap.font.size = size
            bitmap.draw_text(digit*8,y,8,height,digit.to_s,1)
          end
        end
      end
      if name == 'メニュー文字関係'
        bitmap.font.color = Color.new(0,0,0,255)
        MENU_REGIONS.each do |x,y,width,height,label|
          bitmap.clear_rect(x,y,width,height)
          bitmap.font.size = height >= 32 ? 36 : height >= 24 ? 32 : 28
          bitmap.draw_text(x,y,width,height,label)
        end
      end
      bitmap.instance_variable_set(:@web_image_text_ready, true)
      puts "[web-patch] Image text rendered: #{name} cells=#{cells.size} size=#{bitmap.width}x#{bitmap.height}"
    ensure
      bitmap.font = original_font
    end
    bitmap
  end

  module PictureCache
    def picture(filename)
      original = super
      replacement = WebImageText.redraw(original, filename)
      if replacement != original
        @cache['Graphics/Pictures/' + filename] = replacement
        original.dispose
      end
      replacement
    end
  end
end

if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  share = $RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].include?('def output_ed_mozi') }
  cache = $RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].match?(/^module Cache\s*$/) }
  raise 'Image text game scripts missing' unless share && cache
  WebImageText.install(share[3])
  particle_hook = /^  def output_mozi mozi\r?\n    mozi = convert_special_characters mozi\r?\n/
  raise 'Particle hook source changed' unless share[3].scan(particle_hook).size == 1
  share[3] = share[3].sub(particle_hook) { |found| found + "    mozi = WebImageText.resolve_particles(mozi)\n" }
  cache[3] += "\nclass << Cache\n  prepend WebImageText::PictureCache\nend\n"
end
