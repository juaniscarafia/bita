param([Parameter(Mandatory=$true)][string]$Artifact)
$ErrorActionPreference = 'Stop'
$bitaInstallRoot = [IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'Bita'))
$bitaInstalled = [IO.Path]::GetFullPath((Join-Path $bitaInstallRoot 'Bita-win32-x64'))
$bitaStage = [IO.Path]::GetFullPath((Join-Path $bitaInstallRoot ('update-' + [guid]::NewGuid().ToString('N'))))
$bitaPrevious = [IO.Path]::GetFullPath((Join-Path $bitaInstallRoot ('previous-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0,8))))
foreach ($bitaTarget in @($bitaInstalled,$bitaStage,$bitaPrevious)) {
    if (-not $bitaTarget.StartsWith($bitaInstallRoot + '\',[StringComparison]::OrdinalIgnoreCase)) { throw 'Ruta de instalación fuera de Bita.' }
}
$bitaArtifactRoot = (Resolve-Path -LiteralPath $Artifact).Path
if (-not (Test-Path -LiteralPath (Join-Path $bitaArtifactRoot 'Bita.exe'))) { throw 'No se encontró Bita.exe en el paquete.' }
if (Get-CimInstance Win32_Process -Filter "name='Bita.exe'" | Where-Object { $_.ExecutablePath -eq (Join-Path $bitaInstalled 'Bita.exe') }) { throw 'Cerrá Bita desde Salir antes de instalar una actualización.' }
New-Item -ItemType Directory -Path $bitaInstallRoot -Force | Out-Null
Copy-Item -LiteralPath $bitaArtifactRoot -Destination $bitaStage -Recurse -Force
if (Test-Path -LiteralPath $bitaInstalled) { Move-Item -LiteralPath $bitaInstalled -Destination $bitaPrevious }
try { Move-Item -LiteralPath $bitaStage -Destination $bitaInstalled }
catch { if ((Test-Path -LiteralPath $bitaPrevious) -and -not (Test-Path -LiteralPath $bitaInstalled)) { Move-Item -LiteralPath $bitaPrevious -Destination $bitaInstalled }; throw }
Write-Output (Join-Path $bitaInstalled 'Bita.exe')
