# encoding: UTF-8
# Ruby 1.8 호환 모드가 건너뛰는 코어의 Marshal UTF-8 보정을 복원한다.
# preload는 구문 변환 없이 실행되어 이 코드 자체는 현대 Ruby로 동작한다.
module WebTextEncoding
  def self.normalize(value)
    if value.is_a?(String) && value.encoding == Encoding::ASCII_8BIT
      candidate = value.dup.force_encoding(Encoding::UTF_8)
      # zlib/픽셀/기타 바이너리는 바이트를 손실시키거나 임의 디코딩하지 않는다.
      if candidate.valid_encoding?
        return candidate if value.frozen?
        value.force_encoding(Encoding::UTF_8)
      end
    end
    value
  end
end

class << Marshal
  unless method_defined?(:web_original_load)
    # 아이폰 앱 엔진의 Marshal.load는 두 번째 인자(콜백)를 버리거나 거절한다.
    # 그때는 엔진이 남겨 둔 루비 원래 함수(_mkxp_load_alias)를 쓴다.
    called = false
    begin
      ::Marshal.load(::Marshal.dump('a'), proc { |value| called = true; value })
    rescue ArgumentError
      nil
    end
    alias_method :web_original_load, called ? :load : :_mkxp_load_alias
    def load(source, callback = nil)
      web_original_load(source, proc do |value|
        value = WebTextEncoding.normalize(value)
        callback ? callback.call(value) : value
      end)
    end
    alias_method :restore, :load
  end
end

# 기존 동작을 보존하며 문자열/공유 참조/바이너리/사용자 콜백을 시작 시 검사한다.
text = "한글 タイトルに戻る"
binary = "\xFF\xFE\x00".b
shared = text.b
fixture = [shared, shared, binary]
fixture << fixture
restored = Marshal.load(Marshal.dump(fixture))
raise "Marshal UTF-8 normalization failed" unless restored[0].encoding == Encoding::UTF_8 && restored[0].include?("タイトル")
raise "Marshal references changed" unless restored[0].equal?(restored[1]) && restored[3].equal?(restored)
raise "Marshal binary changed" unless restored[2].encoding == Encoding::ASCII_8BIT && restored[2].bytes == binary.bytes
seen_utf8 = false
Marshal.restore(Marshal.dump(text.b), proc { |value| seen_utf8 = value.encoding == Encoding::UTF_8 if value.is_a?(String); value })
raise "Marshal callback failed" unless seen_utf8
puts "[web-patch] Marshal UTF-8 normalization ready (references/binary/callback passed)"

# 코어는 먼저 소스를 풀고 preload 뒤에 slot 3을 eval한다.
# 원래 ASCII-8BIT 소스를 eval하면 일본어/한글 리터럴도 바이너리가 된다.
# 소스 바이트와 줄 번호는 바꾸지 않고 평가 인코딩만 명시한다.
source_count = 0
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  $RGSS_SCRIPTS.each do |entry|
    next unless entry.is_a?(Array) && entry[3].is_a?(String)
    source = entry[3].dup.force_encoding(Encoding::UTF_8)
    raise "Invalid UTF-8 game script" unless source.valid_encoding?
    entry[3] = source
    source_count += 1
  end
end
puts "[web-patch] UTF-8 eval sources ready: #{source_count}"
