# encoding: UTF-8
# 로컬 시험 번들 전용. 제품에는 넣지 않는다.
module ScreenAudit
  @tag = 'boot'
  @rows = []
  def self.tag; @tag; end
  def self.begin_scene(tag); @tag = tag; @rows = []; @bitmaps = {}; end
  def self.record(bitmap, args)
    if args[0].kind_of?(Rect)
      r = args[0]; x,y,w,h = r.x,r.y,r.width,r.height; text = args[1]; align = args[2] || 0
    else
      x,y,w,h,text = args[0,5]; align = args[5] || 0
    end
    return if text.to_s.empty?
    @bitmaps ||= {}; @bitmaps[bitmap.object_id] = bitmap
    s = bitmap.text_size(text.to_s)
    @rows << [bitmap.object_id,bitmap.width,bitmap.height,x,y,w,h,s.width,s.height,bitmap.font.size,align,text.to_s.gsub(/[\t\r\n]/,' ')]
  end
  def self.image_text(bitmap,x,y,source,r)
    label = source.instance_variable_get(:@screen_audit_label)
    return unless label
    @bitmaps ||= {}; @bitmaps[bitmap.object_id] = bitmap
    # 고정 칸의 공백까지 글자로 판정하지 않도록 원본 알파 픽셀을 검사한다.
    @ink_cache ||= {}
    key = [label,r.x,r.y,r.width,r.height]
    unless @ink_cache.has_key?(key)
      left = r.width; right = -1; top = r.height; bottom = -1
      (0...r.width).each do |xx|
        (0...r.height).each do |yy|
          sx=r.x+xx; sy=r.y+yy
          next if sx<0 || sy<0 || sx>=source.width || sy>=source.height
          if source.get_pixel(sx,sy).alpha > 0
            left=xx if xx<left; right=xx if xx>right; top=yy if yy<top; bottom=yy if yy>bottom
          end
        end
      end
      @ink_cache[key] = right<left ? nil : [left,top,right-left+1,bottom-top+1]
    end
    ink=@ink_cache[key]
    return unless ink
    @rows << [bitmap.object_id,bitmap.width,bitmap.height,x+ink[0],y+ink[1],ink[2],ink[3],ink[2],ink[3],16,0,'[image] '+label]
  end
  def self.clear(bitmap)
    @rows.reject! { |r| r[0]==bitmap.object_id } if @rows
  end
  def self.capture(tag)
    @rows.each { |r| puts (['[SA_TEXT]',tag]+r).join("\t") unless @bitmaps[r[0]].disposed? }
    # 렌더 명령 제출 후 다음 프레임에서 화면 캡처를 알린다.
    Graphics.transition(0)
    3.times { Graphics.update }
    puts "[SA_READY]\t#{tag}"
    18.times { Graphics.update; Input.update }
  end
  def self.scene(tag, source, action = nil)
    return unless ['05-item','11-shop','12-shop-buy','13-shop-sell','21-battle','22-battle-skills','23-scouter','24-result'].include?(tag) if $screen_audit_focus
    begin_scene(tag)
    scene = eval(source)
    $scene = scene
    scene.start
    eval(action, binding) if action
    2.times { Input.update; scene.update; Graphics.update } unless tag=='24-result'
    capture(tag)
  rescue Exception => e
    puts "[SA_ERROR]\t#{tag}\t#{e.class}\t#{e.message}\t#{e.backtrace[0,3].join('|')}"
  ensure
    begin; scene.terminate if scene; rescue Exception => e; puts "[SA_CLEANUP]\t#{tag}\t#{e.message}"; end
    # 장면 바깥에 남은 지도 전용 창도 시험 사이에 정리한다.
    [Window,Sprite,Viewport].each { |klass| ObjectSpace.each_object(klass) { |o| o.dispose unless o.disposed? } }
    Graphics.freeze
  end
end
class Bitmap
  alias_method :screen_audit_clear, :clear
  def clear
    ScreenAudit.clear(self)
    screen_audit_clear
  end
  alias_method :screen_audit_draw_text, :draw_text
  def draw_text(*args)
    ScreenAudit.record(self,args)
    screen_audit_draw_text(*args)
  end
  alias_method :screen_audit_blt, :blt
  def blt(x,y,source,r,*rest)
    ScreenAudit.image_text(self,x,y,source,r)
    screen_audit_blt(x,y,source,r,*rest)
  end
end
module Share
  alias_method :screen_audit_output_mozi, :output_mozi
  def output_mozi(text)
    result = screen_audit_output_mozi(text)
    $tec_mozi.instance_variable_set(:@screen_audit_label,text.to_s) if $tec_mozi
    result
  end
