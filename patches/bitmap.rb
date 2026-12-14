# encoding: UTF-8
# DLL 없이 RGSS2 공개 API만 사용한다. 특수 합성과 반경은 근사 처리한다.
module Hn_Rg_Bitmap
  def self.blur(bitmap, radius = 1)
    [radius.to_i, 0].max.times { bitmap.blur }
    0
  end

  def self.change_tone(bitmap, red = 0, green = 0, blue = 0, simplify = 1)
    # 게임의 문자 스프라이트 재착색 용도. 알파를 보존하고 지정 RGB로 칠한다.
    bitmap.height.times do |y|
      bitmap.width.times do |x|
        color = bitmap.get_pixel(x, y)
        next if color.alpha == 0
        bitmap.set_pixel(x, y, Color.new(red, green, blue, color.alpha))
      end
    end
    0
  end

  def self.blend_blt(dest, x, y, src, rect, blend_type = 0, opacity = 255)
    puts "[web-patch] special blend approximated: #{blend_type}" if blend_type != 0
    dest.blt(x, y, src, rect, opacity)
    0
  end

  def self.get_pixel_data(bitmap)
    data = ""
    bitmap.height.times do |y|
      bitmap.width.times do |x|
        c = bitmap.get_pixel(x, y)
        data << [c.blue.to_i, c.green.to_i, c.red.to_i, c.alpha.to_i].pack("C4")
      end
    end
    data
  end

  def self.set_pixel_data(bitmap, data)
    raise ArgumentError, "Invalid pixel data" unless data.size == bitmap.width * bitmap.height * 4
    bitmap.height.times do |y|
      bitmap.width.times do |x|
        b, g, r, a = data[(y * bitmap.width + x) * 4, 4].unpack("C4")
        bitmap.set_pixel(x, y, Color.new(r, g, b, a))
      end
    end
    0
  end
end

class Bitmap
  def blur2(radius = 1)
    Hn_Rg_Bitmap.blur(self, radius)
  end
  def change_tone(red, green, blue, simplify = 1)
    Hn_Rg_Bitmap.change_tone(self, red, green, blue, simplify)
  end
  def blend_blt(x, y, src, rect, blend_type = 0, opacity = 255)
    Hn_Rg_Bitmap.blend_blt(self, x, y, src, rect, blend_type, opacity)
  end
  def _dump(limit)
    return "" if disposed?
    [width, height].pack("V2") + Zlib::Deflate.deflate(Hn_Rg_Bitmap.get_pixel_data(self))
  end
  def self._load(data)
    if data.empty?
      bitmap = new(1, 1)
      bitmap.dispose
      return bitmap
    end
    w, h = data.unpack("V2")
    bitmap = new(w, h)
    Hn_Rg_Bitmap.set_pixel_data(bitmap, Zlib::Inflate.inflate(data[8, data.size-8]))
    bitmap
  end
end
puts "[web-patch] Bitmap replacement loaded"
