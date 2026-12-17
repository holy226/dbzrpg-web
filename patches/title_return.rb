# encoding: UTF-8
# 타이틀 복귀는 웹 화면이 페이지를 새로 열어 처리한다. 그때는 오프닝 맵을 건너뛴다.
# 웹 화면은 게임 시작 전에 준비 표식 옆에 건너뛰기 표식을 쓴다. 실행 중 신호는 쓰지 않는다.
module WebTitleReturn
  READY = '/Save/.web-title-ready'
  SKIP = '/Save/.web-title-skip'
  def self.take_skip
    return false unless File.exist?(SKIP)
    skip = File.open(SKIP,'rb') { |f| f.read(1) } == "\x01"
    # 이 코어의 /Save 절대 경로 삭제는 EIO를 내므로 소비 표식을 덮어쓴다.
    File.open(SKIP,'wb') { |f| f.write("\x00") } if skip
    skip
  rescue StandardError
    false
  end
  File.open(READY,'wb') { |f| f.write('1') } rescue nil
  SKIP_OPENING = take_skip
end
opening=$RGSS_SCRIPTS.find { |entry| entry[3].is_a?(String) && entry[3].include?('$rx_top_event_before_title = true') }
raise 'Opening script not found for title return' unless opening
opening[3]+="\n$rx_top_event_before_title=false if WebTitleReturn::SKIP_OPENING\n"
puts "[web-patch] Title return ready: reload / skip opening=#{WebTitleReturn::SKIP_OPENING}"
