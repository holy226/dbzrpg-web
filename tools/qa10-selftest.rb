# encoding: UTF-8
# 실제 Bitmap과 숫자 조판을 사용하는 회귀 시험이다. 실패해도 캡처는 계속한다.
module QA10SelfTest
  def self.run
    tests={
      'plain-clear-stays-transparent'=>proc do
        b=Bitmap.new(64,32);b.fill_rect(b.rect,Color.new(255,216,160,255))
        b.clear_rect(0,0,16,16)
        raise 'ordinary clear changed' unless b.get_pixel(0,0).alpha==0
        b.dispose
      end,
      'digits-keep-background-and-reset-scope'=>proc do
        base=Class.new do
          attr_reader :bitmap
          def initialize
            @bitmap=Bitmap.new(64,32)
            @status_window=Struct.new(:contents).new(@bitmap)
          end
          def set_skn_color(n);Color.new(255,216,160,255);end
          def output_status
            @bitmap.fill_rect(@bitmap.rect,set_skn_color(1))
            sheet=Cache.picture('数字英語')
            @bitmap.blt(32,0,sheet,Rect.new(0,0,16,16))
            @bitmap.blt(16,0,sheet,Rect.new(16,0,16,16))
          end
        end
        klass=Class.new(base);klass.prepend(WebBattleNumberBackground::Status)
        scene=klass.new;scene.output_status
        b=scene.bitmap
        raise 'scope leaked' if b.instance_variable_get(:@web_battle_number_background)
        [b,b.hires].compact.each do |surface|
          raise 'numeric background erased' unless surface.get_pixel(surface.width/4,0).alpha==255
        end
        b.clear_rect(0,0,16,16)
        raise 'clear outside status changed' unless b.get_pixel(0,0).alpha==0
        b.dispose
      end,
      'exception-restores-scope'=>proc do
        base=Class.new do
          attr_reader :bitmap
          def initialize
            @bitmap=Bitmap.new(32,32);@status_window=Struct.new(:contents).new(@bitmap)
          end
          def set_skn_color(n);Color.new(1,2,3,255);end
          def output_status;raise 'expected';end
        end
        klass=Class.new(base);klass.prepend(WebBattleNumberBackground::Status)
        scene=klass.new
        begin;scene.output_status;rescue RuntimeError;end
        raise 'exception scope leaked' if scene.bitmap.instance_variable_get(:@web_battle_number_background)
        scene.bitmap.dispose
      end
    }
    tests.each do |name,test|
      begin;test.call;puts '[QA7_SELFTEST] '+name+' PASS'
      rescue Exception=>e;puts '[QA7_SELFTEST] '+name+' FAIL '+e.message
      end
    end
  end
end
