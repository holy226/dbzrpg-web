# encoding: UTF-8
# 실제 Scene을 실행하되 세이브에는 쓰지 않는 QA9 전용 진입점이다.
module QA9
  def self.capture(tag)
    QA9Copy.presentation
    Graphics.transition(0)
    3.times { Graphics.update;Input.update }
    puts "[SA_READY] #{tag}"
    loop { Graphics.update;Input.update;break if Input.trigger?(Input::C) }
    puts "[SA_ACK] #{tag}"
    8.times { Graphics.update;Input.update }
  end
  def self.cleanup(scene)
    scene.terminate if scene
  rescue Exception => e
    puts "[QA9_CLEANUP] #{e.class}"
  ensure
    [Window,Sprite,Viewport].each { |k| ObjectSpace.each_object(k) { |o| o.dispose unless o.disposed? } }
    Graphics.freeze
  end
  def self.error(tag,e)
    puts "[QA9_UNCOVERED] #{tag}|#{e.class}|#{e.message.dup.force_encoding('UTF-8').scrub}"
    e.backtrace[0,4].each { |line| puts '[QA9_TRACE] '+line }
  end
end
class Scene_Title
  def qa9_load
    QA9Copy.stage=nil
    create_game_objects
    $WinState=0;$CursorState=0;$MenuCursorState=0
    File.open('Save1.rvdata','rb') { |f| Scene_File.new(false,true,false).read_save_data(f) }
    $cardi=[0,1,2,3,4,5]
    $game_temp.background_bitmap=Bitmap.new(640,480)
  end
  def qa9_scene(tag,scene,frames=2)
    QA9Copy.stage=tag;$scene=scene;scene.start
    frames.times { Input.update;scene.update;Graphics.update }
    if tag=='field'
      field=Field_Main.new;field.Create_window
      $WinState=0;$CursorState=1;field.WinKeyState('C');field.Create_obj
      QA9.capture('field-menu-all')
    end
    if tag=='status-before'
      [0,1,2].each do |index|
        next if index >= $partyc.size
        QA9Copy.stage='status-character-'+index.to_s
        Scene_Db_Status.class_variable_set(:@@cursorstate,index)
        scene.instance_variable_set(:@window_update_flag,true);scene.pre_update
        QA9.capture('status-character-'+index.to_s)
      end
      QA9Copy.stage=tag
      Scene_Db_Status.class_variable_set(:@@cursorstate,0)
      scene.instance_variable_set(:@window_update_flag,true);scene.pre_update
    end
    yield scene if block_given?
    QA9.capture(tag)
    if tag=='status-before' && defined?(QA9Badge)
      QA9Copy.stage='status-after';QA9Badge.before=false
      scene.instance_variable_set(:@window_update_flag,true);scene.pre_update
      QA9.capture('status-after');QA9Badge.grid
    end
  rescue Exception => e
    QA9.error(tag,e)
  ensure
    QA9.cleanup(scene);QA9Copy.stage=nil
  end
  def main
    load_database;Graphics.update;qa9_load
    if defined?(QA9_SELFTEST)
      QA9SelfTest.run;puts '[SA_DONE]';loop { Graphics.update;Input.update }
    end
    if defined?(QA9_FAST)
      QA9Copy.proof
      qa9_scene('field',Scene_Map.new)
      qa9_load;QA9Copy.stage='battle-command'
      map=Scene_Map.new;$scene=map;map.start
      field=Field_Main.new;field.Create_window
      $game_variables[13]=1;$game_variables[39]=0;$game_switches[10]=false;srand(7)
      1000.times { field.encounter;break if $game_temp.next_scene=='db_battle' }
      QA9.cleanup(map)
      battle=Scene_Db_Battle.new;$scene=battle;battle.start
      2.times { Input.update;battle.update;Graphics.update }
      QA9.capture('battle-command');QA9.cleanup(battle)
      QA9Copy.stage=nil;QA9Copy.finish;puts '[SA_DONE]'
      loop { Graphics.update;Input.update }
    end
    QA9SelfTest.run
    QA9Copy.proof
    QA9Copy.stage='title';create_command_window;QA9.capture('title');@command_window.dispose
    [['field',Scene_Map],['status-before',Scene_Db_Status],['cards-before',Scene_Db_Card],
     ['s-combo',Scene_Db_Scombo_Menu],['tactics',Scene_Db_Tactics_Menu],['options',Scene_Db_Option],
     ['story',Scene_Story_So_Far],['battle-history',Scene_Db_battle_history]].each do |tag,klass|
      qa9_load;qa9_scene(tag,klass.new)
    end
    ['save','load'].each do |tag|
      qa9_load;qa9_scene(tag,Scene_File.new(tag=='save',false,false))
    end
    ['buy','sell'].each do |kind|
      qa9_load;$game_temp.shop_goods=[[0,1,0,0],[0,2,0,0]]
      qa9_scene('shop-'+kind,Scene_Shop.new) do |shop|
        shop.instance_variable_get(:@dummy_window).visible=false
        shop.instance_variable_get(:@command_window).active=false
        win=shop.instance_variable_get(kind=='buy' ? :@buy_window : :@sell_window)
        win.visible=true;win.active=true;win.refresh
        shop.instance_variable_get(:@status_window).visible=true if kind=='buy'
      end
    end
    qa9_load;QA9Copy.stage='message'
    $game_message.clear;$game_message.texts=['망명방령 g/j/p/y (첫 글자)「확인」']
    message=Window_Message.new
    180.times { message.update;Graphics.update;Input.update }
    QA9.capture('message');message.dispose
    qa9_load;QA9Copy.stage='battle-command'
    map=Scene_Map.new;$scene=map;map.start
    field=Field_Main.new;field.Create_window
    $game_variables[13]=1;$game_variables[39]=0;$game_switches[10]=false;srand(7)
    1000.times { field.encounter;break if $game_temp.next_scene=='db_battle' }
    raise 'Encounter failed' unless $game_temp.next_scene=='db_battle'
    QA9.cleanup(map)
    battle=Scene_Db_Battle.new;$scene=battle;battle.start
    2.times { Input.update;battle.update;Graphics.update }
    QA9.capture('battle-command')
    QA9Copy.stage='battle-technique'
    begin
      battle.create_tec_window
      battle.output_technique
      battle.instance_variable_get(:@technique_window).visible=true
      QA9.capture('battle-technique')
    rescue Exception => e;QA9.error('battle-technique',e);end
    QA9Copy.stage='battle-card-selection'
    $WinState=3;battle.output_card;QA9.capture('battle-card-selection')
    begin
      QA9Copy.stage='battle-damage'
      anime=Scene_Db_Battle_Anime.new
      anime.create_window
      Scene_Db_Battle_Anime.class_variable_set(:@@chastex,50)
      Scene_Db_Battle_Anime.class_variable_set(:@@enestex,310)
      anime.instance_variable_set(:@attackcourse,0)
      anime.instance_variable_set(:@damage_center,false)
      anime.instance_variable_set(:@battledamage,12345678)
      $game_variables[29]=2
      anime.output_battle_damage
      QA9.capture('battle-damage')
      anime.dispose_window
    rescue Exception => e;QA9.error('battle-damage',e);end
    begin
      QA9Copy.stage='battle-result'
      battle.create_msg_window unless battle.instance_variable_get(:@msg_window)
      $enedead.map! { true };$game_variables[38]=1
      battle.chk_all_enemy_dead
    rescue Exception => e;QA9.error('battle-result',e);end
    QA9.cleanup(battle)
    ['card-composition'].each do |tag|
      qa9_load;$game_variables[41]=45;$game_switches[1319]=false;$game_variables[27]=0;$game_switches[36]=false;$card_compo_no={}
      $game_map.setup(7);$game_player.moveto(0,0)
      qa9_scene(tag,Scene_Map.new,180)
    end
    # 실제 스태프롤 문자 작성 경로를 실행한다. 전체 엔딩 진행은 별도 미검사다.
    qa9_load;QA9Copy.stage='staff-text-path'
    begin
      text='STAFF 0123456789'
      output_ed_mozi(text)
      rect=Rect.new(0,0,text.size*16,24)
      sprite=Sprite.new;sprite.bitmap=Bitmap.new(640,480)
      sprite.bitmap.blt(16,16,$tec_mozi,rect)
      QA9.capture('staff-text-path');sprite.bitmap.dispose;sprite.dispose
    rescue Exception => e;QA9.error('staff-text-path',e);end
    QA9Copy.stage=nil
    QA9FontInvariant.finish if defined?(QA9FontInvariant)
    QA9Copy.finish
    puts '[SA_DONE]'
    loop { Graphics.update;Input.update }
  rescue Exception => e
    QA9.error('fatal',e);QA9Copy.stage=nil;QA9Copy.finish;puts '[SA_DONE]'
    loop { Graphics.update;Input.update }
  end
end
class Scene_Db_Battle
  def input_loop_run
    @qa9_result_number=(@qa9_result_number || 0)+1
    QA9.capture('battle-result-'+@qa9_result_number.to_s)
  end
  def run_common_event(number)
    puts "[QA9_SETUP_EVENT] skipped=#{number}"
  end
end
