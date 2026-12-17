# encoding: UTF-8
# 패드 입력과 분리된 파일 신호로 내부 루프를 빠져나와 Main만 다시 시작한다.
module WebTitleReturn
  SIGNAL = '/Save/.web-title-return'
  READY = '/Save/.web-title-ready'
  class Request < Exception; end
  File.open(READY,'wb') { |f| f.write('1') }
  def self.capture_globals
    @initial_globals=global_variables
  end
  def self.reset
    # raise Reset은 원본 스크립트의 별칭 재등록을 재귀시킨다. 클래스는 재실행하지 않는다.
    # 샌드박스는 코어의 __reset__ API를 노출하지 않는다. Ruby 객체를 직접 정리한다.
    Audio.bgm_stop;Audio.bgs_stop;Audio.me_stop;Audio.se_stop
    [Window,Sprite,Plane,Tilemap,Viewport,Bitmap].each do |klass|
      ObjectSpace.each_object(klass) { |object| object.dispose unless object.disposed? }
    end
    Graphics.frame_rate=60
    Graphics.brightness=255
    Cache.clear
    RPG::BGM.stop;RPG::BGS.stop;RPG::ME.stop;RPG::SE.stop
    # Main 이후 만들어진 게임 전역은 첫 실행 상태(nil)로 되돌린다.
    (global_variables-@initial_globals).each do |name|
      eval("#{name}=nil",TOPLEVEL_BINDING) if name.to_s =~ /\A\$[a-zA-Z_]\w*\z/
    end
    # OP 이벤트 도중의 복귀도 오프닝 맵 대신 명령이 있는 타이틀로 보낸다.
    $rx_top_event_before_title=false
    Input.update
    puts '[TITLE_RETURN] cleaned; restarting Main'
  end
  def self.check
    now=Time.now.to_f
    return if @last_check && now>=@last_check && now-@last_check<0.1
    @last_check=now
    return unless File.exist?(SIGNAL)
    return unless File.open(SIGNAL,'rb') { |f| f.read(1) }=="\x01"
    # 이 코어의 /Save 절대 경로 삭제는 EIO를 내므로 소비 표식을 덮어쓴다.
    File.open(SIGNAL,'wb') { |f| f.write("\x00") }
    puts "[TITLE_RETURN] request scene=#{$scene.class}"
    raise Request
  end
end
class << Graphics
  alias_method :web_title_return_update, :update
  def update
    WebTitleReturn.check
    web_title_return_update
  end
  # 네이티브 wait 내부에서는 Ruby update 훅을 호출하지 않으므로 분할한다.
  def wait(frames)
    frames.times { update }
    nil
  end
end
main=$RGSS_SCRIPTS.find { |entry| entry[1]=='Main' }
raise 'Main script not found for title return' unless main
main[3]="WebTitleReturn.capture_globals\nloop do\n begin\n"+main[3]+<<'RUBY'

  break
 rescue WebTitleReturn::Request
  WebTitleReturn.reset
 end
end
RUBY
puts '[web-patch] Title return ready: private file signal / Main restart'
