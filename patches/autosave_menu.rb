# encoding: UTF-8
# 타이틀에 '자동 저장'을 넣는다. 원본은 일반 전투가 끝날 때마다 Save_Auto.rvdata를 쓰지만 불러오는 메뉴를 꺼 두었다.
# 불러오기는 '컨티뉴'와 같은 Scene_File#do_load를 쓴다. 원본 Auto_Save.load는 줄거리·위치 복구를 건너뛴다.
module WebAutoSave
  FILE = 'Save_Auto.rvdata'
  LABEL = '자동 저장'
  Slot = Struct.new(:filename)

  # 저장 도중 앱이 꺼지면 잘린 파일이 남는다. 원본은 읽기 오류를 삼키므로 미리 끝까지 읽어 본다.
  def self.ready?(count)
    return false unless File.exist?(FILE) && File.size(FILE) > 0
    read = 0
    File.open(FILE, 'rb') do |file|
      until file.eof?
        Marshal.load(file)
        read += 1
      end
    end
    read == count
  rescue StandardError
    false
  end
end

if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  title = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Title < Scene_Base') && s[3].include?('def command_continue') }
  auto = $RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('module Auto_Save') && s[3].include?('def self.save()') }
  raise 'Autosave menu scripts missing' unless title && auto
  body = auto[3][/def self\.save\(\).*?(?=def self\.load\(\))/m]
  WebAutoSave::COUNT = body.lines.count { |line| line =~ /\A\s*Marshal\.dump\(/ }
  menu = /(when )2(    # オプション\s+command_option\s+when )3(    # シャットダウン)/
  list = '[s1, s2, s4, s3]'
  raise 'Autosave menu layout changed' unless WebAutoSave::COUNT > 40 && title[3].scan(menu).size == 1 &&
    title[3].scan(list).size == 1 && title[3].scan('@command_window.y = 350 - 16').size == 1
  text = title[3].sub(menu) { "when 2    # 자동 저장\n        command_autosave\n      " + $1 + '3' + $2 + '4' + $3 }
  text = text.sub(list, '[s1, s2, WebAutoSave::LABEL, s4, s3]')
  # 한 줄 늘어난 만큼 창을 위로 올린다.
  text = text.sub('@command_window.y = 350 - 16', "@command_window.y = 350 - 16 - 24\n    @autosave_enabled = WebAutoSave.ready?(WebAutoSave::COUNT)\n    draw_autosave_disabled unless @autosave_enabled")
  title[3] = text + <<'RUBY'

class Scene_Title
  # 파일이 없거나 끝까지 읽히지 않으면 흐리게 표시하고 고를 수 없게 한다.
  def draw_autosave_disabled
    contents = @command_window.contents
    contents.clear_rect(0, 2 * 24, contents.width, 24)
    color = contents.font.color.dup
    contents.font.color = Color.new(150, 125, 95, 255)
    contents.draw_text(18, 2 * 24 + 4, contents.width - 18, 24, WebAutoSave::LABEL)
    contents.font.color = color
  end

  def command_autosave
    unless @autosave_enabled
      Sound.play_buzzer
      return
    end
    Sound.play_load
    loader = Scene_File.new(false, true, false)
    loader.instance_variable_set(:@savefile_windows, [WebAutoSave::Slot.new(WebAutoSave::FILE)])
    loader.instance_variable_set(:@index, 0)
    loader.instance_variable_set(:@new_game_plus_flag, false)
    loader.do_load
    finish_autosave_battle
  end

  # 자동 저장은 전투 장면이 닫히기 전에 쓰인다. 원본이 그 뒤에 하는 정리를 마저 한다.
  # 스위치 10이 켜진 채면 필드에서 적이 거의 나오지 않는다.
  def finish_autosave_battle
    [3, 10, 11, 142, 144].each { |id| $game_switches[id] = false }
    $game_switches[143] = true
    $game_variables[21] = 0
    $game_variables[42] = $partyc[0]
    $game_variables[239] = 0
  end
end
RUBY
  puts "[web-patch] Autosave menu ready: objects=#{WebAutoSave::COUNT}"
end
