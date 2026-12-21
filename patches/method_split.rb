# encoding: UTF-8
# 6만 5천 줄짜리 anime_pattern(약 350MB)과 1만 4천 줄짜리 z1field(약 44MB)를 루비가 통째로 번역하는 순간 WASM 메모리가 튄다.
# 아이폰은 이 크기에서 게임을 강제로 다시 연다. case 분기를 조각 메서드로 나눠 하나씩 번역한다.
# 원래 줄 번호를 지키고, 조각 번역이 하나라도 실패하면 원래 메서드를 그대로 번역한다.
module WebMethodSplit
  FALL = Object.new.freeze
  MISS = Object.new.freeze
  PENDING = {}
  NAMES = {}
  CHUNK_LINES = 2500
  IDENT = '[a-z_][A-Za-z0-9_]*'
  IDENT_RE = /#{IDENT}/
  COMMENT = /#(?!\{)[^\n]*/
  ASSIGN = /(?<![\w@$.:?!])(#{IDENT})[ \t]*(?:\|\||&&|\*\*|<<|>>|[-+*\/%|&^])?=(?![=~>])/
  MULTI = /(?<![\w@$.:])((?:\*?#{IDENT}[ \t]*,[ \t]*)+\*?#{IDENT})[ \t]*,?[ \t]*=(?![=~>])/
  FOR = /\bfor[ \t]+(#{IDENT}(?:[ \t]*,[ \t]*#{IDENT})*)[ \t]+in\b/
  WORD = /(?<![\w@$.:])#{IDENT}/

  EQ_LINE = /^[^\n=]*=[^\n]*/
  # 메서드 지역 변수가 되는 이름(대입·다중 대입·for 변수)을 모은다. = 가 있는 줄만 C 정규식으로 골라 훑는다.
  # words가 참이면 등장 낱말도 돌려준다(짧은 case 뒷부분에만 쓴다).
  def self.scan_code(text, words = false)
    code = text.gsub(COMMENT, '')
    eq = code.scan(EQ_LINE).join("\n")
    names = eq.scan(ASSIGN).flatten
    eq.scan(MULTI).each { |m| names.concat(m[0].scan(IDENT_RE)) } if eq.include?(',')
    code.scan(FOR).each { |m| names.concat(m[0].scan(IDENT_RE)) } if code.include?('for')
    [names.uniq, words ? code.scan(WORD).uniq : nil]
  end

  # 성공하면 [새 원문, 작업], 구조가 예상과 다르면 [nil, 이유]를 돌려준다. 받은 원문은 바꾸지 않는다.
  def self.split_source(text, name, file, chunk_lines = CHUNK_LINES)
    # 일본어가 섞인 UTF-8에서 글자 위치 계산은 매번 처음부터 세므로 느리다. 바이트 문자열로 자르고 끝에 UTF-8로 되돌린다.
    src = text.b
    head = /^([ \t]*)def[ \t]+#{Regexp.escape(name)}(?:[ \t]*\([ \t]*([^()#\r\n]*?)[ \t]*\)|[ \t]+([^()#\r\n]*?))?[ \t]*\r?$/
    m = head.match(src) or return [nil, 'def not found']
    indent = m[1]
    params = (m[2] || m[3] || '').strip
    return [nil, 'params'] unless params =~ /\A(?:#{IDENT}(?:[ \t]*,[ \t]*#{IDENT})*)?\z/
    param_list = params.split(',').map(&:strip)
    body_from = m.end(0) + 1
    e_m = /^#{indent}end[ \t]*\r?$/.match(src, body_from) or return [nil, 'end not found']
    region = src[body_from...e_m.begin(0)]
    return [nil, 'nested definition'] if region =~ /^ {0,#{indent.size}}(?:def|class|module|end)\b/
    body_indent = indent + '  '
    c_m = /^[ \t]*case\b[^\n]*/.match(region) or return [nil, 'case not found']
    case_line = c_m[0]
    return [nil, 'case shape'] unless case_line =~ /\A#{body_indent}case[ \t]+(#{IDENT})[ \t]*\r?\z/ && param_list.include?($1)
    # case 앞에서 만든 지역 변수는 조각 메서드에 인자로 넘긴다(같은 객체·같은 값).
    carry = (scan_code(region[0...c_m.begin(0)])[0] - param_list).sort
    args = (param_list + carry).join(', ')
    case_from = c_m.end(0) + 1
    ce_m = /^#{body_indent}end[ \t]*\r?$/.match(region, case_from) or return [nil, 'case end not found']
    case_body = region[case_from...ce_m.begin(0)]
    after = region[ce_m.end(0)..-1]
    starts = []
    case_body.scan(/^#{body_indent}when\b/) { starts << $~.begin(0) }
    return [nil, 'few branches'] if starts.size < 2
    return [nil, 'code before first when'] unless case_body[0...starts[0]].gsub(COMMENT, '').strip.empty?
    # 분기 시작 줄 번호를 누적해 약 chunk_lines줄마다 자른다. 첫 조각은 case 다음 줄부터 시작한다.
    cuts = [0]
    cut_lines = [0]
    line = 0
    anchor = nil
    previous = 0
    starts.each do |pos|
      line += case_body[previous...pos].count("\n")
      previous = pos
      if anchor.nil?
        anchor = line
      elsif line - anchor >= chunk_lines
        cuts << pos
        cut_lines << line
        anchor = line
      end
    end
    return [nil, 'single chunk'] if cuts.size < 2
    base = src[0, body_from + case_from].count("\n") + 1
    texts = cuts.each_with_index.map { |s, k| case_body[s...(cuts[k + 1] || case_body.size)] }
    scans = texts.map { |text| scan_code(text) }
    out = (scans.map(&:first).flatten.uniq & scan_code(after, true)[1]).sort
    case_expr = case_line.strip
    before = []
    chunks = texts.each_with_index.map do |text, k|
      # 원래 메서드에서 앞 분기에 대입된 이름은 뒤 분기 어디서든 지역 변수(분기 시작 때 nil)다. 그대로 미리 선언한다.
      pre = ((before | out) - param_list - carry).sort
      before |= scans[k][0]
      # a = b = … = nil로 이으면 이름마다 번역이 한 겹씩 깊어져 스택이 좁은 아이폰에서 엔진이 죽는다. 따로 대입한다.
      code = "def __wp_split_#{name}_#{k}(#{args})\n" +
        pre.map { |v| v + ' = nil' }.join('; ') + "\n" + case_expr + "\n" + text +
        "else\nreturn WebMethodSplit::MISS\nend\n[WebMethodSplit::FALL#{out.map { |v| ', ' + v }.join}]\nend\n"
      [code.force_encoding(Encoding::UTF_8), file, base + cut_lines[k] - 3]
    end
    call = args.empty? ? "WebMethodSplit.dispatch(self, :#{name})" : "WebMethodSplit.dispatch(self, :#{name}, #{args})"
    dispatch = ["#{body_indent}__wp_r = #{call}",
      "#{body_indent}return __wp_r unless WebMethodSplit::MISS.equal?(__wp_r) || (Array === __wp_r && WebMethodSplit::FALL.equal?(__wp_r[0]))"]
    # 어느 분기도 안 맞으면 원래처럼 변수를 건드리지 않는다(대입문이 있으므로 지역 변수로는 잡힌다).
    dispatch << "#{body_indent}#{out.join(', ')}, = __wp_r[1..-1] unless WebMethodSplit::MISS.equal?(__wp_r)" unless out.empty?
    # case 줄부터 case 끝 줄까지를 같은 줄 수의 분배 코드로 바꿔 뒤쪽 줄 번호를 그대로 둔다.
    case_start = body_from + c_m.begin(0)
    case_stop = body_from + ce_m.end(0)
    newlines = src[case_start...case_stop].count("\n")
    return [nil, 'short case'] if newlines < dispatch.size - 1
    # 원래 메서드 끝 end 바로 뒤(줄 끝 \r 앞)에 조각 정의 호출을 붙인다.
    end_insert = e_m.begin(0) + indent.size + 3
    source = src[0...case_start] + dispatch.join("\n") + "\n" * (newlines - dispatch.size + 1) +
      src[case_stop...end_insert] + ";WebMethodSplit.define(self, :#{name})" + src[end_insert..-1]
    job = {chunks: chunks, original: src[m.begin(0)...e_m.end(0)].force_encoding(Encoding::UTF_8), file: file,
      line: src[0, m.begin(0)].count("\n") + 1, out: out, carry: carry,
      names: chunks.size.times.map { |k| :"__wp_split_#{name}_#{k}" }}
    [source.force_encoding(Encoding::UTF_8), job]
  end

  def self.install(entry, index, name)
    file = format('%03d:%s', index, entry[1].to_s)
    started = Time.now.to_f
    source, job = split_source(entry[3], name, file)
    elapsed = ((Time.now.to_f - started) * 1000).round
    unless source
      puts "[web-patch] Method split skipped: #{name} (#{job})"
      return false
    end
    job[:entry] = entry
    job[:whole] = entry[3]
    entry[3] = source
    PENDING[name.to_sym] = job
    NAMES[name.to_sym] = job[:names]
    puts "[web-patch] Method split prepared: #{name} chunks=#{job[:chunks].size} out=#{job[:out].join(',')} carry=#{job[:carry].join(',')} #{elapsed}ms"
    true
  end

  # 클래스 본문에서 원래 메서드 끝 줄 바로 뒤에 호출된다. 조각마다 따로 번역해 메모리 최고치를 낮춘다.
  def self.define(klass, name)
    job = PENDING.delete(name) or return
    started = Time.now.to_f
    begin
      job[:chunks].each { |code, file, line| klass.module_eval(code, file, line) }
      elapsed = ((Time.now.to_f - started) * 1000).round
      puts "[web-patch] Method split ready: #{name} chunks=#{job[:chunks].size} #{elapsed}ms"
    rescue ScriptError, StandardError => e
      puts "[web-patch] Method split fallback: #{name} #{e.class}: #{e.message.to_s[0, 160]}"
      NAMES.delete(name)
      # 앱에서 타이틀로 돌아가면 이 칸을 다시 읽는다. 그때도 원래 메서드가 되도록 본문을 되돌린다.
      job[:entry][3] = job[:whole]
      klass.module_eval(job[:original], job[:file], job[:line])
    end
  end

  def self.dispatch(obj, name, *args)
    NAMES[name].each do |sym|
      result = obj.__send__(sym, *args)
      return result unless MISS.equal?(result)
    end
    MISS
  end
end

if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  # 메서드 이름 → 정의 줄. 최고 메모리를 실제로 낮추는 것만 고른다(battle_start는 영향 없음 확인).
  {'anime_pattern' => /^  def anime_pattern n\r?$/, 'z1field' => /^  def z1field event_no\r?$/}.each do |name, pattern|
    index = $RGSS_SCRIPTS.index { |entry| entry.is_a?(Array) && entry[3].is_a?(String) && entry[3].match?(pattern) }
    if index
      WebMethodSplit.install($RGSS_SCRIPTS[index], index, name)
    else
      puts "[web-patch] Method split skipped: #{name} (script not found)"
    end
  end
end
