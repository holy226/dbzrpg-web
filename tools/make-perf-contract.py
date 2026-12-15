"""게임 자료 없는 최소 묶음으로 최종 제품 preload를 실제 엔진에서 검사한다."""
from pathlib import Path
import json
import zipfile
import zlib
from phase1_build import marshal_dump
ROOT=Path(__file__).resolve().parents[1]
main=r'''
raise 'Profiling must be disabled' if WebPerformance::PROFILE
raise 'Bitmap profiling leaked' if Bitmap.private_method_defined?(:web_perf_initialize)
before = Graphics.frame_count
Graphics.update
raise 'Graphics update forwarding failed' unless Graphics.frame_count > before
class PerfContractScene; end
$scene = PerfContractScene.new
class << WebPerformance
  alias_method :contract_original_now, :now
  def now; @contract_time; end
end
(0..60).each do |frame|
  WebPerformance.instance_variable_set(:@contract_time, frame * 1000.0 / 30)
  WebPerformance.frame
end
$scene = PerfContractScene.new
WebPerformance.frame
WebPerformance.instance_variable_set(:@contract_time, 10000.0)
WebPerformance.frame
class << WebPerformance
  alias_method :now, :contract_original_now
end
puts '[PERF_CONTRACT_PASSED]'
loop { Graphics.update }
'''
if __name__=='__main__':
    output=ROOT/'local/feedback/lane-perf/final.mkxpz'
    if output.exists():
        raise ValueError('기존 시험 묶음은 덮어쓰지 않습니다.')
    names=['encoding.rb','legacy_numeric.rb','text_shadow.rb','data_cache.rb','performance.rb']
    config=dict(preloadScript=['Web/'+n for n in names],rgssVersion=2,syntaxTransform=2,defScreenW=640,defScreenH=480,enableHires=True,framebufferScalingFactor=2,textureScalingFactor=2,atlasScalingFactor=2,webDisplayProfile='noto-h2-v2',webTextQuality='high',webTextShadow=False)
    with zipfile.ZipFile(output,'w') as target:
        target.writestr('Game.ini','[Game]\nScripts=Data/ScriptsWeb.rvdata\nTitle=DBZRPG-KO-Web-v1\n')
        target.writestr('Game.rgss2a',b'RGSSAD\0\x01')
        target.writestr('Data/ScriptsWeb.rvdata',marshal_dump([[1,b'Main',zlib.compress(main.encode('utf-8'))]]))
        target.writestr('mkxp.json',json.dumps(config))
        for name in names:
            target.writestr('Web/'+name,(ROOT/'patches'/name).read_bytes())
        for path in ['fonts/NotoSansKR-Regular.ttf','licenses/OFL-NotoSansKR.txt']:
            target.writestr('Fonts/'+Path(path).name,(ROOT/'app/public'/path).read_bytes())
    print(output)
