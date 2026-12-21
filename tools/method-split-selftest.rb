# encoding: UTF-8
# WebMethodSplit 자체 시험(실제 코어 안에서 실행). 원래 메서드와 나눈 메서드의 반환값·부작용·오류 줄 번호를 비교한다.
# 사용: 시험 빌드에서만 patches/method_split.rb 끝에 이어 붙인다. 커밋·배포 빌드에는 넣지 않는다.
module MethodSplitSelftest
  SRC = <<'RUBY'
class MS_CLASS
  def initialize; @log = []; end
  def pat n
    @log << :pre
    base = n * 2
    case n
    when 0
      return :zero
    when 1
      ray_x = 10
      ray_y = 20
    when 2, 3
      sframe = 5
      ray_x = sframe + n
    when 4
      [1, 2, 3].each { |v| return v * 100 if v == 2 }
    when 5
      a, ray_y = 7, 8
      ray_x = a
    when 6
      ray_x = sframe
    when 7..9
      @log << :range
    when 10
      x = 1
      x += 1 # コメント x = 99
      ray_x = x
    when 11
      for i in 0...3
        ray_y = i
      end
      ray_x = i
    when 12
      return
    when 13
      raise ArgumentError, 'boom'
    when 14
      ray_x = base + 1
    when 15
      base = 7
      ray_y = base
    end
    @log << :after
    [ray_x, ray_y, base, @log.dup]
  end
end
RUBY
  # 들여쓰기가 틀린 안쪽 when에서 잘리면 조각 번역이 실패해 원래 메서드로 돌아가야 한다.
  SRC2 = <<'RUBY'
class MS_CLASS2
  def pat2 n
    case n
    when 1
      case n * 2
    when 2
        r = :inner
      end
    when 3
      r = :three
    end
    r
  end
end
RUBY

  def self.call(obj, name, n)
    obj.__send__(name, n)
  rescue StandardError => e
    [:error, e.class.name, e.backtrace_locations && e.backtrace_locations.first && e.backtrace_locations.first.lineno]
  end

  def self.split(src, name, chunk_lines)
    source, job = WebMethodSplit.split_source(src, name, 'selftest', chunk_lines)
    raise "split failed: #{job}" unless source
    job[:entry] = [0, name, '', src]
    job[:whole] = src
    WebMethodSplit::PENDING[name.to_sym] = job
    WebMethodSplit::NAMES[name.to_sym] = job[:names]
    eval(source, TOPLEVEL_BINDING, 'selftest', 1)
    job
  end

  def self.run
    eval(SRC.gsub('MS_CLASS', 'MSOrig'), TOPLEVEL_BINDING, 'selftest', 1)
    job = split(SRC.gsub('MS_CLASS', 'MSSplit'), 'pat', 2)
    bad = (-1..16).map { |n| [n, call(MSOrig.new, :pat, n), call(MSSplit.new, :pat, n)] }.reject { |_, a, b| a == b }
    eval(SRC2.gsub('MS_CLASS2', 'MSOrig2'), TOPLEVEL_BINDING, 'selftest', 1)
    split(SRC2.gsub('MS_CLASS2', 'MSSplit2'), 'pat2', 1)
    bad += (0..4).map { |n| [n, call(MSOrig2.new, :pat2, n), call(MSSplit2.new, :pat2, n)] }.reject { |_, a, b| a == b }
    fallback = !WebMethodSplit::NAMES.key?(:pat2)
    split_used = WebMethodSplit::NAMES.key?(:pat) && MSSplit.method_defined?(:__wp_split_pat_0)
    if bad.empty? && fallback && split_used && job[:chunks].size >= 5 && job[:carry] == ['base'] && job[:out] == %w[base ray_x ray_y]
      puts "[MS_SELFTEST] PASS cases=23 chunks=#{job[:chunks].size} out=#{job[:out].join(',')} fallback=#{fallback}"
    else
      puts "[MS_SELFTEST] FAIL bad=#{bad.inspect} fallback=#{fallback} split=#{split_used} chunks=#{job[:chunks].size}"
    end
  rescue Exception => e
    puts "[MS_SELFTEST] FAIL #{e.class}: #{e.message} #{e.backtrace && e.backtrace.first(3).inspect}"
  end
end
MethodSplitSelftest.run
