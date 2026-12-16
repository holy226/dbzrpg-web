# encoding: UTF-8
# 실제 native 복사 직전에 문자열 잉크의 계보를 추적하는 로컬 전용 계측이다.
module QA9Copy
  @seen={}; @raster={}; @count=0; @lost=0; @actual_lost=0; @rows=[]
  class << self; attr_accessor :stage,:atlas,:cache_build; end
  NATIVE={}
  [:draw_text,:blt,:stretch_blt,:clear,:clear_rect,:fill_rect].each do |name|
    method=Bitmap.instance_method(name)
    method=method.super_method while method.owner!=Bitmap
    NATIVE[name]=method
  end
  def self.tokens(bitmap)
    bitmap.instance_variable_get(:@qa9_tokens) || []
  end
  def self.set(bitmap,values)
    bitmap.instance_variable_set(:@qa9_tokens,values)
    bitmap.instance_variable_set(:@qa9_version,(bitmap.instance_variable_get(:@qa9_version) || 0)+1)
  end
  def self.inside?(point,rect)
    x,y=point; x>=rect.x && y>=rect.y && x<rect.x+rect.width && y<rect.y+rect.height
  end
  def self.intersects?(cell,rect)
    x,y,w,h=*cell
    x<rect.x+rect.width && x+w>rect.x && y<rect.y+rect.height && y+h>rect.y
  end
  def self.viewport_key(viewport)
    return nil unless viewport
    r=viewport.rect
    [viewport.object_id,r.x,r.y,r.width,r.height,viewport.ox,viewport.oy,viewport.visible]
  end
  def self.display_bound(viewport)
    return Rect.new(0,0,640,480) unless viewport
    r=viewport.rect
    left=viewport.ox+[0,-r.x].max;top=viewport.oy+[0,-r.y].max
    right=viewport.ox+[r.width,640-r.x].min;bottom=viewport.oy+[r.height,480-r.y].min
    Rect.new(left,top,[0,right-left].max,[0,bottom-top].max)
  end
  def self.loss(points,rect)
    counts=[0,0,0,0]
    points.each do |x,y|
      counts[0]+=1 if y<rect.y;counts[1]+=1 if y>=rect.y+rect.height
      counts[2]+=1 if x<rect.x;counts[3]+=1 if x>=rect.x+rect.width
    end
    counts
  end
  def self.record(kind,label,rect,source_loss,dest_loss,path)
    return unless @stage
    key=[@stage,kind,label,rect,source_loss,dest_loss,path]
    return if @seen[key]; @seen[key]=true
    @count+=1
    if (source_loss+dest_loss).any? { |v| v>0 }
      @lost+=1
      unless @stage=='negative-control' || @stage.start_with?('proof-') || kind.start_with?('legacy:')
        @actual_lost+=1
        puts "[QA9_LOSS] #{@stage}|#{kind}|#{label.dump}|#{source_loss.join(',')}|#{dest_loss.join(',')}|#{path}"
      end
    end
    @rows << "[QA9_COPY] #{@stage}|#{kind}|#{label.dump}|#{rect.join(',')}|#{source_loss.join(',')}|#{dest_loss.join(',')}|#{path}"
  end
  def self.path
    caller.find { |line| line.include?('Scene_') || line.include?('Field_') || line.include?('Window_') || line.include?('Share') } || caller[2]
  end
  def self.draw(bitmap,args)
    if args[0].is_a?(Rect)
      r=args[0];x,y,w,h=r.x,r.y,r.width,r.height;label=args[1].to_s;align=args[2] || 0
    else
      x,y,w,h,label,align=*args;label=label.to_s;align||=0
    end
    return if label.empty? || w<=0 || h<=0
    font=bitmap.font
    key=[label,w,h,align,font.name,font.size,font.bold,font.italic,(font.respond_to?(:outline) ? font.outline : false),font.shadow,font.color.alpha]
    points=@raster[key]
    unless points
      ref=Bitmap.new(w+32,h+32);ref.font=font.dup
      NATIVE[:draw_text].bind(ref).call(16,16,w,h,label,align)
      points=[]
      surface=ref.respond_to?(:hires) && ref.hires ? ref.hires : ref
      scale=surface.width.to_f/ref.width
      surface.height.times { |py| surface.width.times { |px| points << [px/scale-16,py/scale-16] if surface.get_pixel(px,py).alpha>0 } }
      ref.dispose;@raster[key]=points
    end
    points=points.map { |px,py| [px+x,py+y] }
    legacy=(WebTextBounds.scope==:glyph && !@atlas && @cache_build) || bitmap.instance_variable_get(:@web_text_expanded)
    record(legacy ? 'legacy:draw_text' : 'draw_text',label,[x,y,w,h],[0,0,0,0],loss(points,bitmap.rect),path)
    # 같은 자리에 다시 그린 글자는 최신 계보로 교체한다.
    cell=[x,y,w,h]
    if WebTextBounds.scope==:glyph && w==16 && h==24
      # 22px 글꼴의 draw_text 사각형은 원본 16px 셀보다 위아래로 크다.
      # 셀 선택에는 원본 셀을, 손실 판정에는 그 밖으로 나온 잉크까지 쓴다.
      cell=@atlas ? [(x/24).floor*24,((y+1)/24).floor*24,24,24] : [((x+1)/16).floor*16,((y+5)/16).floor*16,16,16]
    end
    old=tokens(bitmap).reject { |t| t[0]==label && t[1]==cell }
    set(bitmap,old+[[label,cell,points.select { |p| inside?(p,bitmap.rect) }]])
  end
  def self.copy(target,dest,source,rect,kind)
    return if source.disposed? || rect.width<=0 || rect.height<=0
    sx=dest.width.to_f/rect.width;sy=dest.height.to_f/rect.height
    appended=[]
    sheet=source.instance_variable_get(:@qa9_sheet)
    if @stage && tokens(source).empty? && sheet && (WebImageText::MAPS.key?(sheet) || sheet=='メニュー文字関係')
      record('UNTRACKED:'+kind,sheet,[rect.x,rect.y,rect.width,rect.height],[0,0,0,0],[0,0,0,0],path)
    end
    tokens(source).each do |label,cell,points|
      cx,cy,cw,ch=*cell
      # 셀 가장자리만 선택한 복사도 빠뜨리지 않는다.
      next unless intersects?(cell,rect)
      source_loss=loss(points,rect)
      copied=points.select { |p| inside?(p,rect) }.map { |px,py| [dest.x+(px-rect.x)*sx,dest.y+(py-rect.y)*sy] }
      dest_loss=loss(copied,target.rect)
      if @stage && dest_loss.any? { |n| n>0 }
        surface=source.respond_to?(:hires) && source.hires ? source.hires : source
        scale=surface.width.to_f/source.width
        raw_lost=0
        points.each do |px,py|
          next unless inside?([px,py],rect)
          mapped=[dest.x+(px-rect.x)*sx,dest.y+(py-rect.y)*sy]
          next if inside?(mapped,target.rect)
          raw_lost+=1 if surface.get_pixel((px*scale).round,(py*scale).round).alpha>0
        end
        @rows << "[QA9_SOURCE_PROOF] #{@stage}|#{label.dump}|expected=#{dest_loss.join(',')}|actual_source_ink=#{raw_lost}|regions=#{source.instance_variable_get(:@web_menu_regions).inspect}"
      end
      record(target.instance_variable_get(:@web_text_expanded) ? 'legacy:'+kind : kind,label,[rect.x,rect.y,rect.width,rect.height,dest.x,dest.y,dest.width,dest.height],source_loss,dest_loss,path+' target='+target.width.to_s+','+target.height.to_s)
      transformed=[dest.x+(cx-rect.x)*sx,dest.y+(cy-rect.y)*sy,cw*sx,ch*sy]
      appended << [label,transformed,copied.select { |p| inside?(p,target.rect) }]
    end
    unless appended.empty?
      cells=appended.map { |token| token[1] }
      previous=tokens(target).reject { |token| cells.include?(token[1]) }
      set(target,previous+appended.uniq)
    end
  end
  def self.erase(bitmap,rect=nil)
    return set(bitmap,[]) unless rect
    set(bitmap,tokens(bitmap).map { |label,cell,points| [label,cell,points.reject { |p| inside?(p,rect) }] }.reject { |t| t[2].empty? })
  end
  def self.presentation
    ObjectSpace.each_object(Sprite) do |sprite|
      next if sprite.disposed? || !sprite.visible || !sprite.bitmap || sprite.opacity==0
      rect=sprite.src_rect
      key=[@stage,sprite.bitmap.object_id,sprite.bitmap.instance_variable_get(:@qa9_version),rect.x,rect.y,rect.width,rect.height,sprite.x,sprite.y,sprite.ox,sprite.oy,sprite.zoom_x,sprite.zoom_y,sprite.angle,sprite.mirror,viewport_key(sprite.viewport)]
      next if sprite.instance_variable_get(:@qa9_present)==key
      sprite.instance_variable_set(:@qa9_present,key)
      tokens(sprite.bitmap).each do |label,cell,points|
        next unless intersects?(cell,rect)
        copied=points.select { |p| inside?(p,rect) }
        copied=copied.map do |x,y|
          dx=x-rect.x
          dx=rect.width-dx-0.5 if sprite.mirror
          [sprite.x+(dx-sprite.ox)*sprite.zoom_x,sprite.y+(y-rect.y-sprite.oy)*sprite.zoom_y]
        end
        viewport=sprite.viewport
        next if viewport && !viewport.visible
        bound=display_bound(viewport)
        # 회전 Sprite는 별도 미검사 범위로 보고한다.
        if sprite.angle!=0
          puts "[QA9_UNCOVERED] #{@stage}|rotated-sprite|#{label.dump}";next
        end
        record('Sprite.src_rect',label,[rect.x,rect.y,rect.width,rect.height],loss(points,rect),loss(copied,bound),'capture:Sprite')
      end
    end
    ObjectSpace.each_object(Window) do |window|
      next if window.disposed? || !window.visible || !window.contents || window.openness<255
      bitmap=window.contents
      key=[@stage,bitmap.object_id,bitmap.instance_variable_get(:@qa9_version),window.x,window.y,window.width,window.height,window.ox,window.oy,viewport_key(window.viewport)]
      next if window.instance_variable_get(:@qa9_present)==key
      window.instance_variable_set(:@qa9_present,key)
      tokens(bitmap).each do |label,cell,points|
        bound=Rect.new(window.ox,window.oy,window.width-32,window.height-32)
        next unless intersects?(cell,bound)
        next if window.viewport && !window.viewport.visible
        screen=points.select { |p| inside?(p,bound) }.map { |x,y| [window.x+16+x-window.ox,window.y+16+y-window.oy] }
        record('Window.contents',label,[bound.x,bound.y,bound.width,bound.height],loss(points,bound),loss(screen,display_bound(window.viewport)),'capture:Window')
      end
    end
  end
  def self.proof
    sheet=Cache.picture('メニュー文字関係');target=Bitmap.new(112,40)
    self.stage='negative-control'
    copy(target,Rect.new(0,0,112,20),sheet,Rect.new(0,312,112,20),'uncorrected-blt')
    raise '축소 복사 음성 대조군 미검출' unless @lost>0
    puts '[QA9_PROOF] truncated-source-detected'
    self.stage=nil;target.dispose
  end
  def self.finish
    @rows.each_slice(20) { |group| group.each { |row| puts row };Graphics.update }
    puts "[QA9_COPY_DONE] rows=#{@count} clipped_including_negative_control=#{@lost} actual_clipped=#{@actual_lost}"
  end
