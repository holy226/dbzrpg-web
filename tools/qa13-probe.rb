# encoding: UTF-8
# 전후 비교와 10분 반복 검증을 위한 로컬 전용 계측이다.
module QA7
  def self.frame
    now=Time.now.to_f
    if @mode!=$qa7_mode || !@started
      @mode=$qa7_mode;@started=now;@frames=0
    end
    @frames+=1
    if now-@started>=2
      puts "[QA7_FRAME] [WP_FRAME] mode=#{@mode} frames=#{@frames} ms=#{(now-@started)*1000} scene=#{$scene.class}"
      @started=now;@frames=0
    end
  end
  def self.capture(tag)
    auto=$qa10_auto;$qa10_auto=false
    Graphics.transition(0)
    3.times { Graphics.update; Input.update }
    puts "[SA_READY] #{tag}"
    loop { Graphics.update; Input.update; break if Input.trigger?(Input::C) }
    8.times { Graphics.update; Input.update }
    $qa10_auto=auto
  end
  def self.cleanup(scene)
    scene.terminate
    [Window,Sprite,Viewport].each { |k| ObjectSpace.each_object(k) { |o| o.dispose unless o.disposed? } }
    Graphics.freeze
  end
  module Toggle
    def blt(x,y,source,rect,opacity=255)
      return super unless $qa7_mode && $qa7_mode!='after' && source && !source.disposed? && source.instance_variable_get(:@web_kanji_sheet)
      if $qa7_mode=='before'
        return WebTextRefinements::Blit.instance_method(:blt).bind(self).call(x,y,source,rect,opacity)
      end
      source.instance_variable_set(:@web_kanji_sheet,false)
      begin
        WebTextRefinements::Blit.instance_method(:blt).bind(self).call(x,y,source,rect,opacity)
      ensure
        source.instance_variable_set(:@web_kanji_sheet,true)
      end
    end
  end
end
Bitmap.prepend(QA7::Toggle)
class << WebCardArt
  alias_method :qa7_sheet, :sheet?
  def sheet?(source)
    return false if $qa7_mode && $qa7_mode!='after'
    qa7_sheet(source)
  end
end
class << Graphics
  alias_method :qa7_update, :update
  def update
    result=qa7_update;QA7.frame;result
  end
