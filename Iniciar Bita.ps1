$ErrorActionPreference = 'Stop'
$bitaInstallRoot = Join-Path $env:LOCALAPPDATA 'Bita'
$bitaExecutable = Join-Path $bitaInstallRoot 'Bita-win32-x64\Bita.exe'
# An already running instance is brought forward; its files are never overwritten.
if (Get-CimInstance Win32_Process -Filter "name='Bita.exe'" | Where-Object { $_.ExecutablePath -eq $bitaExecutable -and $_.CommandLine -notmatch '--type=' }) {
    Start-Process -FilePath $bitaExecutable -WorkingDirectory (Split-Path $bitaExecutable) -WindowStyle Normal
    exit
}
if (-not (Get-Command node.exe -ErrorAction SilentlyContinue) -or -not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) { throw 'Para compilar Bita desde el código fuente necesitás Node.js 22.18 o posterior.' }
$bitaWork = Join-Path $bitaInstallRoot 'TypeScript-work'
New-Item -ItemType Directory -Path $bitaWork -Force | Out-Null
foreach ($bitaDirectory in @('src','tests','scripts','assets')) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $bitaDirectory) -Destination $bitaWork -Recurse -Force
}
foreach ($bitaFile in @('package.json','package-lock.json','tsconfig.json','tsconfig.tools.json','.prettierrc.json','index.html','style.css','ranges.css','holidays.css','orbito.css','pixel.css','terminal.css','pocket.css','synthwave.css','interactions.css','spotify.ps1','audio-meter.ps1','volume.ps1')) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $bitaFile) -Destination $bitaWork -Force
}
Push-Location $bitaWork
try {
    $bitaLockHash = (Get-FileHash -LiteralPath (Join-Path $bitaWork 'package-lock.json')).Hash
    $bitaMarker = Join-Path $bitaWork '.installed-lock.sha256'
    if (-not (Test-Path 'node_modules\typescript') -or -not (Test-Path $bitaMarker) -or (Get-Content -LiteralPath $bitaMarker -Raw).Trim() -ne $bitaLockHash) {
        & npm.cmd ci --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw 'No se pudieron instalar las dependencias de Bita.' }
        Set-Content -LiteralPath $bitaMarker -Value $bitaLockHash
    }
    & npm.cmd run compile
    if ($LASTEXITCODE -ne 0) { throw 'La comprobación o compilación de TypeScript falló. La aplicación instalada no se modificó.' }
    $bitaVersion = (Get-Content 'package.json' -Raw | ConvertFrom-Json).version
    $bitaInstalledVersion = if (Test-Path -LiteralPath $bitaExecutable) { [Diagnostics.FileVersionInfo]::GetVersionInfo($bitaExecutable).ProductVersion } else { '' }
    if ($bitaInstalledVersion -ne $bitaVersion) {
        & npm.cmd run build
        if ($LASTEXITCODE -ne 0) { throw 'No se pudo empaquetar Bita.' }
        & (Join-Path $bitaWork 'scripts\install.ps1') -Artifact (Join-Path $bitaWork 'artifacts\Bita-win32-x64')
    } else {
        $bitaApp = Join-Path (Split-Path $bitaExecutable) 'resources\app'
        Get-ChildItem -LiteralPath (Join-Path $bitaWork 'dist') -File | Where-Object { $_.Name -notlike 'smoke.js*' -and $_.Name -notlike 'export-icons.js*' } | Copy-Item -Destination $bitaApp -Force
        Copy-Item -LiteralPath (Join-Path $bitaWork 'dist\assets') -Destination $bitaApp -Recurse -Force
    }
} finally { Pop-Location }
Start-Process -FilePath $bitaExecutable -WorkingDirectory (Split-Path $bitaExecutable) -WindowStyle Normal
