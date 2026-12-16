# encoding: UTF-8
# 여백에 그린 실제 코어 래스터를 캡처해 셀/목적지 경계 밖 잉크를 독립 검사한다.
module QA8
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
  def self.audit(mode)
    rows=[]
    WebImageText::MAPS.each do |sheet,cells|
      cells.each do |position,label|
        rows << [sheet+':'+position.join(','),label,16,16,22,-4,24,1,1,0,16]
      end
    end
    WebImageText::MENU_REGIONS.each do |x,y,w,h,label|
      size=h>=32 ? 36 : h>=24 ? 32 : 28
      rows << ['menu:'+x.to_s+','+y.to_s,label,w,h,size,0,h,0,0,0,h]
    end
    rows << ['battle-command:escape','도망',64,32,36,0,32,0,0,0,25]
    rows << ['battle-command:fight','싸우다',64,32,36,0,32,0,0,3,32]
    # 작은 전투 진행 표시의 실제 src_rect는 원래 행의 y=9..24만 복사한다.
    rows << ['battle-fight-sprite','싸우다',64,32,36,0,32,0,0,9,25]
    (0..9).each do |n|
      rows << ['small-digit:160',n.to_s,8,8,12,0,8,1,0,0,8]
      rows << ['small-digit:168',n.to_s,8,16,20,0,16,1,0,0,16]
    end
    # 이미지 명령 문자열은 같은 16px 문자 셀을 조합한다. 직접 draw_text 경로도 별도로 검사한다.
    commands=[:new_game,:continue,:shutdown,:item,:skill,:equip,:status,:save,:game_end,:fight,:escape,:attack,:guard,:to_title,:cancel]
    runtime=commands.map { |method| ['Vocab.'+method.to_s,Vocab.send(method).to_s] }
    runtime.each { |path,label| puts "[QA8_COMMAND] #{path}|#{label.dump}" }
    (QA8_WINDOW_LABELS+runtime).each do |path,label|
      label.each_char.with_index do |c,i|
        rows << [path+':'+i.to_s,c,40,24,Font.default_size,0,24,0,0,0,24]
      end
    end
    ['망','명','방','령','g','j','p','y','(',')','「','」'].each do |c|
      rows << ['message-first',c,40,24,Font.default_size,0,24,0,0,0,24]
    end
    rows=rows.uniq
    rows.each_slice(40).with_index do |group,page|
      sprite=Sprite.new; bitmap=Bitmap.new(640,480);sprite.bitmap=bitmap
      bitmap.fill_rect(0,0,640,480,Color.new(255,255,255))
      group.each_with_index do |row,i|
        path,label,w,h,size,offset,draw_h,align,outline,clip_top,clip_bottom=*row
        x=(i%4)*160+8;y=(i/4)*48+8
        # 셀 바깥에 충분한 여백을 주어 원래 draw_text의 잃는 잉크까지 관측한다.
        bitmap.font=Font.new('Noto Sans KR',size)
        bitmap.font.bold=false;bitmap.font.italic=false;bitmap.font.shadow=false
        bitmap.font.outline=false if bitmap.font.respond_to?(:outline=)
        bitmap.font.color=Color.new(0,0,0)
        menu=path.start_with?('menu:') || path.start_with?('battle-')
        render=proc do
          if outline==1
            [[-1,0],[1,0],[0,-1],[0,1]].each { |dx,dy| bitmap.draw_text(x+dx,y+offset+dy,w,draw_h,label,align) }
          end
          bitmap.draw_text(x,y+offset,w,draw_h,label,align)
        end
        if mode=='after' && menu && defined?(WebTextBounds)
          if path=='battle-command:escape'
            # 실제 메뉴 blt를 contents의 마지막 행 높이로 실행한다.
            target=Bitmap.new(64,25)
            target.blt(0,0,Cache.picture('メニュー文字関係'),Rect.new(64,64,64,32))
            bitmap.blt(x,y,target,target.rect)
            target.dispose
          else
            WebTextBounds.with_menu { render.call }
          end
          clip_top=0 if path=='battle-fight-sprite'
          clip_bottom=32 if path=='battle-fight-sprite'
        elsif mode=='after' && defined?(WebTextBounds) && w==16 && h==16
          WebTextBounds.with_glyph { render.call }
          clip_top=-4;clip_bottom=20
        else
          render.call
        end
        puts "[QA8_ROW] #{mode}|#{page}|#{i}|#{path}|#{label.dump}|#{w}|#{h}|#{clip_top}|#{clip_bottom}"
      end
      capture(mode+'-audit-'+page.to_s)
      bitmap.dispose;sprite.dispose
    end
  end
