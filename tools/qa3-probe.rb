# encoding: UTF-8
# 실제 게임 장면과 실제 WASM의 GC·dispose를 검사하는 로컬 전용 계측이다.
module QA2
  def self.capture(tag)
    Graphics.transition(0)
    3.times { Graphics.update; Input.update }
    puts "[SA_READY] #{tag}"
    # 하네스가 캡처를 마친 뒤 확인 키를 눌러 다음 화면으로 넘긴다.
    loop { Graphics.update; Input.update; break if Input.trigger?(Input::C) }
    8.times { Graphics.update; Input.update }
  end
  def self.cleanup(scene)
    scene.terminate
    [Window,Sprite,Viewport].each { |k| ObjectSpace.each_object(k) { |o| o.dispose unless o.disposed? } }
    Graphics.freeze
  end
  def self.ink(bitmap)
    (0...bitmap.height).inject(0) { |n,y| n + (0...bitmap.width).count { |x| bitmap.get_pixel(x,y).alpha > 0 } }
  end
  def self.checks
    raise 'Missing kanji patch' unless defined?(WebKanjiText)
    source = Cache.picture(WebKanjiText::SHEET)
    raise 'Missing source marker' unless WebKanjiText.label(source,Rect.new(64,64,32,32)) == '神'
    # 원본 픽셀은 수정하지 않으며, 주황 아이콘·ZⅡ·부분 영역은 원래 blt로 보낸다.
    [Rect.new(192,64,32,32),Rect.new(800,64,32,32),Rect.new(0,64,16,32),Rect.new(0,0,32,32)].each do |r|
      raise 'Unexpected mapped region' if WebKanjiText.label(source,r)
    end
    other = Bitmap.new(32,32)
    raise 'Unrelated bitmap mapped' if WebKanjiText.label(other,Rect.new(0,64,32,32))
    other.dispose
    records=[]
    24.times do |round|
      target=Bitmap.new(64,64)
      target.font=Font.new('Noto Sans KR',18)
      target.font.bold=true; target.font.italic=true; target.font.color=Color.new(12,34,56,78)
      before=[target.font.name,target.font.size,target.font.bold,target.font.italic,target.font.color.red,target.font.color.alpha]
      index=round < 6 ? round : round+1
      label=WebKanjiText::LABELS[index]
      target.blt(16,16,source,Rect.new(index*32,64,32,32))
      raise 'No glyph pixels' unless ink(target)>20
      outside=0
      64.times { |y| 64.times { |x| outside+=1 if target.get_pixel(x,y).alpha>0 && !(x>=16 && x<48 && y>=16 && y<48) } }
      raise "Glyph outside tile: #{label} #{outside}" unless outside==0
      after=[target.font.name,target.font.size,target.font.bold,target.font.italic,target.font.color.red,target.font.color.alpha]
      raise "Font state changed: #{before.inspect} => #{after.inspect}" unless before==after
      target.clear
      target.blt(16,16,source,Rect.new(index*32,64,32,32),0)
      raise 'Zero opacity drew pixels' unless ink(target)==0
      target.blt(16,16,source,Rect.new(index*32,64,32,32),96)
      max_alpha=0
      64.times { |y| 64.times { |x| max_alpha=[max_alpha,target.get_pixel(x,y).alpha].max } }
      raise "Opacity ignored: #{max_alpha}" unless max_alpha>0 && max_alpha<=96
      target.dispose
      Cache.clear
      source=nil; target=nil
      GC.start
      source=Cache.picture(WebKanjiText::SHEET)
      raise 'Cache reload failed' if source.disposed?
      # get_pixel의 코어 진단이 로그를 밀어내므로 검사 종료 후 한꺼번에 출력한다.
      records << "[QA2_GC] round=#{round+1} glyph=#{label} opacity=#{max_alpha}"
      Graphics.update
    end
    source.dispose
    raise 'Disposed source mapped' if WebKanjiText.label(source,Rect.new(0,64,32,32))
    Cache.clear; GC.start
    records.each { |record| puts record }
    puts '[QA2_CHECKS] passed=24 font-restored=true opacity=true unmapped=true disposed=true'
  end
