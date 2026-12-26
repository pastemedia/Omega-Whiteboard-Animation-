$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $synth.SetOutputToWaveFile($env:INK_WAV)
  $synth.Speak([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($env:INK_TEXT)))
} finally { $synth.Dispose() }
