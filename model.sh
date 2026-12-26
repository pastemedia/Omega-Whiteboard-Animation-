#!/bin/bash
set -eu
if [ ! -f assets/english.tar.gz ]; then
 mkdir -p build
 temp=$(mktemp -d build/model.XXXXXX)
 curl -fLsS https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip -o "$temp/en.zip"
 echo "30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498  $temp/en.zip" | sha256sum -c -
 unzip -q "$temp/en.zip" -d "$temp"
 mv "$temp/vosk-model-small-en-us-0.15" "$temp/model"
 tar -C "$temp" -czf "$temp/english.tar.gz" model
 mv "$temp/english.tar.gz" assets/
fi
