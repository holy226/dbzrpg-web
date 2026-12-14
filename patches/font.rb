# encoding: UTF-8
# 크기와 창 배치는 그대로 두고 한글이 있는 글꼴만 지정한다.
Font.default_name = "Galmuri11 Regular"
puts "[web-patch] Font ready: #{Font.exist?('Galmuri11 Regular')}, size=#{Font.default_size}"
raise "Galmuri11 Regular font missing" unless Font.exist?("Galmuri11 Regular")
