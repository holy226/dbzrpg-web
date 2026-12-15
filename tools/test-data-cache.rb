# 실제 mkxp-z Ruby에서 실행하는 합성 자료 계약 시험. 게임 자료는 포함하지 않는다.
module DataCacheContract
  class UnusualEquality
    def ==(other)
      true
    end
  end
  def self.check(value, message)
    raise 'Data cache contract: ' + message unless value
    @checks += 1
  end

  def self.run
    @checks = 0
    store = WebDataCache::Store.new
    calls = 0
    shared = "한글\\V[1]"
    source = [[1, shared, shared], [nil, true, false, 1.25]]
    first = store.fetch('Data/_chaskill.rvdata') { calls += 1; source }
    first[0][1].replace('changed')
    first[0] << 'new'
    second = store.fetch('Data/_chaskill.rvdata') { calls += 1; raise 'unexpected read' }
    check(calls == 1, 'repeated skill table must read once')
    check(second[0].length == 3 && second[0][1] == shared && source[0][1] == shared, 'deep copy must isolate mutation')
    check(second[0][1].equal?(second[0][2]), 'copy must preserve shared references')
    check(!first.equal?(second) && !first[0].equal?(second[0]), 'each skill result must be fresh')
    check(second[0][1].encoding == shared.encoding, 'copy must preserve string encoding')
    check(Marshal.dump(second) == Marshal.dump(source), 'copy must preserve Marshal content')
    circular = []; circular << circular
    clone = WebDataCache.copy(circular)
    check(clone[0].equal?(clone) && !clone.equal?(circular), 'copy must preserve cycles')
    WebDataCache::PATHS[1..-1].each do |path|
      calls = 0
      value = [[1, 'readonly']]
      a = store.fetch(path) { calls += 1; value }
      b = store.fetch(path) { calls += 1; nil }
      check(calls == 1 && a.equal?(b), 'readonly table must share: ' + path)
    end
    ['Save1.rvdata', 'Data/Map001.rvdata', 'Data/Actors.rvdata', 'data/_chaskill.rvdata'].each do |path|
      calls = 0
      2.times { store.fetch(path) { calls += 1; [] } }
      check(calls == 2, 'unlisted path must bypass: ' + path)
    end
    failed = WebDataCache::Store.new
    begin
      failed.fetch(WebDataCache::PATHS[0]) { raise IOError, 'synthetic read failure' }
    rescue IOError
    end
    check(failed.fetch(WebDataCache::PATHS[0]) { [[99]] } == [[99]], 'failure must permit retry')
    unusual = WebDataCache::Store.new
    calls = 0
    2.times { unusual.fetch(WebDataCache::PATHS[0]) { calls += 1; [Object.new] } }
    check(calls == 2, 'custom objects must bypass cache')
    check(!WebDataCache.table?([UnusualEquality.new]), 'custom equality must not bypass type validation')
    decorated = []
    decorated.instance_variable_set(:@extra, 'state')
    check(!WebDataCache.table?(decorated), 'array instance variables must not be discarded')
    check(Kernel.private_method_defined?(:load_data), 'Kernel load_data must remain private')
    puts ["[LP_CACHE_TEST]", Time.now.to_f * 1000, 'passed', @checks].join("\t")
  end
end
DataCacheContract.run
