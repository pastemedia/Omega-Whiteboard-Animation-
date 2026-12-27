$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:LOCALAPPDATA 'Programs\InkTrail'
$env:INK_EXE = Join-Path $dir 'InkTrail.exe'
$setup = (Resolve-Path 'release\InkTrail-10.0.0-Setup-x64.exe').Path
$signature = Get-AuthenticodeSignature $setup
if (!$signature.SignerCertificate -or $signature.Status -in @('HashMismatch','NotSigned')) {throw 'Missing or corrupt signature'}
Write-Output "Setup signature $($signature.SignerCertificate.Subject) $($signature.Status)"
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
$compact = (Resolve-Path 'release\InkTrail-10.0.0-Compact-x64.exe').Path
Install-InkTrailBuild $compact '10.0.0'
if (Test-Path "$dir\resources\app\ai\weights") {throw 'Unexpected models in compact installer'}
if (!(Test-Path "$dir\resources\app\rhubarb\rhubarb.exe")) {throw 'Missing local lip sync'}
$env:INK_MODEL_PACK = Join-Path $env:RUNNER_TEMP 'LocalModels'
Expand-Archive -Path 'release\InkTrail-10.0.0-Models.zip' -DestinationPath $env:INK_MODEL_PACK
node windows-test.cjs
if ($LASTEXITCODE) {throw 'Compact setup with offline model import failed'}
Remove-Item Env:INK_MODEL_PACK
Uninstall-InkTrailBuild
Install-InkTrailBuild $setup '10.0.0'
$cmd=(Get-Item 'HKCU:\Software\Classes\InkTrailStudio.Board\shell\open\command').GetValue('')
if (!$cmd.Contains('--open-board=%1')) {throw 'Project association missing'}
Write-Output 'Project association registered'
$probe = Join-Path $dir 'resources\app\dist\monitor.html'
$priorHash = (Get-FileHash $probe).Hash
Set-Content -Path $probe -Value 'repair fixture'
Install-InkTrailBuild $setup '10.0.0'
if ((Get-FileHash $probe).Hash -ne $priorHash) {throw 'Repair did not restore the monitor'}
Write-Output 'Repair passed'
node windows-test.cjs
if ($LASTEXITCODE) {throw 'Windows editor smoke test failed'}
Uninstall-InkTrailBuild
$old = Join-Path $env:RUNNER_TEMP 'previous.exe'
Invoke-WebRequest -Uri 'https://github.com/pastemedia/Omega-Whiteboard-Animation-/releases/download/v9.0.0/InkTrail-9.0.0-Setup-x64.exe' -OutFile $old
if ((Get-FileHash $old).Hash -ne 'ef9afd24c0cc43016dc2c408cc498f30fab0ea727c6051dce888a34a8f394214') {throw 'Unexpected prior installer'}
Install-InkTrailBuild $old '9.0.0'
Install-InkTrailBuild $setup '10.0.0'
node windows-test.cjs
if ($LASTEXITCODE) {throw 'Upgrade smoke test failed'}
Uninstall-InkTrailBuild
