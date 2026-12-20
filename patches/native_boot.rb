# encoding: UTF-8
# 네이티브 앱(아이폰의 mkxp-z 계열)용 시작 코드. 설정 파일을 무시하는 앱에서도 동작하도록
# 패치를 게임 스크립트 안에 넣는다. 빌드 도구가 아래 표시 줄을 패치 원문으로 바꾼다.
#
# 게임 스크립트는 루비 1.8 문법 변환이 켜진 채 실행되고, 그 안에서 부른 eval도 변환을 물려받는다.
# 패치는 변환 없이 시험한 코드이므로 변환이 꺼진 최상위 binding에서 실행한다.
# 이 파일의 코드는 루비 1.8도 읽을 수 있는 문법만 쓴다.
module WebBoot
  VERSION_NAME = '@VERSION@' unless const_defined?(:VERSION_NAME)
  FONT = 'Noto Sans KR' unless const_defined?(:FONT)
  # 화면 조판과 관계없이 최신 루비에서 게임이 돌기 위해 필요한 패치
  BASE = ['encoding', 'legacy_numeric', 'text_shadow', 'data_cache', 'screen_layout'] unless const_defined?(:BASE)

  class << self
    def sources
      @sources ||= []
    end

    def add(name, source)
      sources << [name, source]
    end

    # 0: 루비 1.8(패치 없이 실행) 1: 기본 패치만 2: 전체
    def level
      return 0 unless String.method_defined?(:force_encoding) && Module.method_defined?(:prepend)
      "".force_encoding("UTF-8")
      outer = Module.new
      inner = Module.new
      klass = Class.new
      klass.prepend(outer)
      outer.prepend(inner)
      return 1 unless klass.ancestors.include?(inner) && $web_boot_live
      @compile = false
      return 2 if plain('"a"[0]', 'Web_Check') == 'a'
      @compile = true
      return 2 if plain('"a"[0]', 'Web_Check') == 'a'
      @compile = false
      1
    end

    def plain(source, name)
      return RubyVM::InstructionSequence.compile(source, name, name, 1).eval if @compile
      eval(source, TOPLEVEL_BINDING.dup, name, 1)
    end

    def snapshot
      return [] unless $RGSS_SCRIPTS
      $RGSS_SCRIPTS.map { |entry| entry.is_a?(Array) && entry[3].is_a?(String) ? entry[3].dup : nil }
    end

    def restore(saved)
      saved.each_with_index { |text, index| $RGSS_SCRIPTS[index][3] = text if text }
    end

    # 패치는 본문 검색으로 고칠 스크립트를 찾는다. 패치 원문을 품은 이 시작 칸들이 먼저 걸리지 않게
    # 적용하는 동안만 비운다. 타이틀 복귀 때 다시 실행되므로 끝나면 반드시 되돌린다.
    def hidden
      own = ($RGSS_SCRIPTS || [])[0, 3].select { |entry| entry.is_a?(Array) && entry[1].to_s =~ /\AWeb_(Live|Slot|Boot)\z/ }
      texts = own.map { |entry| entry[3] }
      own.each { |entry| entry[3] = '' }
      yield
    ensure
      own.each_with_index { |entry, index| entry[3] = texts[index] } if texts
    end

    # 타이틀에 보일 한 줄. 화면 보정이 빠졌으면 어디서 멈췄는지 함께 적어 사진만으로 알 수 있게 한다.
    def summary
      text = 'v' + VERSION_NAME
      return text if @done && @total && @done.size == @total
      text + ' 화면 보정 ' + (@done || []).size.to_s + '/' + @total.to_s + ' ' + (@failed || 'level ' + @level.to_s).to_s[0, 60]
    end

    def apply
      @done = []
      @total = sources.size
      @level = begin
        level
      rescue ScriptError, StandardError => error
        @compile = false
        @failed = 'level: ' + error.class.to_s + ': ' + error.message.to_s
        1
      end
      hidden { apply_sources } unless @level == 0
    end

    def apply_sources
      sources.each do |pair|
        next unless @level == 2 || BASE.include?(pair[0])
        next if @failed && !@failed.index('level: ') && pair[0] != 'method_split'
        saved = snapshot
        begin
          plain(pair[1], 'Web_' + pair[0])
          @done << pair[0]
        rescue ScriptError, StandardError => error
          # 하나가 실패하면 그 패치의 원문 수정을 되돌리고 남은 패치는 건너뛴다. 게임은 계속 시작한다.
          # 메모리를 줄이는 method_split만 다른 패치와 무관하므로 그래도 적용한다.
          restore(saved)
          @failed ||= pair[0] + ': ' + error.class.to_s + ': ' + error.message.to_s
        end
      end
    end

    # 타이틀 복귀(Reset)는 같은 루비에서 모든 스크립트를 다시 실행한다. 내장 클래스의 별칭이 자기 자신을
    # 부르지 않도록 되돌리고, 한 번만 설치하는 화면 보정을 다시 켠다.
    def rearm
      WebScreenLayout.instance_variable_set(:@installed, false) if Object.const_defined?(:WebScreenLayout)
      (class << Graphics; self; end).class_eval do
        if method_defined?(:resize_screen_KGC_MapLightening)
          alias_method :resize_screen, :resize_screen_KGC_MapLightening
        end
      end
    end

    def start
      if $web_boot_count
        $web_boot_count += 1
        rearm
      else
        $web_boot_count = 0
        apply
        report
      end
      sources.clear
    end

    # 문제가 생겼을 때 사용자가 보내 줄 수 있는 짧은 기록. 실패해도 게임에는 영향이 없다.
    def report
      ruby = @level == 0 ? RUBY_VERSION : plain('RUBY_VERSION', 'Web_Check')
      lines = ['build=' + VERSION_NAME, 'ruby=' + ruby.to_s, 'app=' + $userAgent.to_s + ' ' + $userAgentVersion.to_s,
               'live=' + $web_boot_live.to_s, 'level=' + @level.to_s, 'font=' + Font.exist?(FONT).to_s,
               'patches=' + @done.join(','), 'failed=' + @failed.to_s]
      puts '[web-boot] ' + lines.join(' | ')
      File.open('patch-log.txt', 'wb') { |file| file.write(lines.join("\n") + "\n") }
    rescue StandardError
      nil
    end
  end
