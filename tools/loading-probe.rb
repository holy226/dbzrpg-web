# 로컬 측정 묶음에만 삽입하는 Ruby 1.8 호환 계측이다.
module LoadingProbe
  @frames = 0
  @max_gap = 0.0
  @total_gap = 0.0
  @slow_frames = 0
  @asset_totals = {}
  @span_totals = {}
  @span_reported = {}
  @span_depth = 0
  @ready_depth = 0

  def self.now_ms
    Time.now.to_f * 1000.0
  end

  def self.clean(value)
    value.to_s.gsub(/[\t\r\n]/, ' ')
  end

  def self.asset(kind, path, started)
    elapsed = now_ms - started
    totals = (@asset_totals[kind] ||= [0, 0.0])
    totals[0] += 1
    totals[1] += elapsed
    puts (["[LP_ASSET]", now_ms.round, kind, clean(path), elapsed] .join("\t"))
  end

  # 부모·자식 span은 포괄 시간이라 서로 겹친다. 합계를 더해 전체 시간으로 쓰면 안 된다.
  # LP_SPAN: 종료 epochMs, 이름, 인수 설명, 포괄 ms, 깊이, 시작 epochMs.
  # Marshal/File의 짧은 호출은 집계만 남겨 계측 출력 자체의 부하를 제한한다.
  def self.span(kind, detail, minimum_ms = 0.0)
    started = now_ms
    @span_depth += 1
    depth = @span_depth
    begin
      yield
    ensure
      ended = now_ms
      elapsed = ended - started
      @span_depth -= 1
      totals = (@span_totals[kind] ||= [0, 0.0, 0.0])
      totals[0] += 1
      totals[1] += elapsed
      totals[2] = elapsed if elapsed > totals[2]
      if elapsed >= minimum_ms
        puts ["[LP_SPAN]", ended.round, clean(kind), clean(detail), elapsed, depth, started.round].join("\t")
      end
    end
  end

  def self.source_label(source)
    if source.kind_of?(String)
      'String(length=' + source.length.to_s + ')'
    elsif source.respond_to?(:path)
      source.path
    else
      source.class.to_s
    end
  end

  def self.wrap_span(owner, name, label, minimum_ms = 0.0)
    return unless owner.method_defined?(name) || owner.private_method_defined?(name)
    visibility = owner.private_method_defined?(name) ? :private : (owner.protected_method_defined?(name) ? :protected : :public)
    original = ('__lp_span_' + label.gsub(/[^A-Za-z0-9_]/, '_')).to_sym
    owner.send(:alias_method, original, name)
    owner.send(:define_method, name) do |*args|
      detail = args.empty? ? '' : args[0].to_s
      LoadingProbe.span(label, detail, minimum_ms) { send(original, *args) }
    end
    owner.send(visibility, name)
  end

  def self.frame
    now = now_ms
    @frames += 1
    if @last_frame
      gap = now - @last_frame
      @max_gap = gap if gap > @max_gap
      if gap > 50.0
        @slow_frames += 1
        @total_gap += gap
        puts ["[LP_GAP]", now.round, gap].join("\t")
      end
    end
    @last_frame = now
    scene = $scene ? $scene.class.to_s : 'nil'
    map = $game_map ? $game_map.map_id : nil
    player_x = $game_player ? $game_player.x : nil
    player_y = $game_player ? $game_player.y : nil
    vars = [1, 2, 5, 6].collect { |id| $game_variables ? $game_variables[id] : nil }
    state = [scene, map, player_x, player_y, $WinState] + vars
    if state != @last_state || !@last_emit || now - @last_emit >= 1000.0
      puts (["[LP_FRAME]", now.round] + state + [@frames, @max_gap, @total_gap, @slow_frames]).collect { |v| clean(v) }.join("\t")
      @asset_totals.keys.sort.each do |kind|
        totals = @asset_totals[kind]
        puts ["[LP_TOTAL]", now.round, kind, totals[0], totals[1]].join("\t")
      end
      @span_totals.keys.sort.each do |kind|
        totals = @span_totals[kind]
        if @span_reported[kind] != totals[0]
          puts ["[LP_SPAN_TOTAL]", now.round, kind, totals[0], totals[1], totals[2]].join("\t")
          @span_reported[kind] = totals[0]
        end
      end
      @last_state = state
      @last_emit = now
    end
  end

  def self.ready_enter
    @ready_depth += 1
  end

  def self.ready_exit(scene, succeeded)
    @ready_depth -= 1
    if succeeded && @ready_depth == 0
      puts ["[LP_READY]", now_ms.round, scene.class.to_s].join("\t")
    end
  end

  def self.wrap_scene(klass)
    return unless klass.instance_methods(false).collect { |n| n.to_s }.include?('post_start')
    original = ('__lp_post_start_' + klass.to_s.gsub(/[^A-Za-z0-9_]/, '_')).to_sym
    klass.send(:alias_method, original, :post_start)
    klass.send(:define_method, :post_start) do
      LoadingProbe.ready_enter
      succeeded = false
      begin
        result = send(original)
        succeeded = true
        result
      ensure
        LoadingProbe.ready_exit(self, succeeded)
      end
    end
  end

  def self.wrap_audio(singleton, name)
    original = ('__lp_' + name.to_s).to_sym
    singleton.send(:alias_method, original, name)
    singleton.send(:define_method, name) do |*args|
      started = LoadingProbe.now_ms
      begin
        send(original, *args)
      ensure
        LoadingProbe.asset(name.to_s, args[0], started)
      end
    end
  end
