$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\volume.ps1"
$bitaMeter = [BitaPeakMeter]::new()
try {
    while ($true) {
        try {
            [Console]::WriteLine($bitaMeter.Read().ToString('0.00000', [System.Globalization.CultureInfo]::InvariantCulture))
            Start-Sleep -Milliseconds 64
        } catch {
            $bitaMeter.Dispose()
            [Console]::WriteLine('-1')
            Start-Sleep -Milliseconds 1000
        }
    }
} finally { $bitaMeter.Dispose() }