end
# 실제 창 contents의 그리기 호출과 원본 첫 칸의 픽셀을 조사한다.
module QA3Audit
  module Draw
    def set_pixel(*args)
      $qa3_tone_writes=($qa3_tone_writes || 0)+1 if $qa3_count_tone
      super
    end
    def blt(x,y,source,rect,opacity=255)
      qa3_record_blt(x,y,source,rect,opacity)
      super
    end
    def qa3_record_blt(x,y,source,rect,opacity=255)
      if !source.disposed? && opacity>0 && rect.height<=40 && (x<=0 || y<=0)
        minx=rect.width; miny=rect.height; ink=0
        # 첫 16px 칸만 검사한다. 빈 첫 칸은 내용 경계의 잘림을 만들지 않는다.
        [rect.height,24].min.times do |py|
          [rect.width,16].min.times do |px|
            next unless source.get_pixel(rect.x+px,rect.y+py).alpha>0
            minx=[minx,px].min; miny=[miny,py].min; ink+=1
          end
        end
        (@qa3_blits ||= []) << [x,y,minx,miny,ink] if ink>0
      end
    end
    def draw_text(*args)
      if args[0].is_a?(Rect)
        r=args[0]; x=r.x; y=r.y; w=r.width; h=r.height; text=args[1]; align=args[2] || 0
      else
        x,y,w,h,text,align=*args; align ||= 0
      end
      @qa3_calls ||= []
      @qa3_calls << [x,y,w,h,text.to_s,font.dup,align] if text && !text.to_s.empty?
      super
    end
    def clear
      @qa3_calls=[]
      @qa3_blits=[]
      super
    end
  end
  def self.scan(tag)
    windows=0; candidates=0; touches=0; lost=0; records=[]
    ObjectSpace.each_object(Window) do |window|
      next if window.disposed? || !window.visible || window.openness==0 || !window.contents || window.contents.disposed?
      windows+=1
      (window.contents.instance_variable_get(:@qa3_blits) || []).uniq.each do |x,y,minx,miny,ink|
        candidates+=1
        hit=x+minx<=0 || y+miny<=0; cut=x+minx<0 || y+miny<0
        touches+=1 if hit; lost+=1 if cut
        records << "[QA3_EDGE] #{tag} window=#{window.class} image=true xy=#{x},#{y} ink_min=#{minx},#{miny} touch=#{hit} clipped=#{cut}"
      end
      calls=window.contents.instance_variable_get(:@qa3_calls) || []
      calls.each do |x,y,w,h,text,font,align|
        candidates+=1
        first=text.slice(/./m)
        next if first.strip.empty?
        # 첫 글자를 여백 안에 그려 왼쪽·위쪽 내용 경계에서 잃을 픽셀을 계산한다.
        @bounds ||= {}
        key=[first,font.name,font.size,font.bold,h]
        unless @bounds[key]
        ref=Bitmap.new(80,80); ref.font=font
        ref.draw_text(16,16,40,h,first)
        minx=80; miny=80; ink=0
        64.times do |py|
          64.times do |px|
            next unless ref.get_pixel(px,py).alpha>0
            minx=[minx,px-16].min; miny=[miny,py-16].min; ink+=1
          end
        end
        ref.dispose
        @bounds[key]=[minx,miny,ink]
        end
        minx,miny,ink=*@bounds[key]
        next if ink==0
        measure=Bitmap.new(1,1); measure.font=font
        advance=measure.text_size(text).width
        measure.dispose
        spare=[w-advance,0].max
        offset=align==1 ? spare/2 : align==2 ? spare : 0
        scale=advance>w && advance>0 ? w.to_f/advance : 1.0
        first_x=x+offset+minx*scale
        hit=first_x<=0 || y+miny<=0
        cut=first_x<0 || y+miny<0
        touches+=1 if hit; lost+=1 if cut
        records << "[QA3_EDGE] #{tag} window=#{window.class} first=#{first.inspect} align=#{align} xy=#{x},#{y} ink_min=#{minx},#{miny} touch=#{hit} clipped=#{cut}"
      end
    end
    records.uniq.each { |r| puts r }
    puts "[QA3_WINDOWS] #{tag} windows=#{windows} candidates=#{candidates} touches=#{touches} clipped=#{lost}"
  end
