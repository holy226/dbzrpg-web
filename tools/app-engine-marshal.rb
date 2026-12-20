# encoding: UTF-8
# 시험 전용. 아이폰 앱 엔진(mkxp-z-apple-mobile v39)의 Marshal.load는 두 번째 인자(콜백)를 버린다.
# 공개 원본의 filesystem-binding.cpp에서 확인한 동작만 흉내 내며 합본에는 넣지 않는다.
if $web_boot_count.nil?
  class << Marshal
    alias_method :_mkxp_load_alias, :load unless method_defined?(:_mkxp_load_alias)
    def load(source, callback = nil)
      _mkxp_load_alias(source, proc { |value| value })
    end
  end
  puts '[app-engine] Marshal.load ignores the callback'
end
