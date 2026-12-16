# encoding: UTF-8
# 연출 상태칸은 창 배경이 투명하므로 숫자 재조판 때 칸의 바탕색을 보존한다.
module WebBattleNumberBackground
  module Status
    def output_status
      bitmap=@status_window.contents
      previous=bitmap.instance_variable_get(:@web_battle_number_background)
      bitmap.instance_variable_set(:@web_battle_number_background,set_skn_color(1))
      super
    ensure
      bitmap.instance_variable_set(:@web_battle_number_background,previous) if bitmap
    end
  end
  module Erase
    def clear_rect(*args)
      background=instance_variable_get(:@web_battle_number_background)
      # 일반 지우기와 다른 화면은 그대로 두고 숫자 조판 내부의 지우기만 바꾼다.
      return super unless background && @web_drawing_digits
      fill_rect(*args,background)
    end
  end
end
Bitmap.prepend(WebBattleNumberBackground::Erase)
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  script=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Battle_Anime <') }
  raise 'Battle number background script missing' unless script
  script[3]+="\nScene_Db_Battle_Anime.prepend(WebBattleNumberBackground::Status)\n"
end
puts '[web-patch] Battle number background ready'
