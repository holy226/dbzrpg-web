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
    Graphics.transition(0)
    3.times { Graphics.update; Input.update }
    puts "[SA_READY] #{tag}"
    loop { Graphics.update; Input.update; break if Input.trigger?(Input::C) }
    8.times { Graphics.update; Input.update }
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
  def main
    load_database;Graphics.update
    ['original','before','after'].each do |mode|
      $qa7_mode=mode
      qa7_load;qa7_scene(mode+'-status',Scene_Db_Status.new)
      qa7_load;qa7_scene(mode+'-cards',Scene_Db_Card.new)
      qa7_load;battle=qa7_battle
      QA7.capture(mode+'-battle')
      if mode!='original'
        duration=mode=='after' ? 610 : 20
        started=Time.now.to_f;frames=0;rounds=0;restarts=0;next_restart=120
        puts "[QA7_PERF_BEGIN] #{mode} duration=#{duration}"
        while Time.now.to_f-started<duration
          Input.update;battle.update;Graphics.update;frames+=1
          if frames%60==0
            $carda.rotate!;$cardg.rotate!;battle.output_card;rounds+=1
          end
          if frames%900==0
            Cache.clear;GC.start
            # 폐기된 source를 교체해 실제 재로딩도 반복한다.
            battle.output_card
          end
          if mode=='after' && Time.now.to_f-started>=next_restart
            QA7.cleanup(battle);qa7_load;battle=qa7_battle
            restarts+=1;next_restart+=120
            puts "[QA7_RESTART] count=#{restarts}"
          end
        end
        puts "[QA7_PERF_END] #{mode} seconds=#{Time.now.to_f-started} frames=#{frames} redraws=#{rounds} restarts=#{restarts}"
      end
      QA7.cleanup(battle)
    end
    $qa7_mode='after';qa7_load
    # 모든 스킨의 실제 set_card_frame 반환값과 값 인덱스를 로그로 남긴다.
    (1..8).each do |skin|
      $game_variables[83]=skin
      (0..7).each do |i|
        a=set_card_frame(2,i);g=set_card_frame(3,i)
        puts "[QA7_MAP] skin=#{skin} index=#{i} value=#{i==7 ? 'Z' : i+1} attack=#{[a.x,a.y,a.width,a.height].join(',')} guard=#{[g.x,g.y,g.width,g.height].join(',')}"
      end
    end
    $game_variables[83]=1
    sprite=Sprite.new;sprite.bitmap=Bitmap.new(640,480)
    source=Cache.picture('カード関係')
    (0..7).each do |a|
      (0..7).each do |g|
        x=a*78;y=g*58
        sprite.bitmap.blt(x,y,source,set_card_frame(2,a))
        sprite.bitmap.blt(x+34,y+22,source,set_card_frame(3,g))
      end
    end
    QA7.capture('after-mapping-64')
    sprite.bitmap.dispose;sprite.dispose
    puts '[SA_DONE]'
    loop { Graphics.update;Input.update }
  end
end
class Scene_Db_Battle
  def run_common_event(number)
    puts "[QA7_SETUP_EVENT] skipped=#{number}"
  end
end
