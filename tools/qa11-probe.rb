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
  def main
    load_database;Graphics.update
    {
      '브롯코　읈릀　무찔렀다！'=>'브롯코를 무찔렀다！',
      '라데츠　읈릀　무찔렀다！'=>'라데츠를 무찔렀다！',
      '내퍼　읈릀　무찔렀다！'=>'내퍼를 무찔렀다！',
      '손오공　잋갗　전투불능되었다'=>'손오공이 전투불능되었다',
      '피콜로　읁늕　레벨　3　잋갗　되었다！'=>'피콜로는 레벨　3이 되었다！',
      '레벨　2　잋갗'=>'레벨　2가',
      '경험치　120읈릀　얻었다！'=>'경험치　120을 얻었다！',
      '캐퍼시티　5　읈릀　얻었다！'=>'캐퍼시티　5를 얻었다！',
      '스킬 포인트 10 읈릀 얻었다！'=>'스킬 포인트 10을 얻었다！',
      '오반　읁늕　자폭했다！'=>'오반은 자폭했다！'
    }.each do |input,want|
      got=WebImageText.resolve_particles(input)
      puts "[QA7_PARTICLE] #{got==want ? 'PASS' : 'FAIL'} #{got}"
    end
    $qa7_mode='after'
    qa7_load;battle=qa7_battle
    name=$data_enemies[$battleenemy[0]].name
    qa11_msg(battle,'after-msg1',[battle.send(:chg_fc_mozi_tikan,name)+'　읈릀　무찔렀다！','손오공　잋갗　전투불능되었다'])
    qa11_msg(battle,'after-msg2',['적을　무찌르고　경험치　120읈릀　얻었다！','피콜로　읁늕　레벨　3　잋갗　되었다！'])
    puts '[SA_DONE]'
    loop { Graphics.update;Input.update }
  end
end
class Scene_Db_Battle
  def run_common_event(number)
    puts "[QA7_SETUP_EVENT] skipped=#{number}"
  end
end
