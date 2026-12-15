# encoding: UTF-8
# 로컬 계측 묶음에만 넣는다. 명령은 단 한 번만 읽고 실행한다.
module PerfProbe
  def self.poll
    return if @done || !File.exist?('/Save/perf-command.rb')
    @done = true
    eval(File.read('/Save/perf-command.rb'), TOPLEVEL_BINDING, 'perf-command.rb')
    puts '[PERF_COMMAND_DONE]'
  rescue StandardError, ScriptError => error
    puts "[PERF_COMMAND_ERROR] #{error.class}: #{error.message}"
  end
end
class << Graphics
  alias_method :perf_probe_update, :update
  def update
    PerfProbe.poll
    perf_probe_update
  end
end
