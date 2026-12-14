# encoding: UTF-8
# 디버그 창만 비활성화한다. 게임의 p/print와 오류 출력은 덮어쓰지 않는다.
module HnDebugWindow
  def self.opened?; false; end
  def self.getHWND; 0; end
  def self.show; 0; end
  def self.hide; 0; end
  def self.destroy; 0; end
  def self.clear; 0; end
  def self.dwprint(*args); nil; end
  def self.dwprint2(*args); nil; end
end

def dp(*args); nil; end
def dp2(*args); nil; end
def dprint(*args); nil; end
def dprint2(*args); nil; end
