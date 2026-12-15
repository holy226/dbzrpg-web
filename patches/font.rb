# encoding: UTF-8
# libretro의 실제 FreeType family에 기본 글꼴과 별칭을 직접 연결한다.
Font.default_name = "Noto Sans KR"
raise "Noto Sans KR font missing" unless Font.exist?("Noto Sans KR")

# 존재 검사와 실제 글꼴 로드는 다른 경로다. 게임에서 쓰는 크기/굵기와
# 명시적 Arial 및 이전 별칭도 실제 draw_text로 검사해 지연 실패를 드러낸다.
probe = nil
begin
  probe = Bitmap.new(256, 64)
  ["Noto Sans KR", "Arial", "Galmuri11", "Galmuri11 Regular", "Ume Gothic"].each do |name|
    probe.font.name = name
    [17, 17.5, 18, 20, 22, 24, 32].each do |size|
      probe.font.size = size
      [false, true].each do |bold|
        [false, true].each do |italic|
          probe.font.bold = bold
          probe.font.italic = italic
          probe.clear
          probe.draw_text(probe.rect, "00:00 한글 あア 戻≒")
        end
      end
    end
    puts "[web-patch] Font raster probe passed: #{name}"
  end
ensure
  probe.dispose if probe && !probe.disposed?
end
puts "[web-patch] Font ready: #{Font.exist?('Noto Sans KR')}, size=#{Font.default_size}"
