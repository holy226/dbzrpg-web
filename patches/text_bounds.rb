# encoding: UTF-8
# 글꼴 크기와 원래 셀 기준 좌표는 유지한다. 투명 여백을 가진 별도 문자표에
# 셀 밖 잉크까지 보관하고 복사할 때 여백을 함께 합성한다.
module WebTextBounds
  FIGHT_LABEL_SIZE = 32
  FIGHT_LABEL_Y = -2
  PAD = 4
  def self.with_scope(value)
    previous = @scope
    @scope = value
    yield
  ensure
    @scope = previous
  end
  def self.with_menu(&block)
    with_scope(:menu, &block)
  end
  def self.with_glyph(&block)
    with_scope(:glyph, &block)
  end
  def self.scope
    @scope
  end

  def self.expanded(bitmap)
    return bitmap.instance_variable_get(:@web_text_expanded) if bitmap.instance_variable_get(:@web_text_expanded)
    padded=Bitmap.new(bitmap.width+PAD*2,bitmap.height+PAD*2)
    padded.blt(PAD,PAD,bitmap,Rect.new(0,0,bitmap.width,bitmap.height))
    padded.instance_variable_set(:@web_text_surface,true)
    bitmap.instance_variable_set(:@web_text_expanded,padded)
    padded
  end

  def self.make_atlas(original,bitmap,name)
    cells=WebImageText::MAPS[name]
    return unless cells
    columns=(original.width+15)/16
    atlas=Bitmap.new(columns*24,((original.height+15)/16)*24)
    atlas.instance_variable_set(:@web_text_surface,true)
    atlas.font=Font.new('Noto Sans KR',22)
    atlas.font.bold=false;atlas.font.italic=false;atlas.font.shadow=false
    atlas.font.outline=false if atlas.font.respond_to?(:outline=)
    regions={}
    cells.each do |position,label|
      x,y=position.map { |v| v*16 }
      next if x+16>original.width || y+16>original.height
      colors={}
      16.times do |dy|
        16.times do |dx|
          pixel=original.get_pixel(x+dx,y+dy)
          next if pixel.alpha<128
          color=[pixel.red.to_i,pixel.green.to_i,pixel.blue.to_i,pixel.alpha.to_i]
          colors[color]=(colors[color] || 0)+1
        end
      end
      next if colors.empty?
      palette=colors.sort_by { |color,count| -count }.map { |pair| pair[0] }
      fill=palette[0];background=nil
      if name=='数字英語' && position[0]<10 && position[1].between?(2,7)
        row=position[1]
        fill=row<=3 ? [255,255,255,255] : row<=5 ? [112,224,144,255] : [144,64,240,255]
        background=[144,64,240,255] if row==3
      end
      ax,ay=position.map { |v| v*24 }
      colored=name=='数字英語' && position[0]<10 && position[1].between?(2,7)
      atlas.font.size=colored ? (background ? 28 : 32) : 22
      atlas.fill_rect(ax+PAD,ay+PAD,16,16,Color.new(*background)) if background
      if palette.size>1 && !background
        atlas.font.color=Color.new(*palette.find { |color| color!=fill })
        [[-1,0],[1,0],[0,-1],[0,1]].each do |dx,dy|
          colored ? atlas.draw_text(ax+PAD-4+dx,ay+PAD-8+dy,24,32,label,1) : atlas.draw_text(ax+PAD+dx,ay+PAD-4+dy,16,24,label,1)
        end
      end
      atlas.font.color=Color.new(*fill)
      # 피해량처럼 색이 있는 숫자도 본문과 같은 크기로 쓴다. 바탕 상자가 있는 번호는 상자 안에 맞춘다.
      if colored
        atlas.draw_text(ax+PAD-4,ay+PAD-8,24,32,label,1)
        regions[[x,y]]=Rect.new(ax,ay,24,24)
        next
      end
      atlas.draw_text(ax+PAD,ay+PAD-4,16,24,label,1)
      regions[[x,y]]=Rect.new(ax,ay,24,24)
    end
    bitmap.instance_variable_set(:@web_glyph_atlas,atlas)
    bitmap.instance_variable_set(:@web_glyph_regions,regions)
  end

  def self.menu_regions(bitmap)
    WebImageText::MENU_REGIONS.map do |x,y,w,h,label|
      top=h;bottom=-1
      h.times do |dy|
        w.times do |dx|
          next unless bitmap.get_pixel(x+dx,y+dy).alpha>0
          top=[top,dy].min;bottom=[bottom,dy].max
        end
      end
      [x,y,w,h,top,bottom]
    end
  end

  def self.blit_menu(target,x,y,source,rect,opacity)
    regions=source.instance_variable_get(:@web_menu_regions)
    return false unless regions
    pieces=[]
    regions.each do |sx,sy,w,h,top,bottom|
      left=[rect.x,sx].max;right=[rect.x+rect.width,sx+w].min
      up=[rect.y,sy].max;down=[rect.y+rect.height,sy+h].min
      next unless right>left && down>up
      pieces << [left,up,right-left,down-up,sy+top,sy+bottom]
    end
    return false unless pieces.inject(0) { |sum,p| sum+p[2]*p[3] }==rect.width*rect.height
    # 게임이 칸보다 짧게 잘라 가도(예: 필살기 24px 칸을 20px만 복사) 그 칸 글자의 잉크 전체를 포함한다.
    pieces.map! do |left,up,w,h,ink_top,ink_bottom|
      next [left,up,w,h,ink_top,ink_bottom] if ink_bottom<ink_top
      top=[up,ink_top].min;bottom=[up+h-1,ink_bottom].max
      [left,top,w,bottom-top+1,ink_top,ink_bottom]
    end
    # 행마다 따로 옮기면 줄 간격이 달라진다. 모든 행을 같은 양만큼 옮겨 간격을 보존한다.
    lows=[];highs=[]
    pieces.each do |left,up,w,h,ink_top,ink_bottom|
      dy=y+up-rect.y
      highs << dy+[ink_top-up,0].max
      lows << dy+[ink_bottom-up,h-1].min
    end
    shift=0
    shift=-(lows.max-target.height+1) if lows.max>=target.height
    shift=-highs.min if highs.min+shift<0
    pieces.each do |left,up,w,h,ink_top,ink_bottom|
      yield x+left-rect.x,y+up-rect.y+shift,source,Rect.new(left,up,w,h),opacity
    end
    true
  end

  module ImageRedraw
    def redraw(original, name)
      result=WebTextBounds.with_scope(name == 'メニュー文字関係' ? :menu : :glyph) { super }
      if result!=original
        if name=='メニュー文字関係'
          result.instance_variable_set(:@web_menu_regions,WebTextBounds.menu_regions(result))
        else
          WebTextBounds.with_glyph { WebTextBounds.make_atlas(original,result,name) }
        end
      end
      result
    end
  end

  # 문자 조합의 라벨/숫자 판정이 끝난 뒤 원래 blt의 픽셀 복사만 확장한다.
  module ExpandedBlit
    def blt(x,y,source,rect,opacity=255)
      atlas=source.instance_variable_get(:@web_glyph_atlas)
      regions=source.instance_variable_get(:@web_glyph_regions)
      region=regions[[rect.x,rect.y]] if regions && rect.width==16 && rect.height==16
      if region
        overlay=WebTextBounds.expanded(self) if equal?($tec_mozi)
        overlay ||= instance_variable_get(:@web_text_expanded)
        overlay.blt(x,y,atlas,region,opacity) if overlay
        return super(x-PAD,y-PAD,atlas,region,opacity)
      end
      padded=source.instance_variable_get(:@web_text_expanded)
      if padded
        extended=Rect.new(rect.x,rect.y,rect.width+PAD*2,rect.height+PAD*2)
        overlay=instance_variable_get(:@web_text_expanded)
        overlay.blt(x,y,padded,extended,opacity) if overlay
        return super(x-PAD,y-PAD,padded,extended,opacity)
      end
      handled=WebTextBounds.blit_menu(self,x,y,source,rect,opacity) do |dx,dy,image,area,alpha|
        super(dx,dy,image,area,alpha)
      end
      return self if handled
      overlay=instance_variable_get(:@web_text_expanded)
      overlay.blt(x+PAD,y+PAD,source,rect,opacity) if overlay
      super
    end
  end

  module Drawing
    def blt(x,y,source,rect,opacity=255)
      # 합성 문자열의 오른쪽 끝을 contents 안에 맞춘다. 카드 수량과 상점의
      # 무한 수량처럼 원래 계산 좌표가 내용 폭보다 조금 큰 경우를 함께 처리한다.
      if source.equal?($tec_mozi) && x>=0 && rect.width<=width && x+rect.width>width
        x=width-rect.width
      end
      super(x,y,source,rect,opacity)
    end
    def draw_text(*args)
      overlay=instance_variable_get(:@web_text_expanded)
      overlay=WebTextBounds.expanded(self) if !overlay && equal?($tec_mozi) && @web_recoloring
      if overlay
        shifted=args.dup
        if shifted[0].is_a?(Rect)
          r=shifted[0];shifted[0]=Rect.new(r.x+PAD,r.y+PAD,r.width,r.height)
        else
          shifted[0]+=PAD;shifted[1]+=PAD
        end
        overlay.font=font.dup
        overlay.draw_text(*shifted)
      end
      super(*args)
    end

    def clear
      overlay=instance_variable_get(:@web_text_expanded)
      overlay.dispose if overlay && !overlay.disposed?
      @web_text_expanded=nil
      super
    end

    def clear_rect(*args)
      overlay=instance_variable_get(:@web_text_expanded)
      if overlay
        if args[0].is_a?(Rect)
          r=args[0];overlay.clear_rect(r.x+PAD,r.y+PAD,r.width,r.height)
        else
          x,y,w,h=*args;overlay.clear_rect(x+PAD,y+PAD,w,h)
        end
      end
      super
    end

    def fill_rect(*args)
      overlay=instance_variable_get(:@web_text_expanded)
      if overlay
        if args[0].is_a?(Rect)
          r=args[0];overlay.fill_rect(r.x+PAD,r.y+PAD,r.width,r.height,args[1])
        else
          x,y,w,h,color=*args;overlay.fill_rect(x+PAD,y+PAD,w,h,color)
        end
      end
      super
    end

    def set_pixel(x,y,color)
      overlay=instance_variable_get(:@web_text_expanded)
      overlay.set_pixel(x+PAD,y+PAD,color) if overlay
      super
    end

    def dispose
      [@web_text_expanded,@web_glyph_atlas].each { |bitmap| bitmap.dispose if bitmap && !bitmap.disposed? }
      @web_text_expanded=nil;@web_glyph_atlas=nil
      super
    end

    def change_tone(*args)
      # 재착색도 원래 22px 글자와 투명 여백을 사용한다.
      if equal?($tec_mozi) && @web_text_tiles && !@web_text_unmapped
        WebTextBounds.with_glyph { super }
      else
        super
      end
    end
  end