end
class Bitmap
  define_method(:draw_text) do |*args|
    result=QA9Copy::NATIVE[:draw_text].bind(self).call(*args);QA9Copy.draw(self,args);result
  end
  define_method(:blt) do |x,y,source,rect,opacity=255|
    QA9Copy.copy(self,Rect.new(x,y,rect.width,rect.height),source,rect,'blt') if opacity>0
    QA9Copy::NATIVE[:blt].bind(self).call(x,y,source,rect,opacity)
  end
  define_method(:stretch_blt) do |dest,source,rect,opacity=255|
    QA9Copy.copy(self,dest,source,rect,'stretch_blt') if opacity>0
    QA9Copy::NATIVE[:stretch_blt].bind(self).call(dest,source,rect,opacity)
  end
  define_method(:clear) do
    QA9Copy.erase(self);QA9Copy::NATIVE[:clear].bind(self).call
  end
  [:clear_rect,:fill_rect].each do |name|
    define_method(name) do |*args|
      rect=args[0].is_a?(Rect) ? args[0] : Rect.new(*args[0,4])
      QA9Copy.erase(self,rect);QA9Copy::NATIVE[name].bind(self).call(*args)
    end
  end
end


class << Graphics
  alias_method :qa9_original_update,:update
  def update
    QA9Copy.presentation if QA9Copy.stage
    qa9_original_update
  end
end

module QA9Cache
  def picture(name)
    image=super
    image.instance_variable_set(:@qa9_sheet,name)
    image
  end
end
class << Cache
  prepend QA9Cache
end



module QA9AtlasScope
  def make_atlas(*args)
    previous=QA9Copy.atlas;QA9Copy.atlas=true
    super
  ensure
    QA9Copy.atlas=previous
  end
end
class << WebTextBounds
  prepend QA9AtlasScope
end

module QA9CacheScope
  def redraw(*args)
    previous=QA9Copy.cache_build;QA9Copy.cache_build=true
    super
  ensure
    QA9Copy.cache_build=previous
  end
end
class << WebImageText
  prepend QA9CacheScope
end
