"""QA10 ?? ?? ?? ??? local? ???? QA7 ??? ????."""
import subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
p=root/'tools/qa7-probe.rb'
original=p.read_bytes()
probe=(root/'tools/qa10-selftest.rb').read_text(encoding='utf-8-sig')+'\n'+(root/'tools/qa10-probe.rb').read_text(encoding='utf8')
if '--before' in sys.argv:
    probe="WebBattleNumberBackground::Status.module_eval { def output_status; super; end }\n"+probe
try:
    p.write_text(probe,encoding='utf8')
    subprocess.run([sys.executable,str(root/'tools/qa7-prepare.py')],check=True)
finally:
    p.write_bytes(original)