end
class Scene_Title
  def main
    load_database
    create_game_objects
    loader = Scene_File.new(false,true,false)
    File.open('Save1.rvdata','rb') { |f| loader.read_save_data(f) }
    # 보충 시험도 정상 타이틀처럼 첫 그래픽 갱신에서 preload 설치를 끝낸다.
    Graphics.update
    puts "[SA_SAVE]\tmap=#{$game_map.map_id}\tparty=#{$game_party.members.size}"
    $game_temp.background_bitmap = Bitmap.new(640,480)
    ScreenAudit.scene('01-map','Scene_Map.new')
    ScreenAudit.scene('02-menu','Scene_Menu.new')
    ScreenAudit.scene('03-status','Scene_Db_Status.new')
    ScreenAudit.scene('03b-status-skills','Scene_Db_Status.new','scene.instance_variable_set(:@display_skill_window,1); scene.send(:set_status_window_size)')
    ScreenAudit.scene('03c-skill-list','Scene_Db_Status.new','scene.instance_variable_set(:@display_skill_window,1); scene.send(:set_status_window_size); scene.instance_variable_set(:@window_state,3); scene.instance_variable_get(:@skill_list_window).visible=true; scene.instance_variable_get(:@party_window).visible=false; scene.send(:get_output_skill_list)')
    ScreenAudit.scene('04-skill','Scene_Skill.new(0)')
    ScreenAudit.scene('05-item','Scene_Item.new')
    ScreenAudit.scene('06-card','Scene_Db_Card.new')
    ScreenAudit.scene('07-equipment','Scene_Equip.new(0)')
    ScreenAudit.scene('08-options','Scene_Db_Option.new')
    ScreenAudit.scene('08b-options-middle','Scene_Db_Option.new','scene.instance_variable_set(:@cursor_state,15); scene.instance_variable_set(:@window_update_flag,true)')
    ScreenAudit.scene('08c-options-end','Scene_Db_Option.new','scene.instance_variable_set(:@cursor_state,35); scene.instance_variable_set(:@window_update_flag,true)')
    ScreenAudit.scene('09-save','Scene_File.new(true,false,false)')
    ScreenAudit.scene('10-load','Scene_File.new(false,false,false)')
    $game_temp.shop_goods = [[0,1],[0,2],[0,3],[0,4],[0,5]]
    $game_switches[73] = true
    ScreenAudit.scene('11-shop','Scene_Shop.new')
    $game_switches[73] = true
    ScreenAudit.scene('12-shop-buy','Scene_Shop.new','scene.instance_variable_get(:@dummy_window).visible=false; scene.instance_variable_get(:@buy_window).visible=true; scene.instance_variable_get(:@buy_window).active=true; scene.instance_variable_get(:@command_window).active=false; scene.instance_variable_get(:@status_window).visible=true; $game_variables[421]=2')
    $game_switches[73] = true
    ScreenAudit.scene('13-shop-sell','Scene_Shop.new','scene.instance_variable_get(:@dummy_window).visible=false; scene.instance_variable_get(:@sell_window).visible=true; scene.instance_variable_get(:@sell_window).active=true; scene.instance_variable_get(:@command_window).active=false; $game_variables[421]=3')
    ScreenAudit.scene('14-tactics','Scene_Db_Tactics_Menu.new')
    ScreenAudit.scene('15-members','Scene_Db_Member_change.new')
    ScreenAudit.scene('16-combo','Scene_Db_Scombo_Menu.new')
    ScreenAudit.scene('17-battle-history','Scene_Db_battle_history.new')
    ScreenAudit.scene('18-enemy-history','Scene_Db_enemy_history.new')
    ScreenAudit.scene('19-card-recipes','Scene_Db_card_compo_recipe.new')
    ScreenAudit.begin_scene('20-dialogue')
    message = Window_Message.new
    $game_message.texts = ['현재 세이브로 불러온 대화창 표시 점검입니다.', '손오공과 피콜로의 필살기, 아이템을 확인합니다.']
    80.times { message.update; Graphics.update; Input.update }
    ScreenAudit.capture('20-dialogue')
    message.dispose
    # 시험용 메모리의 적 상태만 준비한다. 세이브나 제품 게임 코드는 쓰지 않는다.
    $battleenemy = [1]; $battleenenum = 1; $enehp = [$data_enemies[1].maxhp]; $enemp = [$data_enemies[1].maxmp]
    $enedead = [false]; $enedeadchk = [false]; $eneselfdeadchk = [false]
    $chadeadchk = Marshal.load(Marshal.dump($chadead)); $WinState = 0; $Battle_MapID = 0
    update_party_detail_status 2
    ScreenAudit.scene('21-battle','Scene_Db_Battle.new')
    $WinState = 0
    $btl_MenuCursorState = 0; $MenuCursorState = 0; $CardCursorState = 0; $CursorState = 0
    ScreenAudit.scene('22-battle-skills','Scene_Db_Battle.new','scene.class.class_eval { class_variable_set(:@@battle_cha_cursor_state,0) }; scene.send(:create_btl_menu_window); scene.send(:create_tec_window); $WinState=6; scene.instance_variable_set(:@tecwinupdate_flag,true); scene.instance_variable_set(:@window_update_flag,true)')
    $WinState = 0
    ScreenAudit.scene('23-scouter','Scene_Db_Battle.new','scene.instance_variable_set(:@run_puthp,true); $run_scouter_ene[0]=true; scene.send(:output_back); class << scene; def update; end; end')
    $WinState = 0
    ScreenAudit.scene('24-result','Scene_Db_Battle.new','scene.send(:create_msg_window); $game_variables[38]=1; $enedead=[true]; class << scene; def input_loop_run; unless @audit_result_captured; @audit_result_captured=true; ScreenAudit.capture("24-battle-result"); end; end; end; scene.send(:chk_all_enemy_dead)')
    puts '[SA_DONE]'
    loop { Graphics.update; Input.update }
  end
end