end
Bitmap.prepend(QA3Audit::Draw)
class Scene_Title
  def qa3_load
    create_game_objects
    loader=Scene_File.new(false,true,false)
    File.open('Save1.rvdata','rb') { |f| loader.read_save_data(f) }
    $cardi=[0,1,2,3,4,5]
    $game_temp.background_bitmap=Bitmap.new(640,480)
  end
  def qa3_scene(tag,scene)
    $scene=scene; scene.start
    2.times { Input.update; scene.update; Graphics.update }
    QA3Audit.scan(tag); QA2.capture(tag); QA2.cleanup(scene)
  end
  def qa3_message(tag,face=false,choice=false)
    $game_message.clear
    $game_switches[881]=true
    $game_message.face_name=$game_actors[$partyc[0]].face_name if face
    $game_message.face_index=$game_actors[$partyc[0]].face_index if face
    if face && $game_message.face_name.empty?
      # 원본에 표준 Faces가 없는 경우 실제 캐릭터 그림으로 얼굴 옆 대화 배치를 시험한다.
      $game_message.face_name='qa3-face'
    end
    $game_message.texts=['손오공「첫 글자와 위쪽 경계를 확인한다.」','선택지를 확인한다.']
    if choice
      $game_message.choice_start=1; $game_message.choice_max=2
      $game_message.texts=['선택한다.','첫 번째 선택지','두 번째 선택지']
    end
    message=Window_Message.new
    120.times { message.update; Graphics.update; Input.update }
    QA3Audit.scan(tag); QA2.capture(tag); message.dispose
  end
  def main
    load_database; Graphics.update
    qa3_load
    QA3Checks.run
    [false,true].each do |enabled|
      $qa3_enabled=enabled
      tag=enabled ? 'after' : 'before'
      qa3_load
      qa3_scene(tag+'-field',Scene_Map.new)
      qa3_load
      qa3_scene(tag+'-status',Scene_Db_Status.new)
      qa3_load
      qa3_scene(tag+'-cards',Scene_Db_Card.new)
      qa3_load
      $game_temp.shop_goods=[[0,1,0,0],[0,2,0,0]]
      qa3_scene(tag+'-shop',Scene_Shop.new)
      qa3_load
      qa3_message(tag+'-face',true)
      qa3_message(tag+'-choices',false,true)
      name=Window_NameEdit.new($game_actors[$partyc[0]],8)
      QA3Audit.scan(tag+'-name'); QA2.capture(tag+'-name'); name.dispose
      qa3_load
      message=Window_BattleMessage.new
      6.times { |i| message.add_instant_text("#{i+1}번째 전투 메시지의 첫 글자") }
      QA3Audit.scan(tag+'-scroll'); QA2.capture(tag+'-scroll'); message.dispose
      # 지도에서 전투 준비를 실행한다. 저장 파일에는 쓰지 않는다.
      qa3_load
      map=Scene_Map.new; $scene=map; map.start
      field=Field_Main.new
      field.Create_window
      $game_variables[13]=1; $game_variables[39]=0; $game_switches[10]=false
      puts '[QA3_STAGE] encounter'
      15.times { field.encounter; break if $game_temp.next_scene=='db_battle' }
      raise 'Encounter did not prepare battle' unless $game_temp.next_scene=='db_battle'
      QA2.cleanup(map)
      puts '[QA3_STAGE] battle-start'
      battle=Scene_Db_Battle.new; $scene=battle; battle.start
      puts '[QA3_STAGE] battle-update'
      2.times { Input.update; battle.update; Graphics.update }
      QA3Audit.scan(tag+'-battle'); QA2.capture(tag+'-battle')
      $run_scouter_ene=Array.new($battleenenum,true); $WinState=0
      # Input::X를 길게 누른 상태로 실제 표시 분기를 실행한다.
      $qa3_x=true
      12.times { Input.update; battle.update; Graphics.update }
      QA3Audit.scan(tag+'-scouter'); QA2.capture(tag+'-scouter'); $qa3_x=false
      $qa3_result_tag=tag+'-result'
      # 전투 결과 진입 때 원래 생성되는 메시지 창을 준비한다.
      battle.create_msg_window if !battle.instance_variable_get(:@msg_window)
      anime=Scene_Db_Battle_Anime.allocate
      anime.instance_variable_set(:@status_window,battle.instance_variable_get(:@status_window))
      anime.instance_variable_set(:@attackcourse,0)
      anime.instance_variable_set(:@battledamage,1234)
      Scene_Db_Battle_Anime.class_variable_set(:@@enestex,0)
      $game_variables[29]=0
      anime.output_battle_damage
      QA3Audit.scan(tag+'-damage'); QA2.capture(tag+'-damage')
      $game_variables[38]=1; $enedead=Array.new($battleenenum,true)
      battle.chk_all_enemy_dead
      QA2.cleanup(battle)
    end
    $qa3_enabled=true
    QA3Checks.run
    QA2.checks
    puts '[QA3_LIFETIME] passed=24'
    puts '[SA_DONE]'
    loop { Graphics.update; Input.update }
  end
end
module QA3Input
  def press?(key)
    return true if $qa3_x && key==Input::X
    super
  end
end
class << Input
  prepend QA3Input
end
# 기존 QA2 패치는 전후 모두 켜 두고 이번 보정만 끈다.
module QA3Toggle
  def change_tone(red,green,blue,simplify=1)
    return Hn_Rg_Bitmap.change_tone(self,red,green,blue,simplify) if $qa3_enabled==false
    super
  end
  def blt(*args)
    if $qa3_enabled==false
      qa3_record_blt(*args)
      return WebKanjiText::Blit.instance_method(:blt).bind(self).call(*args)
    end
    super
  end