end
class Scene_Title
  def qa7_load
    create_game_objects
    loader=Scene_File.new(false,true,false)
    File.open('Save1.rvdata','rb') { |f| loader.read_save_data(f) }
    $carda=[0,1,2,3,6,7]; $cardg=[7,6,5,4,1,0]; $cardi=[0,1,2,3,4,5]
    $game_temp.background_bitmap=Bitmap.new(640,480)
  end
  def qa7_scene(tag,scene)
    $scene=scene; scene.start
    2.times { Input.update; scene.update; Graphics.update }
    QA7.capture(tag);QA7.cleanup(scene)
  end
  def qa7_battle
    map=Scene_Map.new;$scene=map;map.start
    field=Field_Main.new;field.Create_window
    $game_variables[13]=1;$game_variables[39]=0;$game_switches[10]=false
    # 전투 발생 확률 때문에 계측이 무작위로 실패하지 않게 시드와 상한을 고정한다.
    srand(7)
    1000.times { field.encounter; break if $game_temp.next_scene=='db_battle' }
    raise 'Encounter failed' unless $game_temp.next_scene=='db_battle'
    QA7.cleanup(map)
    battle=Scene_Db_Battle.new;$scene=battle;battle.start
    2.times { Input.update;battle.update;Graphics.update }
    Graphics.transition(0)
    battle
  end
  def qa11_msg(battle,tag,lines)
    battle.create_msg_window if battle.instance_variable_get(:@msg_window).nil?
    w=battle.instance_variable_get(:@msg_window)
    w.contents.clear
    lines.each_with_index do |mozi,i|
      battle.send(:output_mozi,mozi)
      rect=Rect.new(0,0,16*mozi.split(//u).size,24)
      w.contents.blt(2,-2+i*32,$tec_mozi,rect)
    end
    QA7.capture(tag)
  end
  def qa12_story(tag)
    qa7_load
    $game_variables[43]=0
    story=Scene_Story_So_Far.new;$scene=story;story.start
    50.times { story.update;Graphics.update;Input.update }
    QA7.capture(tag+'-story1')
    w=story.instance_variable_get(:@message_window)
    QA12SelfTest.check('story-first-page',w.pause && w.instance_variable_get(:@line_count)==3) if $qa12_enabled
    remaining=w.instance_variable_get(:@text).dup
    $qa12_advance=true;w.input_pause;$qa12_advance=false
    QA12SelfTest.check('story-next-page',w.instance_variable_get(:@line_count)==0 && w.instance_variable_get(:@text)==remaining) if $qa12_enabled
    30.times { story.update;Graphics.update;Input.update }
    QA7.capture(tag+'-story2')
    QA7.cleanup(story);$game_message.clear
  end
  def main
    load_database;Graphics.update
    ['before','after'].each do |mode|
      $qa13_enabled=mode=='after'
      mode=$qa13_enabled ? 'after' : 'before'
      $qa7_mode='after';$qa12_enabled=true
      qa7_load;battle=qa7_battle
      # 실제 세이브를 로드한 전투에서 피콜로의 기술을 고른다.
      puts "[QA13_PARTY] #{$partyc.inspect}"
      actor=$game_actors[4]
      [31,33,34,35,36].each { |id| actor.learn_skill(id) }
      index=$partyc.index(4) || 0
      Scene_Db_Battle.class_variable_set(:@@battle_cha_cursor_state,index)
      $btl_MenuCursorState=1
      battle.create_btl_menu_window
      $WinState=2;$CardCursorState=0;$cardi[0]=0
      battle.window_key_state("C")
      puts "[QA13_MENU] state=#{$WinState} actor=#{$partyc[index]}"
      raise 'Skill menu not entered' unless $WinState==6
      [0,3,4].each do |row|
        $MenuCursorState=row
        battle.output_technique;battle.output_cursor
        QA7.capture(mode+'-menu'+row.to_s)
      end
      QA13SelfTest.run(battle)
      battle.dispose_techniqu_window;battle.dispose_tec_help_window
      $WinState=0
      QA12SelfTest.run(battle)
      $qa12_enabled=true
      w=battle.instance_variable_get(:@msg_window)
      qa11_msg(battle,mode+'-msg1',['펌프킨　읈릀　무찔렀다！','손오공　잋갗　전투불능되었다'])
      qa11_msg(battle,mode+'-msg2',['적을　무찌르고　S경험치　12345읈릀　얻었다！','피콜로　읁늕　레벨　30　잋갗　되었다！','스킬　순간이동　읈릀　습득했다！'])
      qa11_msg(battle,mode+'-msg3',['적을　무찌르고　아주　많은　S경험치　123456789읈릀　얻었다！','새로운　스킬　에네르기파　읈릀　습득했다！'])
      QA7.cleanup(battle)
      qa12_story(mode)
      qa7_load;qa7_scene(mode+'-status',Scene_Db_Status.new)
      qa7_load;qa7_scene(mode+'-cards',Scene_Db_Card.new)
      qa7_load;qa7_scene(mode+'-battle-items',Scene_Db_Card.new(1))
      qa7_load;qa7_scene(mode+'-tactics',Scene_Db_Tactics_Menu.new(1))
      qa7_load;battle=qa7_battle
      $qa10_auto=true;$qa7_tick=0;$qa12_anime=nil
      $run_scouter_ene.map! { true }
      cur=battle
      catch(:qa12_animation_done) do
        6000.times do
          Input.update;cur.update;Graphics.update
          if $scene!=cur
            cur.pre_terminate;Graphics.freeze;cur.terminate;cur=$scene;cur.main
          end
        end
        raise 'Animation capture failed'
      end
      $qa10_auto=false;QA7.cleanup($scene)
    end
    puts '[SA_DONE]'
    loop { Graphics.update;Input.update }
  end
end
class Scene_Db_Battle
  def run_common_event(number)
    puts "[QA7_SETUP_EVENT] skipped=#{number}"
  end
end

# 동일 번들과 세이브에서 원래 코드 경로와 새 조판을 비교한다.
module QA12Copy
  def blt(x,y,source,rect,opacity=255)
    if !$qa12_enabled && @web_battle_message
      @web_battle_message=false
      begin;return super;ensure;@web_battle_message=true;end
    end
    super
  end
end
Bitmap.prepend(QA12Copy)
class Window_Message
  alias_method :qa12_update_message, :update_message
  def update_message
    $qa12_enabled ? qa12_update_message : web_message_layout_update
  end
end
class Scene_Db_Battle
  alias_method :qa12_create_msg, :create_msg_window
  def create_msg_window
    qa12_create_msg
    unless $qa12_enabled
      @msg_window.height=119;@msg_window.create_contents
    end
  end
end
class << Input
  alias_method :qa12_trigger, :trigger?
  def trigger?(k)
    return k==Input::C if $qa12_advance
    return k==Input::C && $qa7_tick%25==0 if $qa10_auto
    qa12_trigger(k)
  end
end
class << Graphics
  alias_method :qa12_update, :update
  def update
    result=qa12_update
    if $qa10_auto
      $qa7_tick+=1
      if $qa12_anime
        $qa12_anime+=1
        if $qa12_anime==40
          # 실제 연출 창의 발동 스킬 조판·흰색 재착색 경로를 함께 캡처한다.
          anime=$scene
          $tmp_run_skill=[1];$tmp_run_hit_skill=[];$tmp_run_kabau_skill=[]
          $battle_test_flag=false;$game_variables[96]=0;$game_variables[351]=0;$game_variables[352]=1
          anime.instance_variable_set(:@runskill_frame,0)
          anime.instance_variable_set(:@all_attack_count,1)
          anime.instance_variable_set(:@tec_non_attack,false)
          anime.instance_variable_set(:@runskill_putx,[0])
          anime.output_runskill
          QA7.capture(($qa12_enabled ? 'after' : 'before')+'-anime')
          # 번들 데이터의 미번역 문구와 구분해 알려진 한글로 같은 경로를 비교한다.
          $cha_skill_mozi_set[1]='순간이동'
          ['before','after'].each do |variant|
            $qa12_enabled=variant=='after'
            anime.instance_variable_get(:@back_window).contents.clear_rect(0,0,240,28)
            anime.instance_variable_set(:@runskill_frame,0)
            anime.output_runskill
            QA7.capture(variant+'-skill-text')
          end
          throw :qa12_animation_done
        end
      end
    end
    result
  end
end
Scene_Db_Battle_Anime.prepend(Module.new do
  def output_status
    result=super
    $qa12_anime=0 unless $qa12_anime
    result
  end
end)

