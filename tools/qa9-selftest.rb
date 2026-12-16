# encoding: UTF-8
# 부분 선택, viewport, 반복 복사를 실제 코어의 합성 글자로 검증한다.
module QA9SelfTest
  def self.run
    failures=[]
    source=Bitmap.new(100,32);source.font=Font.new('Noto Sans KR',22)
    source.draw_text(0,0,80,24,'WWWW')
    target=Bitmap.new(100,32)
    tests={
      'multi-cell-copy-preservation'=>proc do
        QA9Copy.stage='proof-multi-cell'
        sheet=Cache.picture('数字英語')
        actual=Bitmap.new(80,48);expected=Bitmap.new(80,48)
        actual.blt(8,8,sheet,Rect.new(96,16,32,16))
        expected.blt(8,8,sheet,Rect.new(96,16,16,16))
        expected.blt(24,8,sheet,Rect.new(112,16,16,16))
        a=actual.hires || actual;b=expected.hires || expected;changed=0
        a.height.times do |y|
          a.width.times do |x|
            p=a.get_pixel(x,y);q=b.get_pixel(x,y)
            changed+=1 unless [p.red,p.green,p.blue,p.alpha]==[q.red,q.green,q.blue,q.alpha]
          end
        end
        actual.dispose;expected.dispose
        raise 'multi-cell differs from complete glyph copies: '+changed.to_s unless changed==0
      end,
      'neighbor-cell-exclusion'=>proc do
        sheet=Bitmap.new(32,48);sheet.font=Font.new('Noto Sans KR',22)
        WebTextBounds.with_glyph { sheet.draw_text(0,-4,16,24,'A');sheet.draw_text(0,12,16,24,'B') }
        QA9Copy.stage='proof-neighbor'
        QA9Copy.copy(target,Rect.new(0,0,16,16),sheet,Rect.new(0,16,16,16),'proof')
        raise 'neighbor glyph selected as current cell' if QA9Copy.instance_variable_get(:@rows).any? { |r| r.include?('proof-neighbor|proof|"A"') }
        sheet.dispose
      end,
      'partial-source-cell'=>proc do
        QA9Copy.stage='proof-partial'
        QA9Copy.copy(target,Rect.new(0,0,30,32),source,Rect.new(1,0,30,32),'proof')
        rows=QA9Copy.instance_variable_get(:@rows)
        raise 'partial source crop missed' unless rows.any? { |r| r.include?('proof-partial|proof|') && r.split('|')[4].split(',').any? { |v| v.to_i>0 } }
      end,
      'sprite-viewport-screen'=>proc do
        viewport=Viewport.new(630,0,100,100);sprite=Sprite.new(viewport);sprite.bitmap=source
        QA9Copy.stage='proof-sprite-viewport';QA9Copy.presentation
        rows=QA9Copy.instance_variable_get(:@rows)
        raise 'sprite viewport screen crop missed' unless rows.any? { |r| r.include?('proof-sprite-viewport|Sprite.src_rect|') && r.split('|')[5].split(',').any? { |v| v.to_i>0 } }
        viewport.rect.x=0;QA9Copy.presentation
        raise 'sprite viewport movement cache stale' unless QA9Copy.instance_variable_get(:@rows).any? { |r| r.include?('proof-sprite-viewport|Sprite.src_rect|') && r.split('|')[5]=='0,0,0,0' }
        sprite.dispose;viewport.dispose
      end,
      'window-viewport-screen'=>proc do
        viewport=Viewport.new(630,0,100,100);window=Window_Base.new(0,0,120,64);window.viewport=viewport
        window.contents.draw_text(0,0,80,24,'WWWW')
        QA9Copy.stage='proof-window-viewport';QA9Copy.presentation
        rows=QA9Copy.instance_variable_get(:@rows)
        raise 'window viewport crop missed' unless rows.any? { |r| r.include?('proof-window-viewport|Window.contents|') && r.split('|')[5].split(',').any? { |v| v.to_i>0 } }
        window.dispose;viewport.dispose
      end,
      'bounded-copy-lineage'=>proc do
        QA9Copy.stage=nil;target.clear
        30.times { QA9Copy.copy(target,target.rect,source,source.rect,'proof') }
        raise 'duplicate lineage grows' unless QA9Copy.tokens(target).size==1
      end
    }
    tests.each do |name,test|
      begin;test.call;puts '[QA9_SELFTEST] '+name+' PASS'
      rescue Exception => e;failures << name;puts '[QA9_SELFTEST] '+name+' FAIL '+e.message
      ensure
        ObjectSpace.each_object(Sprite) { |o| o.dispose unless o.disposed? }
        ObjectSpace.each_object(Window) { |o| o.dispose unless o.disposed? }
        ObjectSpace.each_object(Viewport) { |o| o.dispose unless o.disposed? }
      end
    end
    source.dispose;target.dispose
    QA9Copy.stage=nil;QA9Copy.finish
    raise 'QA9 selftest failed: '+failures.join(',') unless failures.empty?
  end
end
