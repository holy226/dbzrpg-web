# encoding: UTF-8
# 실제 mkxp-z Bitmap과 글꼴로 축소 조건·줄 간격·복사 범위를 검사한다.
module QA12SelfTest
  module Drawing
    def draw_text(*args)
      @qa12_draws << [font.size,args.dup,text_size(args[4]).width] if @qa12_draws
      super
    end
  end
  def self.check(name,ok,detail='')
    puts "[QA12_TEST] #{ok ? 'PASS' : 'FAIL'} #{name} #{detail}"
    raise "QA12 test failed: #{name}" unless ok
  end
  def self.bounds(bitmap)
    surface=bitmap.hires || bitmap
    xs=[];ys=[]
    surface.height.times do |y|
      surface.width.times do |x|
        next if surface.get_pixel(x,y).alpha==0
        xs<<x;ys<<y
      end
    end
    [xs.min,ys.min,xs.max,ys.max]
  end
  def self.run(scene)
    check('particles/space',WebMessageLayout.text('피콜로　읁늕　레벨　30　잋갗　되었다！')=='피콜로는 레벨 30이 되었다！')
    target=Bitmap.new(436,98)
    target.instance_variable_set(:@web_battle_message,true)
    draws=[];target.instance_variable_set(:@qa12_draws,draws)
    $qa12_enabled=true
    scene.send(:output_mozi,'펌프킨　읈릀　무찔렀다！')
    $qa12_enabled=false
    before=Bitmap.new(436,98)
    before.blt(2,-2,$tec_mozi,Rect.new(0,0,224,24))
    b=bounds(before)
    $qa12_enabled=true
    target.blt(2,-2,$tec_mozi,Rect.new(0,0,224,24))
    a=bounds(target)
    ratio=(a[3]-a[1]+1).to_f/(b[3]-b[1]+1)
    check('height-growth',ratio>=1.35 && ratio<=1.65,"ratio=#{ratio} before=#{b.inspect} after=#{a.inspect}")
    check('short-keeps-size',draws.last[0]==32,draws.last.inspect)
    check('font-restored',target.font.size==Font.new.size)
    target.clear;draws.clear
    WebMessageLayout.draw(target,2,0,'적을　무찌르고　S경험치　12345을　얻었다！')
    check('long-fits',draws.last[2]<=432 && draws.last[0]==32,draws.last.inspect)
    target.clear;draws.clear
    WebMessageLayout.draw(target,2,64,'피콜로는 레벨 30이 되었다！')
    ink=bounds(target)
    check('full-size-third-line',draws.last[0]==32 && ink[1]>=128 && ink[3]<194,ink.inspect)
    target.clear;draws.clear
    WebMessageLayout.draw(target,2,64,'아주　긴　설명을　여러　번　반복하는　초장문　스킬　습득　테스트　1234567890')
    ink=bounds(target)
    check('overflow-shrinks',draws.last[0]<32 && draws.last[2]<=432,draws.last.inspect)
    check('third-line-contained',ink[0]>0 && ink[2]<870 && ink[1]>=128 && ink[3]<194,ink.inspect)
    check('space-width',WebMessageLayout.text('스킬　습득')=='스킬 습득')
    before.dispose;target.dispose
    old_scene=$scene;old_switch=$game_switches[80]
    begin
      $scene=Scene_Story_So_Far.allocate;$game_switches[80]=true
      window=Window_Message.new
      window.instance_variable_set(:@text,"첫 줄\x00둘째 줄\x00셋째 줄\x00")
      2.times { window.update_message }
      check('short-story-two-rows',window.pause && window.instance_variable_get(:@line_count)==2 && window.instance_variable_get(:@text)=="셋째 줄\x00")
    ensure
      window.dispose if window
      $scene=old_scene;$game_switches[80]=old_switch
    end
  end
end
Bitmap.prepend(QA12SelfTest::Drawing)
