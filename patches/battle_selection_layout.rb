# encoding: UTF-8
# 전투 필살기·아이템 선택과 작전 본문에만 문자열 조판을 적용한다.
module WebBattleSelectionLayout
  SIZE = 32
  def self.draw(bitmap,x,y,width,value,color)
    previous=bitmap.font.dup
    begin
      bitmap.font=Font.new('Noto Sans KR',SIZE)
      bitmap.font.bold=false;bitmap.font.italic=false;bitmap.font.shadow=false
      bitmap.font.outline=false if bitmap.font.respond_to?(:outline=)
      bitmap.font.color=color || Color.new(0,0,0,255)
      value=WebMessageLayout.text(value)
      width=[width,bitmap.width-x-2].min
      return if width<=0
      natural=bitmap.text_size(value).width
      if natural>width
        bitmap.font.size=[(SIZE*width.to_f/natural).floor,1].max
        bitmap.font.size-=1 while bitmap.font.size>1 && bitmap.text_size(value).width>width
      end
      bitmap.draw_text(x,[[y,0].max,bitmap.height-32].min,width,32,value)
    ensure
      bitmap.font=previous
    end
  end
  module Copy
    def change_tone(red,green,blue,simplify=1)
      @web_selection_color=Color.new(red,green,blue,255) if equal?($tec_mozi)
      super
    end
    def blt(x,y,source,rect,opacity=255)
      kind=@web_selection_kind
      value=source.instance_variable_get(:@web_message_text)
      # 카드 수량은 공백으로 열을 맞춘 별도 문자열이다. 기존 정렬을 보존한다.
      count=kind==:item && value && value.match?(/\A[ 　]/)
      if kind && value && !count && rect.x==0 && rect.y==0 && opacity==255
        # 게임의 가나/전각 문자 별칭도 문자표에서 해석한 한글로 조판한다.
        tiles=source.instance_variable_get(:@web_text_tiles)
        if tiles && !source.instance_variable_get(:@web_text_unmapped)
          value=tiles.sort_by { |tx,ty,label| [ty,tx] }.map { |tx,ty,label| label }.join
        end
        width=case kind
        when :skill then 198-x
        when :help then 296-x
        when :item then 142
        when :item_help then self.width-x-2
        else rect.width
        end
        y+=kind==:help ? 4 : kind==:item_help ? 0 : -4
        WebBattleSelectionLayout.draw(self,x,y,width,value,source.instance_variable_get(:@web_selection_color))
        return self
      end
      super
    end
  end
end
Bitmap.prepend(WebBattleSelectionLayout::Copy)
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  battle=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Battle <') }
  tactics=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Tactics_Menu <') }
  cards=$RGSS_SCRIPTS.find { |s| s[3].is_a?(String) && s[3].include?('class Scene_Db_Card <') }
  raise 'Battle selection scripts missing' unless battle && tactics && cards
  battle[3]+=<<'RUBY'

class Scene_Db_Battle
  alias_method :web_selection_create, :create_tec_window
  def create_tec_window
    web_selection_create
    @technique_window.contents.instance_variable_set(:@web_selection_kind,:skill)
    @tec_help_window.contents.instance_variable_set(:@web_selection_kind,:help)
  end
end
RUBY
  tactics[3]+=<<'RUBY'

class Scene_Db_Tactics_Menu
  alias_method :web_selection_status, :output_status
  def output_status
    @status_window.contents.instance_variable_set(:@web_selection_kind,:tactics)
    web_selection_status
  end
end
RUBY
  cards[3]+=<<'RUBY'

class Scene_Db_Card
  alias_method :web_selection_card_windows, :create_window
  def create_window
    web_selection_card_windows
    if @call_state==1
      @possession_card_window.contents.instance_variable_set(:@web_selection_kind,:item)
      @explanation_window.contents.instance_variable_set(:@web_selection_kind,:item_help)
    end
  end
end
RUBY
end
puts '[web-patch] Battle selection layout ready: size=32'
