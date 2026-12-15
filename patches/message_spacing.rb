# encoding: UTF-8
# 대사 원문과 따옴표는 보존하고 명시된 화자와 여는 따옴표 사이만 띄운다.
# 문장 중간의 이름이나 일반 서술문에서 화자 경계를 추측하지 않는다.
module WebMessageSpacing
  def self.separate(text)
    text.gsub(/(^|\x00)([\p{L}\p{N}()（）・· -]{1,24})「/) do
      boundary, speaker = $1, $2
      gap = speaker =~ /[[:space:]　]\z/ ? '' : ' '
      boundary + speaker + gap + '「'
    end
  end
end

# 메시지의 변수·이름 치환이 끝난 뒤, 한 글자씩 그리기 전에 한 번 적용한다.
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  entry = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Window_Message <') }
  raise 'Message window script missing' unless entry
  entry[3] += <<'RUBY'

class Window_Message
  alias_method :web_message_spacing_convert, :convert_special_characters
  def convert_special_characters
    web_message_spacing_convert
    @text = WebMessageSpacing.separate(@text)
  end
end
RUBY
end
puts '[web-patch] Message spacing ready'
