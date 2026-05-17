import py_compile
from pathlib import Path
import sys

errors = []
for p in Path(__file__).resolve().parents[1].joinpath('app').rglob('*.py'):
    try:
        py_compile.compile(str(p), doraise=True)
    except Exception as e:
        errors.append((str(p), str(e)))

if errors:
    print('COMPILE_ERRORS')
    for f,e in errors:
        print(f)
        print(e)
    sys.exit(2)
print('COMPILE_OK')
