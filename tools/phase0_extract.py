"""원본 ZIP을 local/game에만 풀고 무결성 검사 기록을 남긴다."""
import hashlib
import json
from pathlib import Path, PurePosixPath
import struct
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT.parent / 'DragonBallZ_RPG_Ver1.072.zip'
DEST = ROOT / 'local' / 'game'
LOG = ROOT / 'local' / 'logs' / 'phase0-extraction.json'

def main():
    DEST.mkdir(parents=True, exist_ok=True)
    records = []
    with SOURCE.open('rb') as raw, zipfile.ZipFile(SOURCE) as archive:
        for info in archive.infolist():
            # 로컬 헤더의 원시 이름을 읽어 UTF-8/CP932를 명시적으로 판별한다.
            raw.seek(info.header_offset)
            header = raw.read(30)
            name_len = struct.unpack_from('<H', header, 26)[0]
            name_bytes = raw.read(name_len)
            if info.flag_bits & 0x800:
                name = name_bytes.decode('utf-8')
                encoding = 'utf-8-flag'
            else:
                try:
                    name = name_bytes.decode('utf-8')
                    encoding = 'utf-8-unflagged'
                except UnicodeDecodeError:
                    name = name_bytes.decode('cp932')
                    encoding = 'cp932'
            parts = PurePosixPath(name).parts
            if not parts or any(p in ('..', '/') or ':' in p or '\\' in p for p in parts):
                raise ValueError('Unsafe ZIP path: ' + name)
            target = DEST.joinpath(*parts)
            if not target.resolve().is_relative_to(DEST.resolve()):
                raise ValueError('Path outside local/game')
            if info.is_dir():
                target.mkdir(parents=True, exist_ok=True)
                continue
            data = archive.read(info)  # ZIP CRC 검사도 수행한다.
            target.parent.mkdir(parents=True, exist_ok=True)
            if target.exists() and target.read_bytes() != data:
                raise FileExistsError('기존 파일이 원본과 다름: ' + str(target))
            if not target.exists():
                target.write_bytes(data)
            assert target.read_bytes() == data
            records.append({'path': name, 'encoding': encoding, 'bytes': len(data),
                            'sha256': hashlib.sha256(data).hexdigest()})
    result = {'source': str(SOURCE), 'source_bytes': SOURCE.stat().st_size,
              'files': len(records), 'total_bytes': sum(r['bytes'] for r in records),
              'records': records}
    LOG.parent.mkdir(parents=True, exist_ok=True)
    LOG.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({k:v for k,v in result.items() if k != 'records'}, ensure_ascii=False))

if __name__ == '__main__':
    main()
