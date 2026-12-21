# encoding: UTF-8
# 일반 실행은 2초마다 한 줄만 출력한다. 연산별 래퍼는 로컬 비교 묶음에서만 켠다.
module WebPerformance
  PROFILE = false
  @counts = {}
  def self.now
    Time.now.to_f * 1000.0
  end
  def self.frame
    time = now
    scene = $scene ? $scene.class.to_s : 'nil'
    scene_key = $scene ? $scene.object_id : nil
    if !@last || time - @last > 4000.0 || time < @last || scene_key != @scene_key
      puts '[WP_RESET]' if @last
      @start = time
      @frames = 0
      @polls = 0
      @counts = {} if PROFILE
    else
      @frames += 1
    end
    @last = time
    @scene = scene
    @scene_key = scene_key
    elapsed = time - @start
    if elapsed >= 2000.0
      puts "[WP_POLL]\t#{@polls}\t#{@frames}"
      @polls = 0
      puts ["[WP_FRAME]", @frames, elapsed, scene].join("\t")
      if PROFILE
        @counts.keys.sort.each do |key|
          puts (["[WP_OP]", scene, key] + @counts[key]).join("\t")
        end
        @counts = {}
      end
      @start = time
      @frames = 0
    end
  end
  KEYS = [Input::DOWN, Input::LEFT, Input::RIGHT, Input::UP, Input::A, Input::B, Input::C,
          Input::X, Input::Y, Input::Z, Input::L, Input::R]
  @polls = 0
  @held = 0
  # 버튼이 게임까지 닿았는지 웹 화면이 알 수 있게 새로 눌린 순간만 알린다.
  def self.input
    @polls += 1
    held = 0
    KEYS.each_with_index { |key, i| held |= 1 << i if Input.press?(key) }
    puts '[WP_KEY]' if held & ~@held != 0
    @held = held
  end
  def self.wrap(owner, name)
    return unless owner.method_defined?(name) || owner.private_method_defined?(name)
    visibility = owner.private_method_defined?(name) ? :private : :public
    original = ('web_perf_' + name.to_s).to_sym
    owner.send(:alias_method, original, name)
    owner.send(:define_method, name) do |*args, &block|
      started = WebPerformance.now
      begin
        send(original, *args, &block)
      ensure
        WebPerformance.record(name.to_s, WebPerformance.now - started)
      end
    end
    owner.send(visibility, name)
  end
  def self.record(name, elapsed)
    row = (@counts[name] ||= [0, 0.0, 0.0])
    row[0] += 1
    row[1] += elapsed
    row[2] = elapsed if elapsed > row[2]
  end
end
class << Graphics
  alias_method :web_perf_update, :update
  def update
    result = web_perf_update
    WebPerformance.frame
    result
  end
end
class << Input
  alias_method :web_perf_update, :update
  def update
    result = web_perf_update
    WebPerformance.input
    result
  end
end
if WebPerformance::PROFILE
  [:initialize, :draw_text, :blt, :stretch_blt, :fill_rect, :clear, :clear_rect,
   :gradient_fill_rect, :blur, :radial_blur, :hue_change].each do |name|
    WebPerformance.wrap(Bitmap, name)
  end
end
