param(
  [string]$OutputName = "schmerzenn-source.zip"
)

$ErrorActionPreference = "Stop"
$projectRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$artifactsRoot = [IO.Path]::GetFullPath((Join-Path $projectRoot "artifacts"))
$archivePath = [IO.Path]::GetFullPath((Join-Path $artifactsRoot $OutputName))

if (-not $archivePath.StartsWith($artifactsRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
  throw "Archive destination must stay in the artifacts directory."
}

if (Test-Path -LiteralPath $archivePath) {
  throw "Archive already exists. Choose another OutputName."
}

$null = & git -C $projectRoot rev-parse --verify HEAD 2>$null
if ($LASTEXITCODE -ne 0) {
  throw "Create a reviewed Git commit before building a share archive."
}

$trackedChanges = & git -C $projectRoot status --porcelain --untracked-files=no
if ($LASTEXITCODE -ne 0 -or $trackedChanges) {
  throw "Commit or revert tracked changes before building a share archive."
}

New-Item -ItemType Directory -Path $artifactsRoot -Force | Out-Null
& git -C $projectRoot archive --format=zip "--output=$archivePath" HEAD
if ($LASTEXITCODE -ne 0) {
  throw "git archive failed."
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [IO.Compression.ZipFile]::OpenRead($archivePath)
try {
  $unsafe = @($archive.Entries | Where-Object {
    $name = $_.FullName.Replace("\", "/")
    ($name -match '(^|/)\.env($|[./])' -and $name -notmatch '(^|/)\.env\.example$') -or
    $name -match '(^|/)(\.next|node_modules|\.git)(/|$)' -or
    $name -match '(^|/)public/uploads(/|$)' -or
    $name -match '(^|/)private-uploads(/|$)' -or
    $name -match '\.zip$'
  })
  $entryCount = $archive.Entries.Count
} finally {
  $archive.Dispose()
}

if ($unsafe.Count -gt 0) {
  Remove-Item -LiteralPath $archivePath
  throw "Archive contained excluded files and was removed."
}

Write-Output "Share archive created: $archivePath ($entryCount entries)."
