# encoding: UTF-8
# 웹에서는 INI와 경로를 UTF-8로 통일하므로 ANSI 왕복 변환을 하지 않는다.
module EasyConv
  def s2u(text)
    text.to_s.delete("\0")
  end
  def u2s(text)
    text.to_s.delete("\0")
  end
  module_function :s2u, :u2s
end