end
Bitmap.prepend(QA3Toggle)
# 대화 이벤트의 동기 대기가 화면 시험을 막지 않도록 전투 준비의 공통 이벤트만 제외한다.
# 전투 로직 전체를 재현한 플레이 시험으로 해석하지 않는다.
class Scene_Db_Battle
  def run_common_event(number)
    puts "[QA3_SETUP_EVENT] skipped=#{number}"
  end
  def input_loop_run
    if $qa3_result_tag
      QA3Audit.scan($qa3_result_tag); QA2.capture($qa3_result_tag); $qa3_result_tag=nil
    end
    true
  end
end
class Window_Message
  alias_method :qa3_draw_face, :draw_face
  def draw_face(name,index,x,y,size=96)
    return qa3_draw_face(name,index,x,y,size) unless name=='qa3-face'
    # 실제 상태 화면의 캐릭터 그림을 그대로 사용하며 자산은 local 시험 번들에만 있다.
    rect,picture=set_character_face(0,$partyc[0]-3)
    contents.blt(x,y,picture,rect)
  end
end
module QA3Checks
  def self.columns(bitmap,width)
    (0...width).select { |x| (0...48).any? { |y| bitmap.get_pixel(x,y).alpha>0 } }
  end
  def self.gap(columns)
    columns.each_cons(2).map { |a,b| b-a-1 }.max || 0
  end
  def self.run
    source=Cache.picture('数字英語'); kanji=Cache.picture(WebKanjiText::SHEET)
    rows=[]
    [false,true].each do |enabled|
      $qa3_enabled=enabled
      target=Bitmap.new(80,64)
      target.font=Font.new('Noto Sans KR',18); target.font.bold=true
      old=[target.font.size,target.font.bold]
      target.blt(16,8,source,Rect.new(0,0,16,16))
      target.blt(0,8,source,Rect.new(128,0,16,16))
      columns=columns(target,40)
      raise 'Numeric font leaked' unless old==[target.font.size,target.font.bold]
      digits_gap=gap(columns)
      target.clear; target.blt(16,16,kanji,Rect.new(64,64,32,32))
      ink=QA2.ink(target)
      target.clear
      $tec_mozi=target
      target.blt(0,8,source,Rect.new(128,0,16,16))
      # 원본의 전각 공백 경로를 함께 검사한다.
      target.blt(16,8,Cache.picture('文字_Z3'),Rect.new(0,48,16,16))
      $qa3_tone_writes=0; $qa3_count_tone=true
      target.change_tone(255,120,48)
      $qa3_count_tone=false
      tone_writes=$qa3_tone_writes
      if enabled
        target.draw_text(40,32,32,24,'A')
        raise 'Text did not reset digit run' if target.instance_variable_get(:@web_digit_run)
        target.blt(0,8,source,Rect.new(0,0,16,16))
        target.fill_rect(70,50,1,1,Color.new(10,20,30,255))
        raise 'Fill did not reset digit run' if target.instance_variable_get(:@web_digit_run)
        $qa3_tone_writes=0; $qa3_count_tone=true
        target.change_tone(255,120,48)
        $qa3_count_tone=false
        raise 'Modified composition incorrectly redrawn' unless $qa3_tone_writes>0 && target.get_pixel(70,50).alpha>0
        raise 'Tone used low-resolution pixels' unless tone_writes==0
        [[160,8],[168,16]].each do |row,height|
          target.clear
          target.blt(8,8,source,Rect.new(0,row,8,height))
          target.blt(0,8,source,Rect.new(64,row,8,height))
          run=target.instance_variable_get(:@web_digit_run)
          raise 'Small digit run alignment failed' unless run[:text]=='80' && run[:right]==16
          occupied=columns(target,24)
          raise 'Small digit pixels missing or outside columns' unless occupied.size>4 && occupied.max<16 && gap(occupied)<=3
        end
        other=Bitmap.new(32,32)
        other.blt(0,8,source,Rect.new(0,0,16,16))
        raise 'Unrelated bitmap has composition metadata' if other.instance_variable_get(:@web_text_tiles)
        other.dispose
      end
      rows << [digits_gap,ink,tone_writes]
      target.dispose
    end
    rows.each_with_index { |row,i| puts "[QA3_METRICS] enabled=#{i==1} digit_gap=#{row[0]} kanji_ink=#{row[1]} tone_pixel_writes=#{row[2]}" }
    raise 'Digit spacing did not improve' unless rows[1][0]<rows[0][0]
    raise 'Kanji weight did not increase' unless rows[1][1]>rows[0][1]
    raise 'Tone baseline was not exercised' unless rows[0][2]>0
    $qa3_enabled=true
    puts '[QA3_CHECKS] spacing=true bold=true font-restored=true small-digits=true tone=true'
  end
end
