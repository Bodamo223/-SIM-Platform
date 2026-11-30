$ErrorActionPreference = 'Stop'

$workspace = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$expectedWorkspace = 'C:\Users\kingt\Desktop\SIM Platform Project'
if ($workspace -ne $expectedWorkspace) {
    throw "Unexpected workspace: $workspace"
}

$zipPath = 'C:\Users\kingt\Downloads\SIM_Engineering_Baseline_v1.0.zip'
$zipHash = 'c27f1c6f8910e0212b7ab6b0d05ec25428513313e8260c8885466e414a14a4e0'
$timestamp = '2026-12-01_00-25-32-Cairo'
$backupRoot = Join-Path $workspace "_backup\$timestamp"
$archiveBase = Join-Path $workspace '_archive'
$archiveRoot = Join-Path $archiveBase $timestamp
$activeDocs = Join-Path $workspace 'docs'
$backupDocs = Join-Path $backupRoot 'docs'
$archiveDocs = Join-Path $archiveRoot 'docs'
$staging = Join-Path $backupRoot 'verified-baseline'
$rootFiles = @('README.md', 'PROJECT_STRUCTURE.md', 'CODEX_ORGANIZE.md')

function Get-Sha256($file) {
    return (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant()
}

function Assert-PlainDirectory($directory) {
    $item = Get-Item -LiteralPath $directory -Force
    if (!$item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw "Expected a local directory: $directory"
    }
}

function Copy-VerifiedFile($source, $destination) {
    if (!(Test-Path -LiteralPath $destination)) {
        [IO.File]::Copy($source, $destination, $false)
    }
    $target = Get-Item -LiteralPath $destination -Force
    if ($target.PSIsContainer -or ($target.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw "Unexpected file type at destination: $destination"
    }
    if ((Get-Sha256 $source) -ne (Get-Sha256 $destination)) {
        throw "File hash mismatch or destination conflict: $destination"
    }
}

function Get-GitStatus($directory) {
    $lines = @(git --no-optional-locks -C $directory status --porcelain=v1 --untracked-files=all)
    if ($LASTEXITCODE -ne 0) {
        throw "Git status failed for $directory"
    }
    return $lines
}

function Get-FileInventory($directory, $excludedNames, $prefix = '') {
    foreach ($item in Get-ChildItem -LiteralPath $directory -Force) {
        if ($excludedNames -contains $item.Name) {
            continue
        }
        $relative = if ($prefix) { Join-Path $prefix $item.Name } else { $item.Name }
        if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
            "$relative LINK $($item.Target)"
        } elseif ($item.PSIsContainer) {
            "$relative DIRECTORY"
            Get-FileInventory $item.FullName $excludedNames $relative
        } else {
            "$relative $(Get-Sha256 $item.FullName)"
        }
    }
}

function Assert-SameInventory($before, $after, $label) {
    if (($before -join "`n") -cne ($after -join "`n")) {
        throw "Verification found a change in $label"
    }
}

if ((Get-Sha256 $zipPath) -ne $zipHash) {
    throw 'The source ZIP differs from the verified attachment.'
}
foreach ($directory in @($workspace, $PSScriptRoot, $backupRoot, $backupDocs, $activeDocs)) {
    Assert-PlainDirectory $directory
}
foreach ($name in @('frontend', 'backend', 'infra', '.git', 'frontend\.git')) {
    Assert-PlainDirectory (Join-Path $workspace $name)
}
$existingDocs = @(Get-ChildItem -LiteralPath $activeDocs -Force)
if ($existingDocs.Count -ne 44 -or @($existingDocs | Where-Object {
    $_.PSIsContainer -or ($_.Attributes -band [IO.FileAttributes]::ReparsePoint)
}).Count) {
    throw 'The original docs inventory has changed since inspection.'
}
foreach ($destination in @($staging, $archiveRoot) + @($rootFiles | ForEach-Object {
    Join-Path $workspace $_
})) {
    if (Test-Path -LiteralPath $destination) {
        throw "Destination already exists: $destination"
    }
}
if (Test-Path -LiteralPath $archiveBase) {
    Assert-PlainDirectory $archiveBase
}

$frontend = Join-Path $workspace 'frontend'
$workspaceStatus = @(Get-GitStatus $workspace)
$frontendStatus = @(Get-GitStatus $frontend)
$protectedDirectories = @('frontend', 'backend', 'infra', '.git', 'frontend\.git')
$before = @{}
foreach ($name in $protectedDirectories) {
    $skip = if ($name -in @('frontend', 'backend')) { @('node_modules', 'vendor', 'dist', '.git') } else { @() }
    $before[$name] = @(Get-FileInventory (Join-Path $workspace $name) $skip | Sort-Object)
}
$originalInventory = @(Get-FileInventory $activeDocs @() | Sort-Object)

foreach ($item in $existingDocs) {
    Copy-VerifiedFile $item.FullName (Join-Path $backupDocs $item.Name)
}
Assert-SameInventory $originalInventory @(Get-FileInventory $backupDocs @() | Sort-Object) 'the original backup'

[void][IO.Directory]::CreateDirectory($archiveRoot)
Copy-VerifiedFile $zipPath (Join-Path $archiveRoot (Split-Path -Leaf $zipPath))
[void][IO.Directory]::CreateDirectory($staging)

Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::OpenRead($zipPath)
try {
    $prefix = 'SIM_Engineering_Baseline_v1.0/'
    $seen = @{}
    if ($zip.Entries.Count -ne 54) {
        throw 'Unexpected number of ZIP entries.'
    }
    foreach ($entry in $zip.Entries) {
        if (!$entry.FullName.StartsWith($prefix, [StringComparison]::Ordinal)) {
            throw "Unexpected ZIP path: $($entry.FullName)"
        }
        $relative = $entry.FullName.Substring($prefix.Length)
        if ($relative -match '[\\:<>"|?*]' -or $relative -match '(^|/)\.{0,2}(/|$)' -or $seen.ContainsKey($relative)) {
            throw "Unsafe or duplicate ZIP path: $relative"
        }
        if ($relative -notin $rootFiles -and !$relative.StartsWith('docs/', [StringComparison]::Ordinal)) {
            throw "ZIP path outside the baseline layout: $relative"
        }
        $seen[$relative] = $true
        $destination = Join-Path $staging $relative
        [void][IO.Directory]::CreateDirectory((Split-Path -Parent $destination))
        [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $destination, $false)
    }
} finally {
    $zip.Dispose()
}

$manifestPath = Join-Path $staging 'docs\00-governance\SOURCE_MANIFEST.csv'
$manifest = @(Import-Csv -LiteralPath $manifestPath)
if ($manifest.Count -ne 43) {
    throw 'Unexpected number of source manifest entries.'
}
foreach ($row in $manifest) {
    if (!$seen.ContainsKey($row.destination) -or (Get-Sha256 (Join-Path $staging $row.destination)) -ne $row.sha256) {
        throw "Baseline manifest mismatch: $($row.destination)"
    }
}
$jsonFiles = @(Get-ChildItem -LiteralPath (Join-Path $staging 'docs') -Recurse -File -Filter '*.json')
if ($jsonFiles.Count -ne 3) {
    throw 'Unexpected number of JSON files.'
}
foreach ($file in $jsonFiles) {
    Get-Content -LiteralPath $file.FullName -Raw -Encoding UTF8 | ConvertFrom-Json -ErrorAction Stop | Out-Null
}
$stagedDocs = Join-Path $staging 'docs'
$stagedInventory = @(Get-FileInventory $stagedDocs @() | Sort-Object)
Assert-SameInventory $originalInventory @(Get-FileInventory $activeDocs @() | Sort-Object) 'the original active docs'

foreach ($directory in @($archiveRoot, $activeDocs, $stagedDocs)) {
    Assert-PlainDirectory $directory
    $resolved = (Resolve-Path -LiteralPath $directory).Path
    if (!$resolved.StartsWith($workspace + '\', [StringComparison]::OrdinalIgnoreCase)) {
        throw "Directory is outside the designated workspace: $resolved"
    }
}
[IO.Directory]::Move($activeDocs, $archiveDocs)
try {
    [IO.Directory]::Move($stagedDocs, $activeDocs)
} catch {
    [IO.Directory]::Move($archiveDocs, $activeDocs)
    throw
}
foreach ($name in $rootFiles) {
    Copy-VerifiedFile (Join-Path $staging $name) (Join-Path $workspace $name)
}

Assert-SameInventory $stagedInventory @(Get-FileInventory $activeDocs @() | Sort-Object) 'the installed baseline'
Assert-SameInventory $originalInventory @(Get-FileInventory $archiveDocs @() | Sort-Object) 'the archived originals'
foreach ($name in $protectedDirectories) {
    $skip = if ($name -in @('frontend', 'backend')) { @('node_modules', 'vendor', 'dist', '.git') } else { @() }
    Assert-SameInventory $before[$name] @(Get-FileInventory (Join-Path $workspace $name) $skip | Sort-Object) $name
}
$workspaceStatusAfter = @(Get-GitStatus $workspace)
$frontendStatusAfter = @(Get-GitStatus $frontend)
Assert-SameInventory $frontendStatus $frontendStatusAfter 'frontend Git status'

[pscustomobject]@{
    Workspace = $workspace
    ArchivedFiles = $existingDocs.Count
    Backup = $backupDocs
    Archive = $archiveRoot
    VerifiedBaselineFiles = $seen.Count
    ManifestHashesVerified = $manifest.Count
    JsonFilesParsed = $jsonFiles.Count
    FrontendStatusEntriesBefore = $frontendStatus.Count
    FrontendStatusEntriesAfter = $frontendStatusAfter.Count
    WorkspaceStatusEntriesBefore = $workspaceStatus.Count
    WorkspaceStatusEntriesAfter = $workspaceStatusAfter.Count
} | Format-List
