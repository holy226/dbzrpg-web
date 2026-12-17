# encoding: UTF-8
# 로컬 복사본에서만 장면을 결정적으로 구성한다. 제품 패치에는 포함하지 않는다.
unless defined?(QA14)
  module QA14
    SKILL=false
    CASES=['field','battle','animation','status','message','wait','input-loop','opening']
    @index=0
    class << self
      attr_accessor :index,:auto,:tick,:animation,:returning,:old_objects,:old_temp,:skill_active,:skill_frames
      def capture(tag,hold=false)
        old=auto;self.auto=false
        Graphics.transition(0)
        3.times { Graphics.update;Input.update }
        puts "[SA_READY] #{tag}"
        if hold
          self.old_objects=[]
          [Window,Sprite,Viewport].each { |k| ObjectSpace.each_object(k) { |o| old_objects << o unless o.disposed? } }
          self.old_temp=$game_temp
          if tag=='input-loop-source'
            scene=Scene_Db_Card_lot.allocate
            scene.instance_variable_set(:@msg_cursor,Sprite.new)
            puts '[QA14_LOOP] actual Scene_Db_Card_lot.input_loop_run'
            scene.input_loop_run
            raise 'Input loop was not interrupted'
          end
          if tag=='wait-source'
            Graphics.wait(36000)
            raise 'Wait was not interrupted'
          end
          loop { Graphics.update;Input.update }
        else
          loop { Graphics.update;Input.update;break if Input.trigger?(Input::C) }
          12.times { Graphics.update;Input.update }
        end
        self.auto=old
      end
      def cleanup(scene)
        scene.terminate
        [Window,Sprite,Viewport].each { |k| ObjectSpace.each_object(k) { |o| o.dispose unless o.disposed? } }
        Graphics.freeze
      end
      def field
        $game_map.setup($game_variables[13])
        $game_player.moveto($game_variables[1],$game_variables[2]);$game_player.refresh
        $scene=Scene_Map.new;$scene.start
        f=Field_Main.new;f.Create_window;f.Create_obj
        30.times { Graphics.update;Input.update;$scene.instance_variable_get(:@spriteset).update }
        puts "[QA14_LOADED] map=#{$game_map.map_id} x=#{$game_player.x} y=#{$game_player.y} party=#{$partyc.inspect}"
        $scene
      end
      def battle
        cleanup($scene)
        loader=Scene_File.new(false,true,false)
        File.open('Save1.rvdata','rb') { |f| loader.read_save_data(f) }
        map=Scene_Map.new;$scene=map;map.start
        f=Field_Main.new;f.Create_window
        $game_variables[13]=1;$game_variables[39]=0;$game_switches[10]=false;$WinState=0
        srand(7)
        1000.times { f.encounter;break if $game_temp.next_scene=='db_battle' }
        raise 'Encounter failed' unless $game_temp.next_scene=='db_battle'
        cleanup(map)
        $scene=Scene_Db_Battle.new;$scene.start
        3.times { Input.update;$scene.update;Graphics.update }
        $scene
      end
    end
    module Title
      def main
        $rx_top_event_before_title=false unless QA14.returning
        start;perform_transition;post_start
        if QA14.returning
          raise 'Opening flag retained' if $rx_top_event_before_title
          raise 'Title commands missing' unless @command_window
          raise 'Old game temp retained' if $game_temp.equal?(QA14.old_temp)
          raise 'Old render object retained' if QA14.old_objects.any? { |o| !o.disposed? }
          puts "[QA14_TEST] PASS reset-cleanup #{QA14::CASES[QA14.index]} objects=#{QA14.old_objects.size}"
          QA14.capture(QA14::CASES[QA14.index]+'-title')
        else
          QA14.capture('initial-title')
        end
        puts "[QA14_FILES] cwd=#{Dir.pwd} relative=#{Dir.glob('Save*.rvdata').inspect} abs=#{Dir.glob('/Save/Save*.rvdata').inspect} exists=#{File.exist?('Save1.rvdata')} abs_exists=#{File.exist?('/Save/Save1.rvdata')}"
        command_continue
        raise 'Continue did not open file scene' unless $scene.is_a?(Scene_File)
        loader=$scene;QA14.cleanup(self)
        loader.start;loader.instance_variable_set(:@index,0);loader.do_load
        puts '[QA14_TEST] PASS actual-continue-load'
        QA14.cleanup(loader)
        map=QA14.field
        if QA14.returning
          field=Field_Main.new;field.Create_window
          $WinState=0;$CursorState=0
          field.WinKeyState('C');field.Create_obj
          raise 'Field card selection failed' unless $WinState==1
          puts '[QA14_TEST] PASS resumed-card-selection'
          QA14.capture(QA14::CASES[QA14.index]+'-resumed')
          QA14.index+=1;QA14.returning=false
        end
        if QA14.index>=QA14::CASES.size
          QA14.cleanup(map)
          title=Scene_Title.new;$scene=title;title.start;title.perform_transition;title.post_start
          title.command_new_game
          QA14.cleanup(title)
          $scene.start
          30.times { Graphics.update;Input.update;$scene.update }
          QA14.capture('new-game')
          puts '[QA14_TEST] PASS actual-new-game'
          puts '[SA_DONE]'
          loop { Graphics.update;Input.update }
        end
        mode=QA14::CASES[QA14.index];QA14.returning=true
        case mode
        when 'field','wait','input-loop'
          QA14.capture(mode+'-source',true)
        when 'opening'
          QA14.cleanup(map)
          $rx_top_event_before_title=true
          intro=Scene_Title.new;$scene=intro;intro.start
          raise 'Opening map not entered' unless $scene.is_a?(Scene_Map)
          $scene.start
          30.times { Graphics.update;Input.update;$scene.instance_variable_get(:@spriteset).update }
          QA14.capture(mode+'-source',true)
        when 'status'
          QA14.cleanup(map)
          $game_temp.background_bitmap=Bitmap.new(640,480)
          $scene=Scene_Db_Status.new;$scene.start
          3.times { Input.update;$scene.update;Graphics.update }
          QA14.capture(mode+'-source',true)
        when 'message'
          QA14.cleanup(map);$game_variables[43]=0
          $scene=Scene_Story_So_Far.new;$scene.start
          60.times { $scene.update;Graphics.update;Input.update }
          w=$scene.instance_variable_get(:@message_window)
          raise 'Message is not paused' unless w.pause
          QA14.capture(mode+'-source',true)
        when 'battle'
          QA14.battle
          puts "[QA14_BATTLE] state=#{$WinState}"
          QA14.capture(mode+'-source',true)
        when 'animation'
          current=QA14.battle;QA14.auto=true;QA14.tick=0;QA14.animation=nil
          $run_scouter_ene.map! { true }
          6000.times do
            Input.update;current.update;Graphics.update
            if $scene!=current
              current.pre_terminate;Graphics.freeze;current.terminate;current=$scene
              $cha_set_action[0]=15 if QA14::SKILL && current.is_a?(Scene_Db_Battle_Anime)
              current.main
            end
          end
          raise 'Animation not reached'
        end
      end
    end
    module Battle
      def run_common_event(number)
        puts "[QA14_SETUP] skipped-battle-event=#{number}"
      end
    end
    module Anime
      def battle_start
        if QA14::SKILL && @attackcourse==0 && $cha_set_action[@chanum]>10
          QA14.skill_active=true;QA14.skill_frames=0
          puts "[QA14_TECHNIQUE] action=#{$cha_set_action[@chanum]} name=#{$data_skills[$cha_set_action[@chanum]-10].name}"
        end
        super
      ensure
        QA14.skill_active=false
      end
      def output_status
        result=super
        QA14.animation=0 unless QA14.animation
        result
      end
    end
    module Frame
      def update
        result=super
        if QA14.auto
          QA14.tick+=1
          if QA14::SKILL
            if QA14.skill_active
              QA14.skill_frames+=1
              QA14.capture('animation-source',true) if QA14.skill_frames==80
            end
          elsif QA14.animation
            QA14.animation+=1
            if QA14.animation==40
              QA14.capture('animation-source',true)
            end
          end
        end
        result
      end
    end
    module Keys
      def trigger?(key)
        return key==Input::C && QA14.tick%25==0 if QA14.auto
        super
      end
    end
  end
  Scene_Title.prepend(QA14::Title)
  Scene_Db_Battle.prepend(QA14::Battle)
  Scene_Db_Battle_Anime.prepend(QA14::Anime)
  Graphics.singleton_class.prepend(QA14::Frame)
  Input.singleton_class.prepend(QA14::Keys)
end
