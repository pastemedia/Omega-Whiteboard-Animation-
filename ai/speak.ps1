$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  if ($env:INK_ENUM -eq 'yes') {
    $names = @($synth.GetInstalledVoices() | Where-Object { $_.Enabled } | ForEach-Object { $_.VoiceInfo.Name })
    [IO.File]::WriteAllText($env:INK_WAV, (ConvertTo-Json -InputObject $names -Compress))
    return
  }
  if ($env:INK_SPEAKER) { $synth.SelectVoice($env:INK_SPEAKER) }
  $synth.Rate = [int]$env:INK_RATE
  $synth.SetOutputToWaveFile($env:INK_WAV)
  $synth.Speak([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($env:INK_TEXT)))
} finally { $synth.Dispose() }
