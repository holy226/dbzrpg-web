# encoding: UTF-8
# 네 초기화 테이블만 보관한다. 저장 파일·맵·일반 데이터는 원래 load_data를 쓴다.
# _chaskill의 문자열은 화면 출력의 gsub!로 바뀔 수 있어 매번 별도 객체로 돌려준다.
module WebDataCache
  PATHS = ['Data/_chaskill.rvdata', 'Data/_scombo.rvdata',
           'Data/_tecspark.rvdata', 'Data/_card_compo.rvdata'].freeze

  # 원본 테이블의 배열/문자열 공유 참조도 복사 안에서는 유지한다.
  # 예상 밖 사용자 객체가 있으면 캐시하지 않아 Marshal 훅 등의 의미를 바꾸지 않는다.
  def self.table?(value, seen = {})
    return true if value.nil? || value.equal?(true) || value.equal?(false) || value.instance_of?(Integer) || value.instance_of?(Float)
    return false unless (value.instance_of?(Array) || value.instance_of?(String)) && value.instance_variables.empty?
    return true if seen[value.object_id]
    seen[value.object_id] = true
    value.instance_of?(String) || value.all? { |entry| table?(entry, seen) }
  end

  def self.copy(value, seen = {})
    return value unless value.instance_of?(Array) || value.instance_of?(String)
    return seen[value.object_id] if seen.has_key?(value.object_id)
    result = value.instance_of?(String) ? value.dup : []
    seen[value.object_id] = result
    value.each { |entry| result << copy(entry, seen) } if value.instance_of?(Array)
    result
  end

  class Store
    def initialize
      @entries = {}
    end

    def fetch(path)
      return yield unless path.instance_of?(String) && PATHS.include?(path)
      unless @entries.has_key?(path)
        value = yield
        return value unless WebDataCache.table?(value)
        @entries[path.dup.freeze] = value
      end
      value = @entries[path]
      path == PATHS[0] ? WebDataCache.copy(value) : value
    end
  end

  STORE = Store.new
end

module Kernel
  unless private_method_defined?(:web_data_cache_original_load_data)
    alias_method :web_data_cache_original_load_data, :load_data
    def load_data(*args, &block)
      return web_data_cache_original_load_data(*args, &block) unless args.length == 1 && !block
      WebDataCache::STORE.fetch(args[0]) { web_data_cache_original_load_data(*args) }
    end
    private :load_data, :web_data_cache_original_load_data
  end
end
