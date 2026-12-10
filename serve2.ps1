# Alternate local server (port 8090). Always serves THIS repo folder — never a hardcoded path.
$port = 8090
$folder = if ($PSScriptRoot) { $PSScriptRoot } else { (Get-Location).Path }
$rootPath = [System.IO.Path]::GetFullPath($folder)
if (-not $rootPath.EndsWith('\')) { $rootPath += '\' }
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:${port}/")
try {
    $listener.Start()
    Write-Host "Server running on http://localhost:${port}/ (folder: $folder)"
    Start-Process "http://localhost:${port}/"
    while ($listener.IsListening) {
        try {
            $ctx = $listener.GetContext()
            $req = $ctx.Request
            $resp = $ctx.Response
            $path = $req.Url.LocalPath
            if ($path -eq "/" -or $path -eq "") { $path = "/index.html" }
            $relativePath = $path.TrimStart('/').Replace('/', '\')
            $file = [System.IO.Path]::GetFullPath((Join-Path $rootPath $relativePath))

            if (-not $file.StartsWith($rootPath, [System.StringComparison]::OrdinalIgnoreCase)) {
                $resp.StatusCode = 403
                $msg = [System.Text.Encoding]::UTF8.GetBytes("403 Forbidden")
                $resp.ContentLength64 = $msg.Length
                $resp.OutputStream.Write($msg, 0, $msg.Length)
            } elseif (Test-Path $file -PathType Leaf) {
                $bytes = [System.IO.File]::ReadAllBytes($file)
                $ext = [System.IO.Path]::GetExtension($file).ToLower()
                $mime = switch ($ext) {
                    ".html" { "text/html; charset=utf-8" }
                    ".css"  { "text/css; charset=utf-8" }
                    ".js"   { "application/javascript; charset=utf-8" }
                    ".json" { "application/json; charset=utf-8" }
                    ".svg"  { "image/svg+xml" }
                    ".png"  { "image/png" }
                    ".jpg"  { "image/jpeg" }
                    default { "application/octet-stream" }
                }
                $resp.ContentType = $mime
                $resp.Headers.Set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
                $resp.Headers.Set("Pragma", "no-cache")
                $resp.Headers.Set("Expires", "0")
                $resp.ContentLength64 = $bytes.Length
                $resp.OutputStream.Write($bytes, 0, $bytes.Length)
            } else {
                $resp.StatusCode = 404
                $msg = [System.Text.Encoding]::UTF8.GetBytes("Not Found: $path")
                $resp.ContentLength64 = $msg.Length
                $resp.OutputStream.Write($msg, 0, $msg.Length)
            }
            $resp.Close()
        } catch {
            # Ignore transient disconnects / client aborts and keep listening
        }
    }
} finally {
    $listener.Stop()
}
