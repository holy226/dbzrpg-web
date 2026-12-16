# encoding: UTF-8
# 상태의 괄호와 한자를 독립 배지 행으로 바꾼다. 다른 화면의 카드 경로는 유지한다.
module WebStatusBadge
  WIDTH=60
  HEIGHT=32
  SOURCE_WIDTH=128
  SOURCE_HEIGHT=68
  def self.slot(class_id)
    return nil unless class_id.is_a?(Integer) && class_id.between?(1,25) && class_id!=7
    class_id<=6 ? class_id-1 : class_id-2
  end
  def self.draw(target,class_id,x,y)
    index=slot(class_id)
    return false unless index
    image=WebCardArt.image
    target.stretch_blt(Rect.new(x+2,y,WIDTH,HEIGHT),image,
      Rect.new(index*SOURCE_WIDTH,image.height-SOURCE_HEIGHT,SOURCE_WIDTH,SOURCE_HEIGHT))
    true
  end
end
if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  status=$RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].include?('class Scene_Db_Status <') }
  raise 'Status badge script missing' unless status
  pattern=/    rect = set_card_frame 4[^\n]*\n    @status_window.contents.blt\(Status_lbx-16 ,Status_lby\+64,picture,rect\)\r?\n    rect = Rect.new\([^\n]+\n    @status_window.contents.blt\(Status_lbx,Status_lby\+64,picture,rect\)\r?\n/
  raise 'Status badge layout changed' unless status[3].scan(pattern).size==1
  status[3].sub!(pattern) do |original|
    "    unless WebStatusBadge.draw(@status_window.contents,$game_actors[$partyc[@@cursorstate]].class_id,Status_lbx-16,Status_lby+64)\n"+original+"    end\n"
  end
end
puts '[web-patch] Status school badges ready: 24 schools, 60x32'
