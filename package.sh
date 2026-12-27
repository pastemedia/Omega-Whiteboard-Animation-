#!/bin/bash
set -eu
mkdir -p build/InkTrail release
if [ ! -e build/InkTrail/InkTrail.exe ]; then
 curl -fLsS https://github.com/electron/electron/releases/download/v39.2.3/electron-v39.2.3-win32-x64.zip -o build/windows.zip
 echo "d4365ad128bbdcb3df99dc4a0ad9de85c5e920903070a473b55377253b6c3fdd  build/windows.zip" | sha256sum -c -
 unzip -qo build/windows.zip -d build/InkTrail
 mv build/InkTrail/{electron,InkTrail}.exe
fi
app=build/InkTrail/resources/app
mkdir -p "$app"
if [ ! -e "$app/ffmpeg.exe" ]; then
 curl -fLsS https://github.com/eugeneware/ffmpeg-static/releases/download/b6.0/ffmpeg-win32-x64.gz -o build/ff.gz
 echo "450d66226c79405c724e821f291cab0911e934bfa9fa2231adcab587f3e07b50  build/ff.gz" | sha256sum -c -
 gzip -dc build/ff.gz >build/encoder.exe
 mv build/encoder.exe "$app/ffmpeg.exe"
fi
if [ ! -f build/rhubarb-win.zip ]; then
 curl -fLsS https://github.com/DanielSWolf/rhubarb-lip-sync/releases/download/v1.14.0/Rhubarb-Lip-Sync-1.14.0-Windows.zip -o build/rhubarb-win.zip
fi
echo "62fa416a8d5e382a3828ee4bef358ce520d0b4cabdeaea75a7ac266d098d1fe3  build/rhubarb-win.zip" | sha256sum -c -
unzip -qo build/rhubarb-win.zip -x '*/extras/*' '*/tests/*' -d build
mkdir -p "$app/rhubarb"
cp -r build/Rhubarb-Lip-Sync-1.14.0-Windows/. "$app/rhubarb/"
npm run build
node brand.mjs
python3 ai/download.py
npm ci --prefix ai --ignore-scripts --no-fund --no-audit
node ai/index.cjs
mkdir -p build/windows-ai
cp ai/package*.json build/windows-ai/
npm ci --prefix build/windows-ai --os=win32 --cpu=x64 --ignore-scripts --no-fund --no-audit
python3 ai/bundle.py
cp -r dist *.inktrail projects.cjs offline.cjs assets package.json main.cjs preload.cjs updates.cjs trace-worker.cjs "$app"
mkdir -p "$app/node_modules"
cp -r node_modules/@visioncortex node_modules/fflate "$app/node_modules/"
for name in @tabler/icons react react-dom scheduler svgpath lucide-react three fflate; do
 echo "$name"; cat "node_modules/$name/LICENSE"; echo
done > "$app/assets/Dependencies.txt"
cat node_modules/pptxgenjs/LICENSE node_modules/jszip/LICENSE.markdown >> "$app/assets/Dependencies.txt"
echo "svg-points (MIT)" >> "$app/assets/Dependencies.txt"
sed -e 's/^Copyright.*/Copyright (c) Colin Meinke/' node_modules/react/LICENSE >> "$app/assets/Dependencies.txt"
cp README.md Lift-off.inktrail Classroom.inktrail Big-Ideas.inktrail build/InkTrail/
python3 - <<'PY'
from pathlib import Path
base=Path('build/InkTrail')
with open('build/remove.nsh','w') as f:
 for p in sorted(base.rglob('*'),reverse=True):
  print(('RMDir' if p.is_dir() else 'Delete')+' "$INSTDIR\\'+str(p.relative_to(base)).replace('/','\\')+'"',file=f)
PY
(cd build && zip -q -1 -r ../release/InkTrail-12.0.4-Portable-x64.zip InkTrail) &
portable=$!
makensis -V2 setup.nsi
bash sign.sh release/InkTrail-12.0.4-Setup-x64.exe
makensis -V2 -DCOMPACT setup.nsi
bash sign.sh release/InkTrail-12.0.4-Compact-x64.exe
(cd ai/weights && zip -q -1 -r ../../release/InkTrail-12.0.4-Models.zip .)
wait "$portable"
zip -q release/InkTrail-12.0.4-Source.zip *.ps1 *.mjs *.cjs *.ts *.tsx *.sh *.nsi *.html *.css *.json *.md *.inktrail fonts/* .github/workflows/windows.yml assets/* ai/*.json ai/*.cjs ai/*.py ai/*.ps1
node gallery.cjs
(cd build/Sketchbook && zip -qr ../../release/InkTrail-12.0.4-Sketchbook.zip .)
(cd release && sha256sum InkTrail-12.0.4-*.zip InkTrail-12.0.4-*.exe >SHA256SUMS-12.0.4.txt)
