$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$managerType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]
$propertiesType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties,Windows.Media.Control,ContentType=WindowsRuntime]
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionTimelineProperties,Windows.Media.Control,ContentType=WindowsRuntime]
$streamType = [Windows.Storage.Streams.IRandomAccessStreamWithContentType,Windows.Storage.Streams,ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.IRandomAccessStreamReference,Windows.Storage.Streams,ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.IRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.IInputStream,Windows.Storage.Streams,ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.IContentTypeProvider,Windows.Storage.Streams,ContentType=WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Await-WinRT($operation, $type) {
    $task = $asTask.MakeGenericMethod($type).Invoke($null, @($operation))
    if (-not $task.Wait(8000)) { throw 'Tiempo de espera agotado' }
    return $task.Result
}
$manager = Await-WinRT ($managerType::RequestAsync()) $managerType
$lastKey = ''; $cover = $null
while ($null -ne ($line = [Console]::ReadLine())) {
    $request = $null
    try {
        $request = $line | ConvertFrom-Json
        if ($request.action -eq 'volume') {
            . "$PSScriptRoot\volume.ps1"
            $delta = [int]$request.delta
            if ([Math]::Abs($delta) -gt 20) { throw 'Cambio de volumen invalido' }
            $result = @{ level = [BitaAudio]::Adjust($delta) }
            @{ id = $request.id; result = $result } | ConvertTo-Json -Compress | ForEach-Object { [Console]::WriteLine($_) }
            continue
        }
        $session = $manager.GetSessions() | Where-Object { $_.SourceAppUserModelId -match 'Spotify' } | Select-Object -First 1
        if (-not $session) {
            $lastKey = ''; $cover = $null
            $result = @{ available = $false }
        } elseif ($request.action -ne 'state') {
            $operation = switch ($request.action) {
                'play' { $session.TryTogglePlayPauseAsync() }
                'next' { $session.TrySkipNextAsync() }
                'previous' { $session.TrySkipPreviousAsync() }
                'seek' {
                    $item = Await-WinRT ($session.TryGetMediaPropertiesAsync()) $propertiesType
                    if ($item.Title -ne $request.title -or $item.Artist -ne $request.artist) { throw 'La cancion cambio' }
                    if (-not $session.GetPlaybackInfo().Controls.IsPlaybackPositionEnabled) { throw 'Spotify no permite desplazar esta cancion' }
                    $lineTime = $session.GetTimelineProperties()
                    $seconds = [double]$request.position
                    if ([double]::IsNaN($seconds) -or [double]::IsInfinity($seconds) -or $seconds -lt 0) { throw 'Posicion invalida' }
                    $ticks = $lineTime.StartTime.Ticks + [long]([Math]::Min($seconds, ($lineTime.EndTime - $lineTime.StartTime).TotalSeconds) * 10000000)
                    $session.TryChangePlaybackPositionAsync([long]$ticks)
                }
                default { throw 'Accion desconocida' }
            }
            $result = @{ ok = (Await-WinRT $operation ([bool])) }
        } else {
            $properties = Await-WinRT ($session.TryGetMediaPropertiesAsync()) $propertiesType
            $key = $properties.Title + '|' + $properties.Artist + '|' + $properties.AlbumTitle
            if ($key -ne $lastKey) {
                $cover = $null
                if ($properties.Thumbnail) {
                    $stream = $null; $reader = $null
                    try {
                        $stream = Await-WinRT ($properties.Thumbnail.OpenReadAsync()) $streamType
                        $size = [Windows.Storage.Streams.IRandomAccessStream].GetProperty('Size').GetValue($stream, $null)
                        if ($size -gt 0 -and $size -le 5242880) {
                            $readerType = [Windows.Storage.Streams.DataReader,Windows.Storage.Streams,ContentType=WindowsRuntime]
                            $reader = $readerType.GetConstructors()[0].Invoke(@($stream))
                            $null = Await-WinRT ($reader.LoadAsync([uint32]$size)) ([uint32])
                            $bytes = New-Object byte[] ([int]$size)
                            $reader.ReadBytes($bytes)
                            $mime = [Windows.Storage.Streams.IContentTypeProvider].GetProperty('ContentType').GetValue($stream, $null)
                            if ($mime -notmatch '^image/(jpeg|png|webp)$') { $mime = 'image/jpeg' }
                            $cover = 'data:' + $mime + ';base64,' + [Convert]::ToBase64String($bytes)
                        }
                    } catch { [Console]::Error.WriteLine($_.Exception.Message); $cover = $null } finally {
                        if ($reader) { try { ([System.IDisposable]$reader).Dispose() } catch {} }
                        if ($stream) { try { ([System.IDisposable]$stream).Dispose() } catch {} }
                    }
                }
                $lastKey = $key
            }
            $playback = $session.GetPlaybackInfo()
            $playing = $playback.PlaybackStatus.ToString() -eq 'Playing'
            $result = @{ available = $true; title = $properties.Title; artist = $properties.Artist; cover = $cover; playing = $playing }
            $result.canSeek = [bool]$playback.Controls.IsPlaybackPositionEnabled
            try {
                $timeline = $session.GetTimelineProperties()
                $duration = ($timeline.EndTime - $timeline.StartTime).TotalSeconds
                $position = ($timeline.Position - $timeline.StartTime).TotalSeconds
                $rate = 1.0
                if ($null -ne $playback.PlaybackRate) { $rate = [double]$playback.PlaybackRate }
                $sampledAt = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
                if ($playing) {
                    $elapsed = ($sampledAt - $timeline.LastUpdatedTime.ToUnixTimeMilliseconds()) / 1000.0
                    if ($elapsed -ge 0 -and $elapsed -lt 86400) { $position += $elapsed * $rate }
                }
                if ($duration -gt 0) {
                    $result.duration = $duration
                    $result.position = [Math]::Max(0, [Math]::Min($duration, $position))
                    $result.sampledAt = $sampledAt
                    $result.rate = $rate
                }
            } catch { [Console]::Error.WriteLine($_.Exception.Message) }
        }
        @{ id = $request.id; result = $result } | ConvertTo-Json -Compress -Depth 5 | ForEach-Object { [Console]::WriteLine($_) }
    } catch {
        @{ id = $request.id; error = $_.Exception.Message } | ConvertTo-Json -Compress | ForEach-Object { [Console]::WriteLine($_) }
    }
}
