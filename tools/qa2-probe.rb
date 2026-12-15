# encoding: UTF-8
# 실제 게임 장면과 실제 WASM의 GC·dispose를 검사하는 로컬 전용 계측이다.
module QA2
  def self.capture(tag)
    Graphics.transition(0)
    3.times { Graphics.update; Input.update }
    puts "[SA_READY] #{tag}"
    # 하네스가 캡처를 마친 뒤 확인 키를 눌러 다음 화면으로 넘긴다.
    loop { Graphics.update; Input.update; break if Input.trigger?(Input::C) }
    8.times { Graphics.update; Input.update }
  end
  def self.cleanup(scene)
    scene.terminate
    [Window,Sprite,Viewport].each { |k| ObjectSpace.each_object(k) { |o| o.dispose unless o.disposed? } }
    Graphics.freeze
  end
  def self.ink(bitmap)
    (0...bitmap.height).inject(0) { |n,y| n + (0...bitmap.width).count { |x| bitmap.get_pixel(x,y).alpha > 0 } }
  end
  def self.checks
    raise 'Missing kanji patch' unless defined?(WebKanjiText)
    source = Cache.picture(WebKanjiText::SHEET)
    raise 'Missing source marker' unless WebKanjiText.label(source,Rect.new(64,64,32,32)) == '神'
    # 원본 픽셀은 수정하지 않으며, 주황 아이콘·ZⅡ·부분 영역은 원래 blt로 보낸다.
    [Rect.new(192,64,32,32),Rect.new(800,64,32,32),Rect.new(0,64,16,32),Rect.new(0,0,32,32)].each do |r|
      raise 'Unexpected mapped region' if WebKanjiText.label(source,r)
    end
    other = Bitmap.new(32,32)
    raise 'Unrelated bitmap mapped' if WebKanjiText.label(other,Rect.new(0,64,32,32))
    other.dispose
    records=[]
    24.times do |round|
      target=Bitmap.new(64,64)
      target.font=Font.new('Noto Sans KR',18)
      target.font.bold=true; target.font.italic=true; target.font.color=Color.new(12,34,56,78)
      before=[target.font.name,target.font.size,target.font.bold,target.font.italic,target.font.color.red,target.font.color.alpha]
      index=round < 6 ? round : round+1
      label=WebKanjiText::LABELS[index]
      target.blt(16,16,source,Rect.new(index*32,64,32,32))
      raise 'No glyph pixels' unless ink(target)>20
      outside=0
      64.times { |y| 64.times { |x| outside+=1 if target.get_pixel(x,y).alpha>0 && !(x>=16 && x<48 && y>=16 && y<48) } }
      raise "Glyph outside tile: #{label} #{outside}" unless outside==0
      after=[target.font.name,target.font.size,target.font.bold,target.font.italic,target.font.color.red,target.font.color.alpha]
      raise "Font state changed: #{before.inspect} => #{after.inspect}" unless before==after
      target.clear
      target.blt(16,16,source,Rect.new(index*32,64,32,32),0)
      raise 'Zero opacity drew pixels' unless ink(target)==0
      target.blt(16,16,source,Rect.new(index*32,64,32,32),96)
      max_alpha=0
      64.times { |y| 64.times { |x| max_alpha=[max_alpha,target.get_pixel(x,y).alpha].max } }
      raise "Opacity ignored: #{max_alpha}" unless max_alpha>0 && max_alpha<=96
      target.dispose
      Cache.clear
      source=nil; target=nil
      GC.start
      source=Cache.picture(WebKanjiText::SHEET)
      raise 'Cache reload failed' if source.disposed?
      # get_pixel의 코어 진단이 로그를 밀어내므로 검사 종료 후 한꺼번에 출력한다.
      records << "[QA2_GC] round=#{round+1} glyph=#{label} opacity=#{max_alpha}"
      Graphics.update
    end
    source.dispose
    raise 'Disposed source mapped' if WebKanjiText.label(source,Rect.new(0,64,32,32))
    Cache.clear; GC.start
    records.each { |record| puts record }
    puts '[QA2_CHECKS] passed=24 font-restored=true opacity=true unmapped=true disposed=true'
  end
end
class Scene_Title
  def qa2_load
    create_game_objects
    loader=Scene_File.new(false,true,false)
    File.open('Save1.rvdata','rb') { |f| loader.read_save_data(f) }
    $cardi=[0,1,2,3,4,5]
    $game_temp.background_bitmap=Bitmap.new(640,480)
  end
  def main
    load_database
    Graphics.update
    # 메모리에만 카드 종류를 고정하여 전후 비교의 내용이 같게 한다.
    [false,true].each do |enabled|
      # 종료한 지도 인터프리터가 해제된 Field_Main 창을 재사용하지 않게 세이브를 다시 읽는다.
      qa2_load
      # 같은 실행·같은 데이터에서 패치 전후를 비교한다. 제품에는 이 우회가 없다.
      $qa2_enabled=enabled
      tag=enabled ? 'after' : 'before'
      scene=Scene_Map.new; $scene=scene; scene.start
      2.times { Input.update; scene.update; Graphics.update }
      QA2.capture(tag+'-field'); QA2.cleanup(scene)
      scene=Scene_Db_Status.new; $scene=scene; scene.start
      2.times { Input.update; scene.update; Graphics.update }
      QA2.capture(tag+'-status'); QA2.cleanup(scene)
    end
    QA2.checks
    # GC 뒤 같은 장면을 다시 생성한다.
    qa2_load
    scene=Scene_Map.new; $scene=scene; scene.start
    30.times { Input.update; scene.update; Graphics.update }
    QA2.capture('after-gc-field'); QA2.cleanup(scene)
    puts '[SA_DONE]'
    loop { Graphics.update; Input.update }
  end
end
# 제품의 선택 조건만 시험 중 우회한다. 실제 렌더링은 제품 blt 구현을 사용한다.
module WebKanjiText
  class << self
    alias_method :qa2_label, :label
    def label(source,rect)
      return nil if $qa2_enabled==false
      qa2_label(source,rect)
    end
  end
end
