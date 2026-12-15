# encoding: UTF-8
# libretro는 Hires 자동 탐색이 제외되어 있어 명시적으로 연결한다.
# 기본 모드에서는 생성 시 넣은 ENABLED=false 정책으로 원본만 사용한다.
module WebHiresImages
  ENABLED = true
  PATHS = ['Graphics/Pictures/カード関係', 'Graphics/Pictures/顔カード',
           'Graphics/Pictures/ZD_顔カード', 'Graphics/Pictures/カードミニゲーム素材1']
  # 거대 시트도 Ruby가 소유한 독립 Bitmap으로 보관한다. 최대 네 장뿐이다.
  @images = {}
  def self.image(path)
    image = @images[path]
    @images[path] = Bitmap.new('Hires/' + path) if image.nil? || image.disposed?
    @images[path]
  end
end
class Bitmap
  alias_method :web_images_initialize, :initialize
  alias_method :web_images_blt, :blt
  alias_method :web_images_stretch_blt, :stretch_blt
  attr_reader :web_images_path
  def initialize(*args)
    web_images_initialize(*args)
    path = args[0].kind_of?(String) ? args[0].sub(/\.png$/i, '').tr('\\', '/') : nil
    return unless WebHiresImages::ENABLED && WebHiresImages::PATHS.include?(path)
    high = WebHiresImages.image(path)
    unless high.width == width * 2 && high.height == height * 2
      raise '카드 고해상도 크기 오류: ' + path
    end
    # native hires 포인터를 바꾸지 않고 blt의 source와 영역만 치환한다.
    @web_images_path = path
    puts "[web-hires] #{path} #{width}x#{height} -> #{high.width}x#{high.height} source-blit"
  end

  def blt(x, y, source, rect, opacity = 255)
    path = source.web_images_path
    return web_images_blt(x, y, source, rect, opacity) unless path && !source.disposed?
    high = WebHiresImages.image(path)
    web_images_stretch_blt(Rect.new(x, y, rect.width, rect.height), high,
      Rect.new(rect.x * 2, rect.y * 2, rect.width * 2, rect.height * 2), opacity)
  end

  def stretch_blt(dest, source, rect, opacity = 255)
    path = source.web_images_path
    return web_images_stretch_blt(dest, source, rect, opacity) unless path && !source.disposed?
    web_images_stretch_blt(dest, WebHiresImages.image(path),
      Rect.new(rect.x * 2, rect.y * 2, rect.width * 2, rect.height * 2), opacity)
  end
end
