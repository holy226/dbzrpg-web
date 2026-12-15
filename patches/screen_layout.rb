# encoding: UTF-8
# 기본 아이템 장면에 남아 있는 VX 기본 해상도만 보정한다.
# 선택·소지품·세이브 처리는 원래 메서드를 그대로 사용한다.
module WebScreenLayout
  def self.install
    return if @installed || !Object.const_defined?(:Scene_Item)
    @installed = true
    ::Scene_Item.class_eval do
      alias_method :web_screen_layout_start, :start
      def start
        web_screen_layout_start
        @viewport.rect = Rect.new(0, 0, 640, 480)
        @help_window.height = 112
        @help_window.create_contents
        @item_window.width = 640
        @item_window.y = 112
        @item_window.height = 368
        @item_window.instance_variable_set(:@spacing, 0)
        @item_window.create_contents
        @item_window.refresh
        @item_window.update_help
      end
    end
    puts '[web-patch] Screen layout ready: item=640x480 help=112'
  end
end
module Graphics
  class << self
    alias_method :web_screen_layout_update, :update
    def update
      WebScreenLayout.install
      web_screen_layout_update
    end
  end
end
