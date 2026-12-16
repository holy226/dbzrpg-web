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
  def main
    load_database;Graphics.update
    QA10SelfTest.run
    ['after'].each do |mode|
      $qa7_mode=mode
      qa7_load;qa7_scene(mode+'-status',Scene_Db_Status.new)
      qa7_load;qa7_scene(mode+'-cards',Scene_Db_Card.new)
      qa7_load;$game_temp.shop_goods=[[0,1,0,0],[0,2,0,0]]
      qa7_scene(mode+'-shop',Scene_Shop.new)
      qa7_load;battle=qa7_battle
      QA7.capture(mode+'-battle')
      $qa10_auto=true;$qa7_tick=0
      $run_scouter_ene.map! { true }
      cur=battle
      6000.times do
        Input.update;cur.update;Graphics.update
        if $scene!=cur
          cur.pre_terminate;Graphics.freeze;cur.terminate;cur=$scene;cur.main
        end
        break if $qa10_captures && $qa10_captures>=3
      end
      $qa10_auto=false
      QA7.cleanup(cur)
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

class << Input
  alias_method :qa10_trigger, :trigger?
  def trigger?(k)
    return k==Input::C && $qa7_tick%25==0 if $qa10_auto
    qa10_trigger(k)
  end
end
class << Graphics
  alias_method :qa10_update, :update
  def update
    result=qa10_update
    if $qa10_auto
      $qa7_tick+=1
      if $qa10_anime
        $qa10_anime+=1
        if [8,40,90].include?($qa10_anime)
          $qa10_captures=($qa10_captures || 0)+1
          QA7.capture('after-anime-real'+$qa10_captures.to_s)
          if $qa10_captures>=3
            $qa10_auto=false;puts '[SA_DONE]'
            loop { qa10_update;Input.update }
          end
        end
      end
    end
    result
  end
end
Scene_Db_Battle_Anime.prepend(Module.new do
  def output_status
    result=super
    $qa10_anime=0 unless $qa10_anime
    puts '[QA7_STATUS] opacity='+@status_window.opacity.to_s
    result
  end
end)
module QA10Trace
  def clear_rect(*args)
    if $qa10_auto && $scene.is_a?(Scene_Db_Battle_Anime) && equal?($scene.instance_variable_get(:@status_window).contents)
      x,y,w,h=*args
      a=get_pixel(x,y)
      result=super
      b=get_pixel(x,y)
      puts '[QA7_CLEAR] '+args.inspect+' before='+[a.red,a.green,a.blue,a.alpha].inspect+' after='+[b.red,b.green,b.blue,b.alpha].inspect
      return result
    end
    super
  end
end
Bitmap.prepend(QA10Trace)
