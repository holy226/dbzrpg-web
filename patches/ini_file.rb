# encoding: UTF-8
# 게임 본체 INI는 읽기 전용, 변경 설정은 코어의 저장 파일시스템에 둔다.
class Ini_File
  def initialize(filename)
    normalized = filename.to_s.tr("\\", "/")
    raise ArgumentError, "Unsupported INI path" unless normalized.downcase == "game.ini"
    @base = "Game.ini"
    @overlay = "WebSettings.ini"
  end

  def read_ini(path)
    table = {}
    section = ""
    return table unless FileTest.exist?(path)
    File.open(path, "rb") do |file|
      file.each_line do |line|
        line = line.sub(/\A\xEF\xBB\xBF/n, "").strip
        next if line.empty? || line[0, 1] == ";" || line[0, 1] == "#"
        if line =~ /\A\[([^\]]+)\]\z/
          section = $1.strip.downcase
        elsif line.include?("=")
          key, value = line.split("=", 2)
          table[section] ||= {}
          table[section][key.strip.downcase] = value.strip
        end
      end
    end
    table
  end

  def get_profile(section, key)
    section, key = section.to_s.downcase, key.to_s.downcase
    base, overlay = read_ini(@base), read_ini(@overlay)
    value = (overlay[section] || {})[key]
    value = (base[section] || {})[key] if value.nil?
    value.nil? || value.empty? ? nil : value
  end

  def write_profile(section, key, value)
    section, key = section.to_s.downcase, key.to_s.downcase
    value = value.to_s
    raise ArgumentError, "Invalid INI field" if [section, key, value].any? { |v| v =~ /[\r\n\x00]/ } || section =~ /[\[\]]/ || key.include?("=")
    table = read_ini(@overlay)
    table[section] ||= {}
    table[section][key] = value
    File.open(@overlay, "wb") do |file|
      table.keys.sort.each do |name|
        file.write("[#{name}]\n")
        table[name].keys.sort.each { |k| file.write("#{k}=#{table[name][k]}\n") }
      end
    end
    puts "[web-patch] INI saved: #{section}/#{key}"
    1
  end
end
puts "[web-patch] INI replacement loaded"