end

# 기존 인코딩 패치가 감싼 Marshal.load/restore의 콜백·반환값·예외를 그대로 전달한다.
class << Marshal
  alias_method :__lp_marshal_load, :load
  alias_method :__lp_marshal_restore, :restore
  def load(*args, &block)
    LoadingProbe.span('Marshal.load', LoadingProbe.source_label(args[0]), 5.0) do
      __lp_marshal_load(*args, &block)
    end
  end
  def restore(*args, &block)
    LoadingProbe.span('Marshal.restore', LoadingProbe.source_label(args[0]), 5.0) do
      __lp_marshal_restore(*args, &block)
    end
  end
end

class << File
  alias_method :__lp_file_open, :open
  def open(*args, &block)
    # 블록형 File.open은 원래 블록 실행 시간도 포함한다.
    LoadingProbe.span('File.open', args[0], 5.0) { __lp_file_open(*args, &block) }
  end
end

module Kernel
  alias_method :__lp_load_data, :load_data
  def load_data(*args)
    started = LoadingProbe.now_ms
    begin
      __lp_load_data(*args)
    ensure
      LoadingProbe.asset('load_data', args[0], started)
    end
  end
  private :load_data
end

class Bitmap
  alias_method :__lp_initialize, :initialize
  def initialize(*args)
    started = LoadingProbe.now_ms
    begin
      __lp_initialize(*args)
    ensure
      LoadingProbe.asset('bitmap', args[0], started) if args[0].kind_of?(String)
    end
  end
end

class << Graphics
  alias_method :__lp_update, :update
  def update
    result = __lp_update
    LoadingProbe.frame
    result
  end
end

audio_singleton = class << Audio; self; end
[:bgm_play, :bgs_play, :me_play, :se_play].each do |name|
  LoadingProbe.wrap_audio(audio_singleton, name)
end

# 원래 코드에서 블록을 받지 않는 메서드만 범용 래퍼에 등록한다.
[:do_load, :read_save_data].each do |name|
  LoadingProbe.wrap_span(Scene_File, name, 'Scene_File#' + name.to_s)
end
LoadingProbe.wrap_span(Window_SaveFile, :load_gamedata, 'Window_SaveFile#load_gamedata')
[:set_start_val, :run_common_event, :set_actor_final_level, :get_full_party,
 :chk_correction_addskill, :update_max_item_card_num, :update_player_scombo_priority].each do |name|
  LoadingProbe.wrap_span(Share, name, 'Share#' + name.to_s)
end
LoadingProbe.wrap_span(Game_Map, :setup, 'Game_Map#setup')
[:transition, :fadeout, :fadein, :wait].each do |name|
  LoadingProbe.wrap_span(class << Graphics; self; end, name, 'Graphics.' + name.to_s)
end
if defined?(KGC::LimitBreak)
  limit_singleton = class << KGC::LimitBreak; self; end
  [:set_enemy_parameters, :revise_enemy_parameters].each do |name|
    LoadingProbe.wrap_span(limit_singleton, name, 'KGC::LimitBreak.' + name.to_s)
  end
end

# Scene_Title의 재정의까지 감싼다. super 호출 중복은 가장 바깥 반환에서 제거한다.
ObjectSpace.each_object(Class) do |klass|
  if klass <= Scene_Base
    LoadingProbe.wrap_scene(klass)
    [:start, :perform_transition, :post_start].each do |name|
      if klass.instance_methods(false).collect { |method| method.to_s }.include?(name.to_s)
        LoadingProbe.wrap_span(klass, name, klass.to_s + '#' + name.to_s)
      end
    end
  end
end
puts ["[LP_BOOT]", LoadingProbe.now_ms.round].join("\t")
