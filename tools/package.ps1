# Run from the repository root after npm run build. Preserve earlier offline releases.
$ErrorActionPreference = 'Stop'
$total = node --input-type=module -e "import {expectedTotal} from './tools/expected.js'; console.log(expectedTotal)"
if ($LASTEXITCODE -ne 0 -or $total -notmatch '^\d+$') { throw 'Invalid exercise count' }
$target = "dist/RTFM-101-$total.zip"
$manifest = "verification/package-$total.json"
$assets = 'index.html', 'app.js', 'style.css', 'mono.woff2', 'sans.woff2',
          'jetbrains-mono-LICENSE.txt', 'just-bash-LICENSE.txt', 'pretendard-LICENSE.txt' |
    ForEach-Object { Get-Item -LiteralPath "dist/$_" }
if (-not (Test-Path -LiteralPath $target)) {
    Compress-Archive -LiteralPath $assets.FullName -DestinationPath $target -CompressionLevel Optimal
}
$zip = [System.IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $target).Path)
try {
    if ($zip.Entries.Count -ne $assets.Count) { throw 'Unexpected archive contents' }
    $items = foreach ($asset in $assets) {
        $entry = $zip.GetEntry($asset.Name)
        if ($null -eq $entry) { throw "Missing $($asset.Name)" }
        $stream = $entry.Open()
        try { $hash = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash }
        finally { $stream.Dispose() }
        if ($hash -ne (Get-FileHash -LiteralPath $asset.FullName).Hash) {
            throw "Existing $target differs from $($asset.Name). Keep the existing archive under a separate version name before packaging again."
        }
        [PSCustomObject]@{ name = $asset.Name; bytes = $entry.Length; sha256 = $hash }
    }
}
finally { $zip.Dispose() }
$archive = (Get-FileHash -LiteralPath $target).Hash
[PSCustomObject]@{ archive = $target; sha256 = $archive; entries = $items } |
    ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $manifest -Encoding utf8
Write-Output "$target $archive verified $($items.Count) files"
