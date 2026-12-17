# encoding: UTF-8
# 전투 메시지와 줄거리만 문자열 단위로 조판한다. 다른 문자표 복사는 보존한다.
module WebMessageLayout
  SIZE = 32
  LINE = 32
  def self.text(value)
    WebImageText.resolve_particles(value).tr('　', ' ')
  end
  def self.draw(bitmap,x,y,value)
    value=text(value)
    previous=bitmap.font.dup
    begin
      bitmap.font=Font.new('Noto Sans KR',SIZE)
      bitmap.font.bold=false;bitmap.font.italic=false;bitmap.font.shadow=false
      bitmap.font.outline=false if bitmap.font.respond_to?(:outline=)
      bitmap.font.color=Color.new(0,0,0,255)
      x=[x,0].max;y=[y,0].max
      available=bitmap.width-x-2
      return if available<=0
      # RGSS draw_text는 가로만 압축한다. 높이도 비례하도록 넘치는 줄만 크기를 줄인다.
      natural=bitmap.text_size(value).width
      if natural>available
        bitmap.font.size=[(SIZE*available.to_f/natural).floor,1].max
        bitmap.font.size-=1 while bitmap.font.size>1 && bitmap.text_size(value).width>available
      end
      bitmap.draw_text(x,y,available,LINE,value)
    ensure
      bitmap.font=previous
    end
  end
  module Copy
    def blt(x,y,source,rect,opacity=255)
      value=source.instance_variable_get(:@web_message_text)
      if @web_battle_message && value && rect.x==0 && rect.y==0 && opacity==255
        WebMessageLayout.draw(self,x,y+2,value)
        return self
      end
      super
    end
  end
end
Bitmap.prepend(WebMessageLayout::Copy)

if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  share=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('def output_ed_mozi') }
  battle=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Battle <') }
  message=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Window_Message <') }
  story=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Story_So_Far') }
  raise 'Message layout scripts missing' unless share && battle && message && story
  story[3]+=<<'RUBY'

class Scene_Story_So_Far
  alias_method :web_message_layout_title, :create_window
  def create_window
    web_message_layout_title
    # 제목도 본문과 같은 크기로 키워 창 가운데에 다시 쓴다.
    c=@titale_window.contents
    c.clear
    c.font.size=WebMessageLayout::SIZE+4
    c.font.color.set(0,0,0)
    c.draw_text(0,0,c.width,c.height,'줄거리',1)
  end
end
RUBY
  share[3]+=<<'RUBY'

module Share
  alias_method :web_message_layout_output, :output_mozi
  def output_mozi(value)
    result=web_message_layout_output(value)
    # 원래 메서드가 value를 제자리 치환했다. 두 번 치환하면 이스케이프가 변한다.
    $tec_mozi.instance_variable_set(:@web_message_text,value.dup)
    result
  end
end
RUBY
  battle[3]+=<<'RUBY'

class Scene_Db_Battle
  alias_method :web_message_layout_create, :create_msg_window
  def create_msg_window
    web_message_layout_create
    # 3행의 32px 조판과 아래 테두리를 480px 화면 안에 확보한다.
    @msg_window.height=130
    @msg_window.create_contents
    @msg_window.contents.instance_variable_set(:@web_battle_message,true)
  end
end
RUBY
  message[3]+=<<'RUBY'

class Window_Message
  alias_method :web_message_layout_update, :update_message
  alias_method :web_message_layout_pause, :input_pause
  def web_story_rows
    [[contents.height/32,1].max,3].min
  end
  def update_message
    return web_message_layout_update unless $scene.is_a?(Scene_Story_So_Far)
    # 줄거리 원문은 제어 코드 없는 서술문이다. 원래 개행과 페이지 대기는 유지한다.
    line,separator,rest=@text.partition("\x00")
    @text=rest
    WebMessageLayout.draw(contents,0,@line_count*32,line)
    @line_count+=1
    if @text.empty?
      finish_message
    elsif @line_count>=web_story_rows
      self.pause=true
    end
  end
  def input_pause
    if $scene.is_a?(Scene_Story_So_Far) && @text && !@text.empty? && @line_count>=web_story_rows &&
       (Input.trigger?(Input::B) || Input.trigger?(Input::C) ||
        ($game_variables[357]==1 && (Input.press?(Input::B) || Input.press?(Input::C))) ||
        (Input.press?(Input::R) && (Input.press?(Input::B) || Input.press?(Input::C))))
      new_page
    end
    web_message_layout_pause
  end
end
RUBY
end
puts '[web-patch] Message layout ready: battle/story only'
