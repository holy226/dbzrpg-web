# encoding: UTF-8
# 실제 Bitmap의 호출과 잉크 경계를 검사한다. 계측은 로컬 번들에만 넣는다.
module QA13Copy
  def qa13_region
    surface=hires || self;scale=surface.width/width
    points=[]
    (104*scale...128*scale).each do |py|
      (18*scale...198*scale).each do |px|
        c=surface.get_pixel(px,py)
        points << py if c.alpha>0 && c.red<60 && c.green<60 && c.blue<60
      end
    end
    [points.min,points.max]
  end
  def qa13_observe(kind,x,y,source)
    return unless kind==:skill && x==18 && [104,128].include?(y)
    ink=qa13_region
    if y==104
      @qa13_previous_bottom=ink[1]
    else
      @qa13_neighbor_preserved=(@qa13_previous_bottom==ink[1])
    end
  end
  def blt(x,y,source,rect,opacity=255)
    kind=@web_selection_kind
    if kind && source.instance_variable_get(:@web_message_text) && rect.y==0
      puts "[QA13_SOURCE] kind=#{kind} text=#{source.instance_variable_get(:@web_message_text).inspect} rect=#{[rect.x,rect.y,rect.width,rect.height].inspect} tiles=#{source.instance_variable_get(:@web_text_tiles).inspect}"
    end
    if kind && !$qa13_enabled
      @web_selection_kind=nil
      begin
        result=super
        if kind==:skill && y>=104 && y<=136
          puts "[QA13_STAGE] x=#{x} y=#{y} rect=#{[rect.x,rect.y,rect.width,rect.height].inspect} text=#{source.instance_variable_get(:@web_message_text).inspect} ink=#{qa13_region.inspect}"
        end
        qa13_observe(kind,x,y,source)
        return result
      ensure;@web_selection_kind=kind;end
    end
    result=super
    qa13_observe(kind,x,y,source)
    result
  end
end
Bitmap.prepend(QA13Copy)
module QA13SelfTest
  def self.check(name,ok,detail='')
    puts "[QA13_TEST] #{ok ? 'PASS' : 'FAIL'} #{name} #{detail}"
    raise "QA13 failed: #{name}" unless ok
  end
  def self.run(scene)
    enabled=$qa13_enabled
    begin
      $qa13_enabled=false
      scene.output_technique
      w=scene.instance_variable_get(:@technique_window).contents
      puts "[QA13_FINAL_INK] #{w.qa13_region.inspect}"
      check('baseline-neighbor-ink-erased',w.instance_variable_get(:@qa13_neighbor_preserved)==false)
      scene.output_cursor
      puts "[QA13_CURSOR_INK] #{w.qa13_region.inspect}"
    ensure
      $qa13_enabled=enabled
      scene.output_technique;scene.output_cursor
    end
    check('neighbor-ink-preserved',w.instance_variable_get(:@qa13_neighbor_preserved)==true) if enabled
    # 같은 문자열의 복사 폭만 바꿔 문자표 손실과 출력 경계 손실을 구분한다.
    scene.send(:output_mozi,'폭렬마광포')
    raw=Bitmap.new(316,64);tight=Bitmap.new(316,64)
    raw.blt(18,0,$tec_mozi,Rect.new(0,0,248,24))
    tight.blt(18,0,$tec_mozi,Rect.new(0,0,$tec_mozi.width,24))
    puts "[QA13_BOUNDS] source=#{QA12SelfTest.bounds($tec_mozi).inspect} expanded=#{QA12SelfTest.bounds($tec_mozi.instance_variable_get(:@web_text_expanded)).inspect} wide=#{QA12SelfTest.bounds(raw).inspect} tight=#{QA12SelfTest.bounds(tight).inspect}"
    raw.dispose;tight.dispose
    return unless $qa13_enabled
    b=Bitmap.new(300,96);draws=[];b.instance_variable_set(:@qa12_draws,draws)
    original=b.font.size
    WebBattleSelectionLayout.draw(b,18,28,180,'폭렬마광포',nil)
    check('short-size-32',draws.last[0]==32,draws.last.inspect)
    check('font-restored',b.font.size==original)
    ink=QA12SelfTest.bounds(b)
    check('row-ink-contained',ink[1]>=64 && ink[3]<112,ink.inspect)
    b.clear;draws.clear
    WebBattleSelectionLayout.draw(b,18,28,180,'폭렬마광포 폭렬마광포 폭렬마광포 폭렬마광포',nil)
    check('overflow-proportional',draws.last[0]<32 && draws.last[2]<=180,draws.last.inspect)
    b.clear;draws.clear;b.instance_variable_set(:@web_selection_kind,:help)
    scene.send(:output_mozi,'없음');$tec_mozi.change_tone(128,128,128)
    b.blt(0,-4,$tec_mozi,Rect.new(0,0,32,24))
    check('help-full-string',draws.last[0]==32 && draws.last[1][4]=='없음',draws.last.inspect)
    check('help-top-safe',draws.last[1][1]==0)
    ink=QA12SelfTest.bounds(b);surface=b.hires || b
    colors=[]
    surface.height.times do |py|
      surface.width.times do |px|
        c=surface.get_pixel(px,py)
        colors << [c.red.to_i,c.green.to_i,c.blue.to_i] if c.alpha>0
      end
    end
    check('tone-preserved',!colors.empty? && colors.all? { |rgb| rgb==[128,128,128] })
    b.clear;draws.clear
    scene.send(:output_mozi,'Ｈ')
    b.blt(0,-4,$tec_mozi,Rect.new(0,0,16,24))
    check('legacy-korean-alias',draws.last[1][4]=='폭',draws.last.inspect)
    b.clear;draws.clear;b.instance_variable_set(:@web_selection_kind,nil)
    b.blt(0,0,$tec_mozi,Rect.new(0,0,32,24))
    check('unmarked-copy-preserved',draws.empty?)
    b.dispose
  end
end