end
class << WebImageText
  prepend WebTextBounds::ImageRedraw
end
Bitmap.prepend(WebTextBounds::Drawing)
WebKanjiText::Blit.prepend(WebTextBounds::ExpandedBlit)

if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  battle = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Battle <') }
  raise 'Text bounds battle script missing' unless battle
  old = '@btl_menu_fight.src_rect = Rect.new(66, 9, 64, 16)'
  raise 'Text bounds fight sprite layout changed' unless battle[3].scan(old).size == 1
  # 작은 '싸우다' 표시는 메뉴용 큰 글자를 자르거나 줄이지 않고, 테두리 빈칸(배경 띠)을 96x26으로 넓히고 그 가운데에 28 크기 글자로 따로 그린다. 띠 중심(x+66, y+29)은 원래와 같다.
  label = "@btl_menu_fight.bitmap = Bitmap.new(96, 30)\n" \
          "    @btl_menu_fight.bitmap.font = Font.new('Noto Sans KR', WebTextBounds::FIGHT_LABEL_SIZE)\n" \
          "    @btl_menu_fight.bitmap.font.shadow = false\n" \
          "    @btl_menu_fight.bitmap.font.color = Color.new(0,0,0,255)\n" \
          "    @btl_menu_fight.bitmap.draw_text(0, WebTextBounds::FIGHT_LABEL_Y, 96, 34, '싸우다', 1)"
  battle[3].sub!(old, label)
  oldy = '@btl_menu_fight.y = Mainystr+22'
  raise 'Text bounds fight sprite y changed' unless battle[3].scan(oldy).size == 1
  battle[3].sub!(oldy, '@btl_menu_fight.y = Mainystr+14')
  oldx = '@btl_menu_fight.x = Mainxstr+34'
  raise 'Text bounds fight sprite x changed' unless battle[3].scan(oldx).size == 1
  battle[3].sub!(oldx, '@btl_menu_fight.x = Mainxstr+18')
  {'@btl_menu_fight_back.bitmap = Cache.picture("メニューたたかう_背景")' => '@btl_menu_fight_back.bitmap = Bitmap.new(96, 26)',
   '@btl_menu_fight_back.bitmap.fill_rect(0,0,64,18,@btl_menu_fight_back_color)' => '@btl_menu_fight_back.bitmap.fill_rect(0,0,96,26,@btl_menu_fight_back_color)',
   '@btl_menu_fight_back.x = Mainxstr+34' => '@btl_menu_fight_back.x = Mainxstr+18',
   '@btl_menu_fight_back.y = Mainystr+20' => '@btl_menu_fight_back.y = Mainystr+16'}.each do |from,to|
    raise "Text bounds fight back changed: #{from}" unless battle[3].scan(from).size == 1
    battle[3].sub!(from, to)
  end
  # 같은 z에서는 y가 작은 쪽이 먼저 그려져 배경 띠(y+16)에 가려질 수 있다. 글자를 한 층 위에 둔다.
  oldz = '@btl_menu_fight.z = 253'
  raise 'Text bounds fight sprite z changed' unless battle[3].scan(oldz).size == 1
  battle[3].sub!(oldz, '@btl_menu_fight.z = 254')
  # 같은 메뉴 행을 필드는 -5, 전투는 -3에 붙였다. 필드도 안전한 공통 기준을 쓴다.
  field=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Field_Main') }
  old='@mainwin.contents.blt(16 ,-5,picture,rect)'
  raise 'Text bounds field layout changed' unless field && field[3].include?(old)
  field[3].sub!(old,'@mainwin.contents.blt(16 ,-3,picture,rect)')
  status=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Status <') }
  old='rect = Rect.new(0, 192, 112, 128)'
  placement='@status_window.contents.blt(Status_lbx-16,Status_lby+96,picture,rect)'
  raise 'Text bounds status layout changed' unless status && status[3].include?(old) && status[3].include?(placement)
  # 다섯 개 24px 라벨만 복사한다. 다음 필살기 행의 윗부분은 복사 대상이 아니다.
  status[3].sub!(old,'rect = Rect.new(0, 192, 112, 120)')
  status[3].sub!(placement,'@status_window.contents.blt(Status_lbx-16,Status_lby+96,picture,rect)')
  command=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Window_Command <') }
  old='if $game_switches[73] == true #横に並べる'
  raise 'Text bounds command layout changed' unless command && command[3].include?(old)
  # 상점의 3열 창은 높이가 한 줄이므로 스위치와 무관하게 가로 배치해야 한다.
  command[3].sub!(old,'if @column_max > 1 || $game_switches[73] == true # 가로 명령 배치')
end
puts '[web-patch] Text bounds ready: glyph=22 menu=32 overflow=4 fight=full-row/2'
