$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:LOCALAPPDATA 'Programs\InkTrail'
$env:INK_EXE = Join-Path $dir 'InkTrail.exe'
$setup = (Resolve-Path 'release\InkTrail-3.0.0-Setup-x64.exe').Path
function Install-InkTrailBuild($file, $expected) {
  $proc = Start-Process -FilePath $file -ArgumentList '/S' -Wait -PassThru
  if ($proc.ExitCode -ne 0) {throw "Setup exited with $($proc.ExitCode)"}
  $details = (Get-Item $env:INK_EXE).VersionInfo
  if ($details.FileVersion -ne "$expected.0" -or $details.CompanyName -ne 'Omega Offset Printers') {throw "Unexpected app version or publisher $details"}
  Write-Output "Installed InkTrail $expected"
}
function Uninstall-InkTrailBuild {
  $proc = Start-Process -FilePath "$dir\Uninstall.exe" -ArgumentList '/S' -PassThru -Wait
  for ($i=0; $i -lt 45 -and (Test-Path "$dir\Uninstall.exe"); $i++) {Start-Sleep -Seconds 1}
  if ((Test-Path $env:INK_EXE) -or (Test-Path "$dir\Uninstall.exe")) {throw 'Uninstall failed'}
  Write-Output 'Uninstall passed'
}
Install-InkTrailBuild $setup '3.0.0'
node windows-test.cjs
if ($LASTEXITCODE) {throw 'Windows editor smoke test failed'}
Uninstall-InkTrailBuild
$old = Join-Path $env:RUNNER_TEMP 'previous.exe'
Invoke-WebRequest -Uri 'https://github.com/pastemedia/Omega-Whiteboard-Animation-/releases/download/v2.2.0/InkTrail-2.2.0-Setup-x64.exe' -OutFile $old
if ((Get-FileHash $old).Hash -ne '8167bb10bc4ab03db96f0a7125e284dc524f1fcba1a398c9442eacbf4a7f759c') {throw 'Unexpected prior installer'}
Install-InkTrailBuild $old '2.2.0'
Install-InkTrailBuild $setup '3.0.0'
node windows-test.cjs
if ($LASTEXITCODE) {throw 'Upgrade smoke test failed'}
Uninstall-InkTrailBuild
