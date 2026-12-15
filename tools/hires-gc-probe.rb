# 실제 WASM 코어의 복사·거대 시트 blt·해제·GC를 시험하는 로컬 전용 계측이다.
2.times do |cycle|
  WebHiresImages::PATHS.each do |path|
    source = Bitmap.new(path)
    high = WebHiresImages.image(path)
    sy = path.include?('顔カード') && !path.include?('ZD_') ? 512 : 0
    target = Bitmap.new(64, 64)
    target.blt(0, 0, source, Rect.new(0, sy, 64, 64))
    [[13, 17], [25, 29], [42, 47], [63, 63]].each do |xy|
      actual = target.hires.get_pixel(xy[0], xy[1])
      expected = high.get_pixel(xy[0], sy * 2 + xy[1])
      raise '고해상도 blt 픽셀 불일치: ' + path unless actual == expected
    end
    target.clear
    target.stretch_blt(Rect.new(0, 0, 64, 64), source, Rect.new(0, sy, 64, 64), 255)
    actual = target.hires.get_pixel(25, 29)
    expected = high.get_pixel(25, sy * 2 + 29)
    raise '고해상도 stretch_blt 픽셀 불일치: ' + path unless actual == expected
    source.dispose
    target.dispose
    source = target = nil
    GC.start
    puts "[web-hires-gc] cycle=#{cycle} #{path} pixels/dispose/gc passed"
  end
end
