$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:LOCALAPPDATA 'Programs\InkTrail'
$env:INK_EXE = Join-Path $dir 'InkTrail.exe'
$setup = (Resolve-Path 'release\InkTrail-12.0.3-Setup-x64.exe').Path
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
$compact = (Resolve-Path 'release\InkTrail-12.0.3-Compact-x64.exe').Path
Install-InkTrailBuild $compact '12.0.3'
if (Test-Path "$dir\resources\app\ai\weights") {throw 'Unexpected models in compact installer'}
if (!(Test-Path "$dir\resources\app\rhubarb\rhubarb.exe")) {throw 'Missing local lip sync'}
$env:INK_MODEL_PACK = Join-Path $env:RUNNER_TEMP 'LocalModels'
Expand-Archive -Path 'release\InkTrail-12.0.3-Models.zip' -DestinationPath $env:INK_MODEL_PACK
node windows-test.cjs
if ($LASTEXITCODE) {throw 'Compact setup with offline model import failed'}
Remove-Item Env:INK_MODEL_PACK
Uninstall-InkTrailBuild
Install-InkTrailBuild $setup '12.0.3'
$cmd=(Get-Item 'HKCU:\Software\Classes\InkTrailStudio.Board\shell\open\command').GetValue('')
if (!$cmd.Contains('--open-board=%1')) {throw 'Project association missing'}
Write-Output 'Project association registered'
$probe = Join-Path $dir 'resources\app\dist\monitor.html'
$priorHash = (Get-FileHash $probe).Hash
Set-Content -Path $probe -Value 'repair fixture'
Install-InkTrailBuild $setup '12.0.3'
if ((Get-FileHash $probe).Hash -ne $priorHash) {throw 'Repair did not restore the monitor'}
node quality-test.cjs
if ($LASTEXITCODE) {throw 'Camera, hand visibility or audio regression'}
node story-rig-test.cjs
if ($LASTEXITCODE) {throw 'Story cast or offline request filter failed'}
node marker-test.cjs
if ($LASTEXITCODE) {throw 'Marker hand checks failed'}
node background-test.cjs
if ($LASTEXITCODE) {throw 'Background export test failed'}
Write-Output 'Repair passed'
node windows-test.cjs
if ($LASTEXITCODE) {throw 'Windows editor smoke test failed'}
Uninstall-InkTrailBuild
$old = Join-Path $env:RUNNER_TEMP 'previous.exe'
Invoke-WebRequest -Uri 'https://github.com/pastemedia/Omega-Whiteboard-Animation-/releases/download/v12.0.2/InkTrail-12.0.2-Setup-x64.exe' -OutFile $old
if ((Get-FileHash $old).Hash -ne '424b02f3f428ac46a5df53c72823d35970a736cadba9519f6f930494111e6290') {throw 'Unexpected prior installer'}
Install-InkTrailBuild $old '12.0.2'
Install-InkTrailBuild $setup '12.0.3'
node windows-test.cjs
if ($LASTEXITCODE) {throw 'Upgrade smoke test failed'}
Uninstall-InkTrailBuild
