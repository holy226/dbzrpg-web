# encoding: UTF-8
# 실제 게임의 anime_pattern 원본과 나눈 버전을 같은 조건에서 실행해 결과를 비교한다(실제 코어, 시험 빌드 전용).
# 그림·소리·입력은 기록만 하는 가짜로 바꾸고, 모든 분기를 여러 프레임 값으로 돌린다.
# 사용: 시험 빌드에서만 patches/method_split.rb 끝에 이어 붙인다. 커밋·배포 빌드에는 넣지 않는다.
module MSRealCheck
  class Budget < StandardError; end
  class Null < BasicObject
    def initialize(log) @log = log end
    def method_missing(name, *args, &block)
      @log << [:null, name, args.size]
      ::Kernel.raise ::MSRealCheck::Budget if @log.size > 20000
      self
    end
    def respond_to_missing?(*) true end
    def coerce(other) [other, 0] end
    def to_i; 0 end
    def to_int; 0 end
    def to_f; 0.0 end
    def to_s; '' end
    def to_str; '' end
    def to_ary; [] end
    def inspect; 'NULL' end
  end

  def self.value(v)
    case v
    when nil, true, false, Numeric, Symbol then v
    when String then v.dup.force_encoding('BINARY')
    when Array then v.size > 50 ? [:array, v.size] : v.map { |x| value(x) }
    else
      (v.__send__(:inspect) == 'NULL' rescue false) ? :null : v.class.name
    end
  end

  def self.prepare_stubs(klass, name)
    owners = klass.ancestors.take_while { |a| a != Object }
    names = owners.flat_map { |a| a.instance_methods(false) + a.private_instance_methods(false) }.uniq
    names.reject { |m| m == name || m.to_s.start_with?('__wp_split_') }
  end

  def self.stub_class(base, names)
    Class.new(base) do
      names.each do |m|
        define_method(m) do |*args, &block|
          @__ms_log << [:call, m, args.map { |a| MSRealCheck.value(a) }]
          0
        end
      end
    end
  end

  # 앞에 끼운(prepend) 패치 메서드가 아니라 싱글턴 클래스가 직접 가진 원래 메서드를 보관한다.
  def self.own_method(mod, m)
    um = mod.method(m).unbind
    um = um.super_method while um && um.owner != mod.singleton_class
    um
  end

  def self.swap(saved, mod, m, &body)
    saved << [mod, m, own_method(mod, m)]
    mod.singleton_class.__send__(:define_method, m, &body)
  end

  def self.swap_singletons(log)
    saved = []
    {Audio => :log, Graphics => :log, Input => :false, Cache => :null}.each do |mod, kind|
      mod.singleton_methods(false).each do |m|
        swap(saved, mod, m) do |*args, &block|
          log[0] << [mod.name.to_sym, m, args.map { |a| MSRealCheck.value(a) }]
          kind == :false ? false : (kind == :null ? Null.new(log[0]) : 0)
        end
      end
    end
    [Bitmap, Sprite, Plane, Viewport, Window, Tilemap].each do |cls|
      swap(saved, cls, :new) { |*args, &block| log[0] << [cls.name.to_sym, :new, args.size]; Null.new(log[0]) }
    end
    saved
  end

  def self.restore(saved)
    saved.reverse_each do |mod, m, original|
      if original
        mod.singleton_class.__send__(:define_method, m, original)
      else
        mod.singleton_class.__send__(:remove_method, m)
      end
    end
  end

  # 메서드가 바꾸는 전역 변수는 실행마다 처음 값의 새 사본으로 되돌린다(원본 실행이 분할판에 영향 주지 않게).
  def self.reset_globals(globals)
    globals.each { |g, dump, ref| eval("#{g} = MSRealCheck.fresh(dump, ref)", binding) }
  end

  def self.fresh(dump, ref)
    dump ? Marshal.load(dump) : ref
  end

  def self.global_state(globals)
    globals.map { |g, _dump, _ref| v = eval(g); [g, (Marshal.dump(v) rescue value(v))] }
  end

  def self.run_one(cls, name, ivars, nulls, globals, n, frame, log)
    reset_globals(globals)
    obj = cls.allocate
    entries = []
    log[0] = entries
    obj.instance_variable_set(:@__ms_log, entries)
    ivars.each { |iv| obj.instance_variable_set(iv, nulls.include?(iv) ? Null.new(entries) : 0) }
    obj.instance_variable_set(:@battle_anime_frame, frame)
    srand(1234)
    lines = 0
    trace = TracePoint.new(:line) { (lines += 1) > 300000 and raise Budget }
    result = begin
      trace.enable { [:ok, value(obj.__send__(name, n))] }
    rescue Budget
      [:budget]
    rescue StandardError, ScriptError => e
      loc = e.backtrace_locations && e.backtrace_locations.first
      [:error, e.class.name, loc && loc.lineno, (e.respond_to?(:name) ? e.name : nil)]
    end
    state = (obj.instance_variables - [:@__ms_log]).sort.map { |iv| [iv, value(obj.instance_variable_get(iv))] }
    [result, entries.map { |x| x.inspect }, state, global_state(globals)]
  end

  def self.run(klass, job, name, frames)
    original = job[:original]
    values = original.scan(/^[ \t]{0,5}when[ \t]+([^#\r\n]+)/).flat_map { |m| m[0].scan(/-?\d+/).map(&:to_i) }.uniq.sort
    values += [-1, 99999]
    ivars = original.scan(/@[a-z_][A-Za-z0-9_]*/).uniq.map(&:to_sym) - [:@battle_anime_frame]
    nulls = original.scan(/(@[a-z_][A-Za-z0-9_]*)(?:\.(?!to_i\b|abs\b|round\b|floor\b|ceil\b|to_f\b)[a-z_]|\[)/).flatten.uniq.map(&:to_sym)
    written = original.gsub(/#(?!\{)[^\n]*/, '').scan(/(\$[A-Za-z_][A-Za-z0-9_]*)[ \t]*(?:\[[^\]\n]*\][ \t]*)*(?:[-+*\/|&]|\|\||&&)?=(?![=~>])/).flatten.uniq
    globals = written.map { |g| v = eval(g); [g, (Marshal.dump(v) rescue nil), v] }
    names = prepare_stubs(klass, name)
    orig_cls = stub_class(klass, names)
    orig_cls.module_eval(original, job[:file], job[:line])
    split_cls = stub_class(klass, names)
    log = [[]]
    saved = swap_singletons(log)
    bad = []
    stats = Hash.new(0)
    begin
      values.each do |n|
        frames.each do |frame|
          a = run_one(orig_cls, name, ivars, nulls, globals, n, frame, log)
          b = run_one(split_cls, name, ivars, nulls, globals, n, frame, log)
          stats[a[0][0]] += 1
          bad << [n, frame, a[0], b[0], a[1].size, b[1].size, (a[1] == b[1]), (a[2] == b[2]), (a[3] == b[3])] unless a == b
        end
      end
    ensure
      restore(saved)
      globals.each { |g, _dump, ref| eval("#{g} = ref", binding) }
    end
    if bad.empty?
      puts "[MS_REAL] PASS #{name} values=#{values.size} runs=#{values.size * frames.size} globals=#{written.join(',')} #{stats.inspect}"
    else
      puts "[MS_REAL] FAIL #{name} #{bad.size} first=#{bad.first(5).inspect[0, 1500]}"
    end
  rescue Exception => e
    puts "[MS_REAL] FAIL #{name} #{e.class}: #{e.message[0, 300]} #{e.backtrace && e.backtrace.first(4).inspect}"
  end
end

class << WebMethodSplit
  alias_method :__ms_real_define, :define
  def define(klass, name)
    job = WebMethodSplit::PENDING[name]
    __ms_real_define(klass, name)
    ($ms_real_jobs ||= []) << [klass, job, name] if job && %i[anime_pattern z1field].include?(name)
  end
end

# 모든 스크립트가 정의된 뒤(첫 화면 갱신)에 한 번 비교한다.
class << Graphics
  alias_method :__ms_real_update, :update
  def update(*args)
    if $ms_real_jobs
      jobs = $ms_real_jobs
      $ms_real_jobs = nil
      jobs.each { |klass, job, name| MSRealCheck.run(klass, job, name, name == :anime_pattern ? [0, 1, 10, 40] : [0]) }
    end
    __ms_real_update(*args)
  end
end
