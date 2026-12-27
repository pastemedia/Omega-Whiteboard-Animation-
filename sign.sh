#!/bin/bash
# Build-local integrity signature. This certificate has no public chain of trust.
set -eu
umask 077
keydir=$(mktemp -d)
trap 'rm -rf "$keydir"' EXIT
openssl req -x509 -newkey rsa:3072 -nodes -sha256 -days 730 \
 -keyout "$keydir/key.pem" -out "$keydir/cert.pem" \
 -subj '/CN=InkTrail Studio 11.0 Professional Self-signed build' \
 -addext 'extendedKeyUsage=codeSigning' -addext 'keyUsage=critical,digitalSignature' \
 -addext 'basicConstraints=critical,CA:FALSE' 2>"$keydir/openssl.log" || { cat "$keydir/openssl.log"; exit 1; }
osslsigncode sign -certs "$keydir/cert.pem" -key "$keydir/key.pem" -h sha256 \
 -in "$1" -out "$keydir/setup.exe"
osslsigncode verify -CAfile "$keydir/cert.pem" -in "$keydir/setup.exe"
install -m 644 "$keydir/setup.exe" "$1"
