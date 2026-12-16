# encoding: UTF-8
# Hires 글자의 마지막 반 픽셀도 메뉴 복사 경계에 포함한다.
# 저해상도 get_pixel로 경계를 읽으면 축소 과정에서 옅은 가장자리가 사라진다.
module WebTextBounds
  def self.menu_regions(bitmap)
    surface=bitmap.respond_to?(:hires) && bitmap.hires ? bitmap.hires : bitmap
    scale=surface.width.to_f/bitmap.width
    WebImageText::MENU_REGIONS.map do |x,y,w,h,label|
      top=h;bottom=-1
      (h*scale).to_i.times do |dy|
        (w*scale).to_i.times do |dx|
          next unless surface.get_pixel((x*scale).to_i+dx,(y*scale).to_i+dy).alpha>0
          logical=(dy/scale).floor
          top=[top,logical].min;bottom=[bottom,logical].max
        end
      end
      [x,y,w,h,top,bottom]
    end
  end
end
puts '[web-patch] Hires menu copy bounds ready'

if defined?($RGSS_SCRIPTS) && $RGSS_SCRIPTS
  # 세 행의 잉크 높이는 87px인데 기존 창 contents는 86px였다.
  # 글자 크기와 줄 간격을 보존하고 창 아래 여유 안에서 1px 늘린다.
  [['class Field_Main <',['Mainyend','Msgyend']],
   ['class Scene_Db_Battle <',['Mainyend']]].each do |signature,names|
    script=$RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].include?(signature) }
    raise 'Menu copy window script missing' unless script
    names.each do |name|
      pattern=Regexp.new('^(\\s*'+name+' = )118(?=\\D|$)')
      raise 'Menu copy window layout changed' unless script[3].scan(pattern).size==1
      script[3].sub!(pattern) { $1+'119' }
    end
  end
end
