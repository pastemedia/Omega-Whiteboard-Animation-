# Stage CPU-only Windows dependencies. Keep native Windows DLLs and third-party notices.
from pathlib import Path
from shutil import copytree,copy2
runtime=Path('build/InkTrail/resources/app/ai')
deps=Path('build/windows-ai/node_modules')
if not list((deps/'@img/sharp-win32-x64').rglob('*.node')):
    raise RuntimeError("Windows sharp binding missing")
def skip(folder,files):
    base=Path(folder)
    rel=base.relative_to(deps).as_posix()
    if rel.endswith('onnxruntime-node/bin/napi-v3'):
        return set(files)-{'win32'}
    if rel.endswith('napi-v3/win32'):
        return set(files)-{'x64'}
    return [name for name in files if name.endswith(('.map','.wasm')) or name in ('.bin','.package-lock.json')]
copytree(deps,runtime/'node_modules',ignore=skip,dirs_exist_ok=True)
copytree('ai/weights',runtime/'weights',dirs_exist_ok=True)
for f in ['infer.cjs','speak.ps1','models.json','package-lock.json','package.json']:
    copy2('ai/'+f,runtime/f)