end
class Scene_Title
  def qa8_load
    create_game_objects
    loader=Scene_File.new(false,true,false)
    File.open('Save1.rvdata','rb') { |f| loader.read_save_data(f) }
    $cardi=[0,1,2,3,4,5]
    $game_temp.background_bitmap=Bitmap.new(640,480)
  end
  def qa8_scene(tag,scene)
    QA8Live.stage=tag if defined?(QA8Live)
    $scene=scene;scene.start
    2.times { Input.update;scene.update;Graphics.update }
    QA8.capture(tag);QA8.cleanup(scene)
    QA8Live.stage=nil if defined?(QA8Live)
  end
  def main
    load_database;Graphics.update
    mode=defined?(WebTextBounds) ? 'after' : 'before'
    # 같은 최종 코어에서 보정 없는 배치도 다시 그려 실패를 재현한다.
    unless defined?(QA8_LIVE_ONLY)
      QA8.audit('before')
      QA8.audit('after') if mode=='after'
    end
    qa8_load
    QA8Live.stage='title' if defined?(QA8Live)
    create_command_window
    QA8.capture(mode+'-title')
    @command_window.dispose
    qa8_load;qa8_scene(mode+'-field',Scene_Map.new)
    qa8_load;qa8_scene(mode+'-status',Scene_Db_Status.new)
    qa8_load;qa8_scene(mode+'-cards',Scene_Db_Card.new)
    qa8_load;$game_temp.shop_goods=[[0,1,0,0],[0,2,0,0]]
    qa8_scene(mode+'-shop',Scene_Shop.new)
    qa8_load;qa8_scene(mode+'-save',Scene_File.new(true,false,false))
    qa8_load
    QA8Live.stage='message' if defined?(QA8Live)
    $game_message.clear;$game_message.texts=['망명방령 g/j/p/y (첫 글자)「확인」']
    message=Window_Message.new
    180.times { message.update;Graphics.update;Input.update }
    QA8.capture(mode+'-message');message.dispose
    qa8_load
    QA8Live.stage='battle' if defined?(QA8Live)
    map=Scene_Map.new;$scene=map;map.start
    field=Field_Main.new;field.Create_window
    $game_variables[13]=1;$game_variables[39]=0;$game_switches[10]=false
    srand(7)
    1000.times { field.encounter;break if $game_temp.next_scene=='db_battle' }
    raise 'Encounter failed' unless $game_temp.next_scene=='db_battle'
    QA8.cleanup(map)
    battle=Scene_Db_Battle.new;$scene=battle;battle.start
    2.times { Input.update;battle.update;Graphics.update }
    window=battle.instance_variable_get(:@menu_window)
    puts "[QA8_DEST] battle-menu contents=#{window.contents.width},#{window.contents.height} blt=16,-3 source=64,0,64,96"
    indicator=battle.instance_variable_get(:@btl_menu_fight)
    r=indicator.src_rect
    puts "[QA8_INDICATOR] rect=#{[r.x,r.y,r.width,r.height].join(',')} zoom_y=#{indicator.zoom_y}"
    QA8.capture(mode+'-battle');QA8.cleanup(battle)
    if defined?(QA8Live)
      QA8Live.finish
      QA8Actual.run
      QA8OverflowProof.run
    end
    QA8FontInvariant.finish
    puts '[SA_DONE]'
    loop { Graphics.update;Input.update }
  end
end
class Scene_Db_Battle
  def run_common_event(number)
    puts "[QA8_SETUP_EVENT] skipped=#{number}"
  end
end

# 게임의 오류 대화상자가 문자 인코딩 예외로 원인을 가리지 않도록 먼저 기록한다.
class Scene_Title
  alias_method :qa8_main_without_error_log, :main
  def main
    qa8_main_without_error_log
  rescue Exception => error
    puts "[QA8_ERROR] #{error.class}: #{error.message.dup.force_encoding('UTF-8').scrub}"
    error.backtrace.each { |line| puts '[QA8_TRACE] '+line.dup.force_encoding('UTF-8').scrub }
    raise
  end
end
