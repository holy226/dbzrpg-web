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
  # 앱용 합본은 배지만 따로 둔 그림을, 웹판은 카드 시트 맨 아래 줄을 쓴다.
  # 앱 엔진은 Hires 카드 시트를 직접 겹치므로 그 시트는 원본의 정확히 두 배여야 한다.
  def self.image
    return WebCardArt.image unless $web_boot_count
    @image = Bitmap.new('Hires/Graphics/Pictures/web_status_badge') if !@image || @image.disposed?
    @image
  end
  def self.draw(target,class_id,x,y,width=WIDTH,height=HEIGHT)
    index=slot(class_id)
    return false unless index
    image=self.image
    target.stretch_blt(Rect.new(x+2,y,width,height),image,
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
  # 기술 연출 화면: 아군·적 얼굴 아래 괄호+한자(set_card_frame 4)를 같은 배지로 바꾼다.
  anime=$RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].include?('class Scene_Db_Battle_Anime <') }
  raise 'Battle anime badge script missing' unless anime
  ally=/      rect = set_card_frame 4[^\n]*\n      @status_window.contents.blt\(@@chastex\+tyousei_x ,64\+tyousei_y,picture,rect\)\r?\n      rect = Rect.new\(32\*\(\$game_actors\[\$partyc\[putchano\]\].class_id-1\)[^\n]*\n      @status_window.contents.blt\(@@chastex\+16\+tyousei_x ,64\+tyousei_y,picture,rect\)\r?\n/
  enemy=/      rect = set_card_frame 4[^\n]*\n      @status_window.contents.blt\(@@enestex\+184\+tyousei_x ,64\+tyousei_y,picture,rect\)\r?\n      rect = Rect.new\(32\*\(\$data_enemies\[@enedatenum\].hit-1\)[^\n]*\n      @status_window.contents.blt\(@@enestex\+200\+tyousei_x ,64\+tyousei_y,picture,rect\)\r?\n/
  raise 'Battle anime badge layout changed' unless anime[3].scan(ally).size==1 && anime[3].scan(enemy).size==1
  anime[3].sub!(ally) { |original| "      unless WebStatusBadge.draw(@status_window.contents,$game_actors[$partyc[putchano]].class_id,@@chastex+tyousei_x,64+tyousei_y)\n"+original+"      end\n" }
  anime[3].sub!(enemy) { |original| "      unless WebStatusBadge.draw(@status_window.contents,$data_enemies[@enedatenum].hit,@@enestex+184+tyousei_x,64+tyousei_y)\n"+original+"      end\n" }
end
puts '[web-patch] Status school badges ready: 24 schools, 60x32'
