# encoding: UTF-8
# '데미지 표시'(변수 29)의 기본값을 '위'(1)로 둔다. 원래 기본값은 '아래'(0)다.
# 예전 세이브의 '아래'는 처음 불러올 때 한 번만 '위'로 옮긴다. 표식이 세이브에 함께 남으므로
# 그 뒤에 직접 고른 '아래'는 그대로 유지된다.
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  variables = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].match?(/^class Game_Variables\s*$/) }
  limit = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('alias read_save_data_KGC_LimitBreak read_save_data') }
  auto = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('Save_Auto.rvdata') && s[3].match?(/module Auto_Save/) && s[3].match?(/def self\.load\(\)/) }
  raise 'Option default scripts missing' unless variables && limit && auto
  variables[3] += <<'RUBY'

class Game_Variables
  WEB_DAMAGE_PLACE = 29
  alias_method :web_option_initialize, :initialize
  def initialize
    web_option_initialize
    web_damage_default
  end
  def web_damage_default
    return if @web_damage_default
    @web_damage_default = true
    self[WEB_DAMAGE_PLACE] = 1 if self[WEB_DAMAGE_PLACE] == 0
  end
end
RUBY
  limit[3] += <<'RUBY'

class Scene_File
  alias_method :web_option_read_save_data, :read_save_data
  def read_save_data(file)
    result = web_option_read_save_data(file)
    $game_variables.web_damage_default
    result
  end
end
RUBY
  auto[3] += <<'RUBY'

class << DDS::Auto_Save
  alias_method :web_option_load, :load
  def load(*args)
    result = web_option_load(*args)
    $game_variables.web_damage_default if $game_variables
    result
  end
end
RUBY
end
puts '[web-patch] Option defaults ready: damage=top'
