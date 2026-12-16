# encoding: UTF-8
# 실제 창의 문자열·글꼴·좌표·contents 경계를 보존한 추가 계측이다.
module QA8Live
  @rows = []
  @seen = {}
  def self.stage=(value)
    @stage = value
  end
  def self.active?
    @stage && !@sampling
  end
  def self.count(bitmap, left, top, right, bottom, width, height)
    lost=[0,0,0,0]
    height.times do |y|
      width.times do |x|
        next if x>=left && x<right && y>=top && y<bottom
        next unless bitmap.get_pixel(x,y).alpha>0
        lost[0]+=1 if y<top
        lost[1]+=1 if y>=bottom
        lost[2]+=1 if x<left
        lost[3]+=1 if x>=right
      end
    end
    lost
  end
  def self.draw(target,args)
    return unless active?
    if args[0].is_a?(Rect)
      rect=args[0];x,y,w,h=rect.x,rect.y,rect.width,rect.height;text=args[1];align=args[2] || 0
    else
      x,y,w,h,text,align=*args;align ||= 0
    end
    return if text.to_s.empty? || w<=0 || h<=0
    # 문자표 자체의 천여 번 호출은 별도 전수 래스터 검사가 담당한다.
    return if WebTextBounds.scope
    key=[@stage,:draw,x,y,w,h,text.to_s,target.width,target.height,target.font.size,target.font.bold]
    return if @seen[key]
    @seen[key]=true
    @sampling=true
    ref=Bitmap.new(w+16,h+16);ref.font=target.font.dup
    ref.draw_text(8,8,w,h,text,align)
    lost=count(ref,8+[0,-x].max,8+[0,-y].max,8+[w,target.width-x].min,8+[h,target.height-y].min,w+16,h+16)
    @rows << [@stage,'draw',text.to_s,[x,y,w,h],[target.width,target.height],target.font.size,lost]
  ensure
    ref.dispose if ref && !ref.disposed?
    @sampling=false if ref
  end
  def self.blit(target,x,y,source,rect,opacity)
    return unless active? && opacity>0 && !source.disposed?
    return if target.instance_variable_get(:@web_text_expanded)
    return unless source.equal?($tec_mozi) || source.instance_variable_get(:@web_image_text_ready) || source.instance_variable_get(:@web_text_surface)
    return if x>=0 && y>=0 && x+rect.width<=target.width && y+rect.height<=target.height
    key=[@stage,:blt,x,y,rect.x,rect.y,rect.width,rect.height,source.object_id,target.width,target.height]
    return if @seen[key]
    @seen[key]=true
    @sampling=true
    ref=Bitmap.new(rect.width,rect.height)
    ref.blt(0,0,source,rect,opacity)
    lost=count(ref,[0,-x].max,[0,-y].max,[rect.width,target.width-x].min,[rect.height,target.height-y].min,rect.width,rect.height)
    labels=source.instance_variable_get(:@web_text_tiles)
    label=labels ? labels.map { |tile| tile[2] }.join : 'メニュー文字関係'
    @rows << [@stage,'blt',label,[x,y,rect.width,rect.height],[target.width,target.height],0,lost]
  ensure
    ref.dispose if ref && !ref.disposed?
    @sampling=false if ref
  end
  def self.finish
    @stage=nil
    @rows.each do |stage,kind,text,rect,size,font,lost|
      puts "[QA8_LIVE] #{stage}|#{kind}|#{text.dump}|#{rect.join(',')}|#{size.join(',')}|#{font}|#{lost.join(',')}"
    end
    raise 'Live window clipping detected' if @rows.any? { |r| r[-1].any? { |n| n>0 } }
    puts "[QA8_LIVE_DONE] rows=#{@rows.size} clipped=0"
  end
  module Draw
    def draw_text(*args)
      result=super
      QA8Live.draw(self,args)
      result
    end
    def blt(x,y,source,rect,opacity=255)
      result=super
      QA8Live.blit(self,x,y,source,rect,opacity)
      result
    end
  end
end
# 경계 패치 뒤에서 좌표를 관측하여 실제로 보정된 호출을 검사한다.
WebKanjiText::Blit.include(QA8Live::Draw)

# 실제 Cache와 재착색이 22px 잉크를 투명 여백까지 보존하는지 검사한다.
module QA8Actual
  extend Share
  def self.bounds(bitmap,x,y,w,h)
    points=[]
    h.times { |dy| w.times { |dx| points << [dx,dy] if bitmap.get_pixel(x+dx,y+dy).alpha>0 } }
    return nil if points.empty?
    [points.map(&:first).min,points.map(&:last).min,points.map(&:first).max,points.map(&:last).max]
  end
  def self.run
    Cache.clear
    sheet=Cache.picture('文字_Z3')
    # 괄호는 실제 복사를 통해 셀 아래로 잉크가 이어져야 한다.
    [7,8].each do |column|
      sample=Bitmap.new(32,32)
      sample.blt(8,8,sheet,Rect.new(column*16,32,16,16))
      actual=bounds(sample,0,0,32,32)
      raise 'Actual cache glyph missing' unless actual
      raise "Actual cache overflow missing: #{actual.inspect}" unless actual[3]>=24
      sample.dispose
      puts "[QA8_ACTUAL_CACHE] column=#{column} bounds=#{actual.join(',')}"
    end
    target=Bitmap.new(160,24)
    $tec_mozi=target
    ['망','명','방','령','(',')','「','」'].each_with_index do |label,i|
      found=nil
      WebImageText::MAPS.each do |name,cells|
        position=cells.find { |position,value| value==label }
        found=[name,position[0]] if position && !found
      end
      raise "Actual recolor label missing: #{label}" unless found
      name,position=*found
      target.blt(i*16,8,Cache.picture(name),Rect.new(position[0]*16,position[1]*16,16,16))
    end
    target.change_tone(0,0,0)
    # 실제 확장 표면과 독립적인 22px 직접 렌더를 원래 좌표+4에서 대조한다.
    padded=target.instance_variable_get(:@web_text_expanded)
    raise 'Actual recolor padding missing' unless padded
    ref=Bitmap.new(padded.width,padded.height)
    ref.font=Font.new('Noto Sans KR',22)
    ref.font.bold=false;ref.font.italic=false;ref.font.shadow=false
    ref.font.outline=false if ref.font.respond_to?(:outline=)
    ref.font.color=Color.new(0,0,0)
    tiles=target.instance_variable_get(:@web_text_tiles)
    raise 'Actual recolor tiles missing' unless tiles && !tiles.empty?
    tiles.each { |x,y,label| ref.draw_text(x+4,y,16,24,label,1) }
    mismatch=0
    padded.height.times { |y| padded.width.times { |x| mismatch+=1 if padded.get_pixel(x,y).alpha!=ref.get_pixel(x,y).alpha } }
    ref.dispose
    raise "Actual recolor mismatch: #{mismatch}" unless mismatch==0
    puts "[QA8_ACTUAL_TONE] tiles=#{tiles.size} mismatch=#{mismatch}"
  end
end
