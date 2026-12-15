# encoding: UTF-8
# 실제 코어에서만 실행하는 로컬 QA 계측이다. 제품 번들에는 넣지 않는다.
module QA1
  def self.wait(tag)
    Graphics.transition(0)
    3.times { Graphics.update; Input.update }
    puts "[QA_READY] #{tag}"
    loop do
      Graphics.update; Input.update
      break if Input.trigger?(Input::C)
      yield if block_given?
    end
    8.times { Graphics.update; Input.update }
  end
end
class Scene_Title
  def main
    load_database
    create_game_objects
    Graphics.update
    if defined?(WebMessageSpacing)
      cases = {
        '화자「대사」'=>'화자 「대사」',
        '화자 「대사」'=>'화자 「대사」',
        '화자　「대사」'=>'화자　「대사」',
        '일반 서술문입니다.'=>'일반 서술문입니다.',
        "화자「첫 줄」\x00다른 화자「다음 줄」"=>"화자 「첫 줄」\x00다른 화자 「다음 줄」",
        "\x06화자「대사」"=>"\x06화자「대사」"
      }
      cases.each do |input, expected|
        result = WebMessageSpacing.separate(input)
        raise 'Message spacing regression' unless result == expected
        raise 'Message spacing applied twice' unless WebMessageSpacing.separate(result) == result
      end
      puts '[QA_SPACING_CASES] passed=6 idempotent=true'
    end
    # 번들에 들어 있는 원문을 조사한다. 이름과 구분 문자를 그대로 로그에 남긴다.
    samples = []
    [1,2,3,4,5,7].each do |id|
      begin
        map = load_data(sprintf('Data/Map%03d.rvdata', id))
        map.events.values.each do |event|
          event.pages.each do |page|
            page.list.each do |command|
              if command.code == 401
                text = command.parameters[0]
                samples << text if text.include?('「') || text.include?('\\N[')
              end
            end
          end
        end
      rescue Exception => e
        puts "[QA_SCAN] #{id}: #{e.message}"
      end
    end
    samples[0,20].each { |text| puts "[QA_SOURCE] #{text.inspect}" }
    menu = Window_Command.new(400, (0...80).map { |i| "#{i}: 메뉴" }, 2, 8)
    menu.x = 100; menu.y = 40
    last = menu.index
    QA1.wait('menu') do
      menu.update
      if menu.index != last
        puts "[QA_CURSOR] #{last} #{menu.index} #{Graphics.frame_count}"
        last = menu.index
      end
    end
    menu.dispose
    $game_message.clear
    $game_switches[881] = true
    message = Window_Message.new
    # 실데이터의 첫 대사. 없을 때는 실패하여 임의의 대사로 대체하지 않는다.
    raise 'No real dialogue sample' if samples.empty?
    text = samples.find { |s| s.include?('「') && !s.include?('\\N[') }
    $game_message.texts = [text]
    $game_message.position = 1
    puts "[QA_MESSAGE] #{text.inspect}"
    90.times { message.update; Graphics.update; Input.update }
    QA1.wait('speaker')
    message.dispose
    # 동일한 실제 글자열을 경계와 안쪽에 그려 픽셀 잘림을 비교한다.
    window = Window_Base.new(0,80,640,250)
    window.contents.font.size = 24
    window.contents.draw_text(0,0,600,24,text)
    window.contents.draw_text(16,48,580,24,text)
    # 실제 첫 글자를 독립 비트맵에 그려 안쪽 기준과 RGBA를 비교한다.
    first = text.slice(/./m)
    edge = Bitmap.new(80,64); inset = Bitmap.new(112,96)
    [edge,inset].each { |b| b.font = window.contents.font }
    edge.draw_text(0,0,40,24,first)
    inset.draw_text(16,16,40,24,first)
    differences = 0; ink = 0
    (0...64).each do |y|
      (0...80).each do |x|
        a = edge.get_pixel(x,y); b = inset.get_pixel(x+16,y+16)
        ink += 1 if b.alpha > 0
        # 알파 0의 RGB는 표시되지 않으며 코어의 빈 픽셀 표현이 다를 수 있다.
        differences += 1 if a.alpha != b.alpha || (b.alpha > 0 && [a.red,a.green,a.blue] != [b.red,b.green,b.blue])
      end
    end
    puts "[QA_PIXELS] first=#{first.inspect} ink=#{ink} differences=#{differences}"
    edge.dispose; inset.dispose
    QA1.wait('clipping')
    puts '[QA_DONE]'
    loop { Graphics.update; Input.update }
  end
end
class Window_Message
  alias_method :qa1_convert_special_characters, :convert_special_characters
  def convert_special_characters
    qa1_convert_special_characters
    puts "[QA_EXPANDED] #{@text.inspect}"
  end
end
