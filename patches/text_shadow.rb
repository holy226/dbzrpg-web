# encoding: UTF-8
# 끔에서는 게임이 개별 글꼴이나 기본값에 true를 써도 그림자를 허용하지 않는다.
# 켬에서는 게임이 지정한 값을 그대로 사용하며 시작 기본값만 true로 둔다.
module WebTextShadow
  ENABLED = false
end

class Font
  unless method_defined?(:web_original_shadow=)
    alias_method :web_original_shadow=, :shadow=
  end
  def shadow=(value)
    self.web_original_shadow = WebTextShadow::ENABLED ? value : false
  end

  class << self
    unless method_defined?(:web_original_default_shadow=)
      alias_method :web_original_default_shadow=, :default_shadow=
    end
    def default_shadow=(value)
      self.web_original_default_shadow = WebTextShadow::ENABLED ? value : false
    end
  end
end

Font.default_shadow = WebTextShadow::ENABLED
# 실제 코어 getter로 기본값·개별 true 요청·false 요청을 검사한다.
shadow_probe = Font.new
shadow_probe.shadow = true
shadow_forced_true = shadow_probe.shadow
Font.default_shadow = true
raise "Text shadow instance policy failed" unless shadow_forced_true == WebTextShadow::ENABLED
raise "Text shadow default policy failed" unless Font.default_shadow == WebTextShadow::ENABLED
shadow_probe.shadow = false
Font.default_shadow = false
raise "Text shadow false request failed" unless shadow_probe.shadow == false && Font.default_shadow == false
Font.default_shadow = WebTextShadow::ENABLED
puts "[web-patch] Text shadow ready: enabled=#{WebTextShadow::ENABLED} default=#{Font.default_shadow} forced_true=#{shadow_forced_true}"
shadow_probe = nil