end

# 글꼴 별칭 설정(fontSub)을 무시하는 앱에서도 한글이 나오도록 모든 글꼴 이름을 하나로 모은다.
if $web_boot_count.nil? && Font.exist?(WebBoot::FONT)
  class Font
    alias_method :web_native_initialize, :initialize
    def initialize(*args)
      args[0] = WebBoot::FONT unless args.empty?
      web_native_initialize(*args)
    end
    alias_method :web_native_name=, :name=
    def name=(value)
      self.web_native_name = WebBoot::FONT
    end
    class << self
      alias_method :web_native_default_name=, :default_name=
      def default_name=(value)
        self.web_native_default_name = WebBoot::FONT
      end
      alias_method :web_native_exist?, :exist?
      def exist?(name)
        name == 'UmePlus Gothic' || web_native_exist?(name)
      end
    end
  end
  Font.default_name = WebBoot::FONT
end

# 타이틀 화면 왼쪽 위에 버전을 작게 보여 준다.
module WebBuildMark
  def self.refresh
    scene = $scene
    unless Object.const_defined?(:Scene_Title) && scene.is_a?(Scene_Title)
      @sprite.dispose if @sprite && !@sprite.disposed?
      @sprite = nil
      return
    end
    return if @broken || (@sprite && !@sprite.disposed?)
    begin
      bitmap = Bitmap.new(632, 22)
      bitmap.font.size = 16
      bitmap.font.bold = false
      bitmap.font.color = Color.new(0, 0, 0, 255)
      [[0, 1], [2, 1], [1, 0], [1, 2]].each { |x, y| bitmap.draw_text(x, y, 630, 20, WebBoot.summary) }
      bitmap.font.color = Color.new(255, 255, 255, 255)
      bitmap.draw_text(1, 1, 630, 20, WebBoot.summary)
      @sprite = Sprite.new
      @sprite.bitmap = bitmap
      @sprite.x = 8
      @sprite.y = 4
      @sprite.z = 9999
    rescue StandardError
      @broken = true
    end
  end
end
if $web_boot_count.nil?
  class << Graphics
    alias_method :web_build_mark_update, :update
    def update
      WebBuildMark.refresh
      web_build_mark_update
    end
  end
end

# 화면 버튼 '타이틀'(F7)을 약 1.2초 누르고 있으면 타이틀로 돌아간다. 짧게 스친 것은 무시한다.
if $web_boot_count.nil? && Object.const_defined?(:Reset) && Input.const_defined?(:F7)
  module WebTitleKey
    HOLD = 72
    def self.check(frames)
      unless Input.press?(Input::F7)
        @count = 0
        return
      end
      before = @count || 0
      # 긴 대기 한 번에 바로 넘어가지 않게 한 번에 더하는 양을 묶는다.
      @count = before + [frames, 15].min
      return unless before < HOLD && @count >= HOLD
      clear
      raise Reset, 'title'
    end

    # 엔진마다 Reset 때 화면 객체를 지우는 범위가 다르다. 먼저 모두 지워 옛 화면이 남지 않게 한다.
    def self.clear
      [:Window, :Sprite, :Plane, :Tilemap, :Viewport, :Bitmap].each do |name|
        next unless Object.const_defined?(name)
        found = []
        ObjectSpace.each_object(Object.const_get(name)) { |object| found << object }
        found.each do |object|
          begin
            object.dispose unless object.disposed?
          rescue StandardError
            nil
          end
        end
      end
    end
  end
  class << Graphics
    alias_method :web_title_key_update, :update
    def update
      web_title_key_update
      WebTitleKey.check(1)
    end
    # 전투 메시지의 버튼 대기는 update 없이 wait만 되풀이한다.
    alias_method :web_title_key_wait, :wait
    def wait(frames)
      web_title_key_wait(frames)
      WebTitleKey.check(frames)
    end
  end
end

#@PATCHES@
WebBoot.start
