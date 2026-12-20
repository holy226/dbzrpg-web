# encoding: UTF-8
# 원본 게임에도 없는 그림을 부르는 연출이 몇 군데 있다. 그대로 두면 그 순간 게임이 꺼진다.
# 같은 계열 그림(색 표시나 편 이름만 다른 것)으로 대신하고, 그것도 없으면 빈 그림을 준다.
module Cache
  class << self
    alias_method :web_guard_load_bitmap, :load_bitmap
    def load_bitmap(folder_name, filename, hue = 0)
      web_guard_load_bitmap(folder_name, filename, hue)
    rescue StandardError => error
      path = folder_name + filename
      web_guard_names(filename).each do |name|
        begin
          bitmap = web_guard_load_bitmap(folder_name, name, hue)
          puts '[web-boot] picture ' + path + ' -> ' + name
          @cache[path] = bitmap if hue == 0
          return bitmap
        rescue StandardError
          next
        end
      end
      puts '[web-boot] picture missing ' + path + ' ' + error.class.to_s
      @cache[path] = Bitmap.new(32, 32)
    end

    def web_guard_names(filename)
      plain = filename.sub(/\((赤|青|緑)\)\z/, '').sub(/_(赤|青|緑)\z/, '')
      stems = [plain, plain + '(青)', plain + '(緑)', plain + '(赤)']
      names = stems.dup
      if plain =~ /\A(Z1|Z2|Z3|ZG)_/
        rest = stems.map { |stem| stem[3..-1] }
        ['Z3_', 'Z2_', 'Z1_', 'ZG_'].each { |top| names.concat(rest.map { |stem| top + stem }) }
      end
      names.uniq - [filename]
    end
  end
end
