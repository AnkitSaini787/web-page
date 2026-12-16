param(
  [int]$Port = 8080
)

$ErrorActionPreference = "Stop"

$Root = $PSScriptRoot
$RootFull = [System.IO.Path]::GetFullPath($Root).TrimEnd('\', '/')
$RootWithSep = $RootFull + [System.IO.Path]::DirectorySeparatorChar
$DataDir = Join-Path $RootFull "data"
$DataDirWithSep = $DataDir + [System.IO.Path]::DirectorySeparatorChar
$BookingsFile = Join-Path $DataDir "bookings.json"
$ConfigFile = Join-Path $DataDir "config.json"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$MaxBodyBytes = 1048576

$MimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".png"  = "image/png"
  ".webp" = "image/webp"
  ".ico"  = "image/x-icon"
  ".csv"  = "text/csv; charset=utf-8"
  ".txt"  = "text/plain; charset=utf-8"
  ".xml"  = "application/xml; charset=utf-8"
}

$ValidStatuses = @("pending", "in_progress", "completed", "cancelled")

function Ensure-DataFiles {
  if (-not (Test-Path -LiteralPath $DataDir -PathType Container)) {
    New-Item -ItemType Directory -Path $DataDir -Force | Out-Null
  }
  if (-not (Test-Path -LiteralPath $BookingsFile -PathType Leaf)) {
    [System.IO.File]::WriteAllText($BookingsFile, "[]", $Utf8NoBom)
  }
  if (-not (Test-Path -LiteralPath $ConfigFile -PathType Leaf)) {
    $defaultConfig = [ordered]@{
      adminPin       = "4365"
      shopName       = "Shri Shyam Refrigeration Losal"
      whatsappNumber = "919610004365"
    }
    $configJson = ConvertTo-Json -InputObject $defaultConfig -Depth 4
    [System.IO.File]::WriteAllText($ConfigFile, $configJson, $Utf8NoBom)
  }
}

function Read-Config {
  Ensure-DataFiles
  $raw = [System.IO.File]::ReadAllText($ConfigFile, [System.Text.Encoding]::UTF8)
  if ([string]::IsNullOrWhiteSpace($raw)) {
    return [pscustomobject]@{
      adminPin       = "4365"
      shopName       = "Shri Shyam Refrigeration Losal"
      whatsappNumber = "919610004365"
    }
  }
  return ($raw | ConvertFrom-Json)
}

function Sanitize-LocationUrl {
  param($RawUrl)
  if ($null -eq $RawUrl) { return "" }
  $u = ([string]$RawUrl).Trim()
  if ([string]::IsNullOrEmpty($u) -or $u.Length -gt 300) {
    return ""
  }
  if ($u -notmatch '^https://[^\s<>"''`]+$') {
    return ""
  }
  $uri = $null
  if (-not [System.Uri]::TryCreate($u, [System.UriKind]::Absolute, [ref]$uri)) {
    return ""
  }
  if ($uri.Scheme -ne "https" -or [string]::IsNullOrWhiteSpace($uri.Host)) {
    return ""
  }
  return $u
}

function Convert-BookingToOrdered {
  param($Item)
  $idVal = if ($null -ne $Item.id -and -not [string]::IsNullOrWhiteSpace([string]$Item.id)) { [string]$Item.id } else { [string]$Item.refId }
  $refVal = if ($null -ne $Item.refId -and -not [string]::IsNullOrWhiteSpace([string]$Item.refId)) { [string]$Item.refId } else { $idVal }
  return [ordered]@{
    id          = $idVal
    refId       = $refVal
    status      = if ($null -ne $Item.status) { [string]$Item.status } else { "pending" }
    name        = if ($null -ne $Item.name) { [string]$Item.name } else { "" }
    phone       = if ($null -ne $Item.phone) { [string]$Item.phone } else { "" }
    appliance   = if ($null -ne $Item.appliance) { [string]$Item.appliance } else { "" }
    area        = if ($null -ne $Item.area) { [string]$Item.area } else { "" }
    locationUrl = Sanitize-LocationUrl -RawUrl $Item.locationUrl
    slot        = if ($null -ne $Item.slot) { [string]$Item.slot } else { "" }
    issue       = if ($null -ne $Item.issue) { [string]$Item.issue } else { "" }
    lang        = if ($null -ne $Item.lang -and -not [string]::IsNullOrWhiteSpace([string]$Item.lang)) { [string]$Item.lang } else { "en" }
    notes       = if ($null -ne $Item.notes) { [string]$Item.notes } else { "" }
    createdAt   = if ($null -ne $Item.createdAt) { [string]$Item.createdAt } else { "" }
    updatedAt   = if ($null -ne $Item.updatedAt) { [string]$Item.updatedAt } else { "" }
  }
}

function Read-Bookings {
  Ensure-DataFiles
  $raw = [System.IO.File]::ReadAllText($BookingsFile, [System.Text.Encoding]::UTF8)
  if ([string]::IsNullOrWhiteSpace($raw)) {
    return @()
  }
  $parsed = $raw | ConvertFrom-Json
  $list = New-Object System.Collections.Generic.List[object]
  foreach ($item in @($parsed)) {
    if ($null -ne $item) {
      $list.Add((Convert-BookingToOrdered -Item $item))
    }
  }
  return ,$list.ToArray()
}

function Save-Bookings {
  param([object[]]$Bookings)
  Ensure-DataFiles
  $arr = @()
  if ($null -ne $Bookings -and $Bookings.Count -gt 0) {
    $arr = @($Bookings | ForEach-Object { Convert-BookingToOrdered -Item $_ })
  }
  $json = if ($arr.Count -eq 0) { "[]" } else { ConvertTo-Json -InputObject $arr -Depth 6 }
  $tmpFile = "$BookingsFile.tmp"
  [System.IO.File]::WriteAllText($tmpFile, $json, $Utf8NoBom)
  [System.IO.File]::Copy($tmpFile, $BookingsFile, $true)
  [System.IO.File]::Delete($tmpFile)
}

function Normalize-IndianPhone {
  param([string]$RawPhone)
  if ($null -eq $RawPhone) { return "" }
  $digits = $RawPhone -replace '[^0-9]', ''
  if ($digits.Length -gt 10 -and $digits.StartsWith("0091")) {
    $digits = $digits.Substring(4)
  } elseif ($digits.Length -gt 10 -and $digits.StartsWith("91")) {
    $digits = $digits.Substring(2)
  } elseif ($digits.Length -gt 10 -and $digits.StartsWith("0")) {
    $digits = $digits.TrimStart('0')
  }
  return $digits
}

function New-BookingRefId {
  param([object[]]$ExistingBookings)
  $used = New-Object 'System.Collections.Generic.HashSet[string]' ([System.StringComparer]::OrdinalIgnoreCase)
  foreach ($b in @($ExistingBookings)) {
    if ($null -ne $b.id) { [void]$used.Add([string]$b.id) }
    if ($null -ne $b.refId) { [void]$used.Add([string]$b.refId) }
  }
  for ($i = 0; $i -lt 500; $i++) {
    $num = Get-Random -Minimum 1000 -Maximum 10000
    $candidate = "SSR-$num"
    if (-not $used.Contains($candidate)) {
      return $candidate
    }
  }
  $fallback = "SSR-" + ([Guid]::NewGuid().ToString("N").Substring(0, 6).ToUpperInvariant())
  return $fallback
}

function Get-BookingCounts {
  param([object[]]$Bookings)
  $counts = [ordered]@{
    total       = 0
    pending     = 0
    in_progress = 0
    completed   = 0
    cancelled   = 0
  }
  foreach ($b in @($Bookings)) {
    $counts.total++
    $st = [string]$b.status
    if ($counts.Contains($st)) {
      $counts[$st]++
    }
  }
  return $counts
}

function Sort-BookingsNewestFirst {
  param([object[]]$Bookings)
  if ($null -eq $Bookings -or $Bookings.Count -eq 0) {
    return @()
  }
  $indexed = for ($i = 0; $i -lt $Bookings.Count; $i++) {
    $b = $Bookings[$i]
    $ticks = [long]0
    $dto = [DateTimeOffset]::MinValue
    if ([DateTimeOffset]::TryParse([string]$b.createdAt, [ref]$dto)) {
      $ticks = $dto.UtcTicks
    }
    [pscustomobject]@{
      Ticks   = $ticks
      Index   = $i
      Booking = $b
    }
  }
  $sorted = $indexed | Sort-Object -Property @{ Expression = "Ticks"; Descending = $true }, @{ Expression = "Index"; Descending = $true }
  return ,@($sorted | ForEach-Object { $_.Booking })
}

function Escape-CsvField {
  param([object]$Value)
  $s = if ($null -eq $Value) { "" } else { [string]$Value }
  if ($s -match '[",\r\n]') {
    return '"' + ($s -replace '"', '""') + '"'
  }
  return $s
}

function Convert-BookingsToCsv {
  param([object[]]$Bookings)
  $sb = New-Object System.Text.StringBuilder
  [void]$sb.AppendLine("Ref ID,Status,Name,Phone,Appliance,Area,Location URL,Preferred Slot,Issue,Language,Notes,Created At,Updated At")
  foreach ($b in @($Bookings)) {
    $cols = @(
      (Escape-CsvField $b.refId),
      (Escape-CsvField $b.status),
      (Escape-CsvField $b.name),
      (Escape-CsvField $b.phone),
      (Escape-CsvField $b.appliance),
      (Escape-CsvField $b.area),
      (Escape-CsvField $b.locationUrl),
      (Escape-CsvField $b.slot),
      (Escape-CsvField $b.issue),
      (Escape-CsvField $b.lang),
      (Escape-CsvField $b.notes),
      (Escape-CsvField $b.createdAt),
      (Escape-CsvField $b.updatedAt)
    )
    [void]$sb.AppendLine(($cols -join ","))
  }
  return $sb.ToString()
}

function Parse-QueryString {
  param([string]$Query)
  $result = [hashtable]::new([System.StringComparer]::OrdinalIgnoreCase)
  if ([string]::IsNullOrWhiteSpace($Query)) { return $result }
  $trimmed = $Query.TrimStart('?')
  foreach ($pair in ($trimmed -split '&')) {
    if ([string]::IsNullOrEmpty($pair)) { continue }
    $kv = $pair -split '=', 2
    $k = [System.Uri]::UnescapeDataString(($kv[0] -replace '\+', ' '))
    $v = if ($kv.Count -gt 1) { [System.Uri]::UnescapeDataString(($kv[1] -replace '\+', ' ')) } else { "" }
    $result[$k] = $v
  }
  return $result
}

function Find-HeaderEndIndex {
  param([byte[]]$Bytes, [int]$Length)
  for ($i = 0; $i -le ($Length - 4); $i++) {
    if ($Bytes[$i] -eq 13 -and $Bytes[$i + 1] -eq 10 -and $Bytes[$i + 2] -eq 13 -and $Bytes[$i + 3] -eq 10) {
      return @{ Index = $i; SeparatorLength = 4 }
    }
  }
  for ($i = 0; $i -le ($Length - 2); $i++) {
    if ($Bytes[$i] -eq 10 -and $Bytes[$i + 1] -eq 10) {
      return @{ Index = $i; SeparatorLength = 2 }
    }
  }
  return $null
}

function Read-HttpRequest {
  param([System.Net.Sockets.NetworkStream]$Stream)

  $mem = New-Object System.IO.MemoryStream
  $buf = New-Object byte[] 4096
  $headerMeta = $null
  $maxHeaderBytes = 65536

  while ($null -eq $headerMeta) {
    $read = $Stream.Read($buf, 0, $buf.Length)
    if ($read -le 0) { break }
    $mem.Write($buf, 0, $read)
    $arr = $mem.GetBuffer()
    $len = [int]$mem.Length
    $headerMeta = Find-HeaderEndIndex -Bytes $arr -Length $len
    if ($null -eq $headerMeta -and $len -gt $maxHeaderBytes) {
      return @{ ErrorCode = 431; ErrorText = "Request Header Fields Too Large" }
    }
  }

  if ($mem.Length -eq 0 -or $null -eq $headerMeta) {
    return $null
  }

  $allBytes = $mem.ToArray()
  $headerLen = $headerMeta.Index
  $bodyStart = $headerLen + $headerMeta.SeparatorLength
  $headerText = [System.Text.Encoding]::ASCII.GetString($allBytes, 0, $headerLen)
  $lines = $headerText -split "\r?\n"
  if ($lines.Count -eq 0) { return $null }

  $requestLine = $lines[0].Trim()
  if ($requestLine -notmatch '^([A-Z]+)\s+(\S+)\s+HTTP/\d+\.\d+$') {
    return @{ ErrorCode = 400; ErrorText = "Bad Request" }
  }

  $method = $Matches[1].ToUpperInvariant()
  $rawTarget = $Matches[2]

  $headers = [hashtable]::new([System.StringComparer]::OrdinalIgnoreCase)
  for ($i = 1; $i -lt $lines.Count; $i++) {
    $line = $lines[$i]
    $colon = $line.IndexOf(':')
    if ($colon -gt 0) {
      $hName = $line.Substring(0, $colon).Trim()
      $hVal = $line.Substring($colon + 1).Trim()
      $headers[$hName] = $hVal
    }
  }

  $contentLength = 0
  if ($headers.ContainsKey("Content-Length")) {
    if (-not [int]::TryParse($headers["Content-Length"], [ref]$contentLength) -or $contentLength -lt 0) {
      return @{ ErrorCode = 400; ErrorText = "Bad Request" }
    }
    if ($contentLength -gt $MaxBodyBytes) {
      return @{ ErrorCode = 413; ErrorText = "Payload Too Large" }
    }
  }

  $bodyMem = New-Object System.IO.MemoryStream
  $alreadyRead = $allBytes.Length - $bodyStart
  if ($alreadyRead -gt 0) {
    $copyCount = if ($contentLength -gt 0) { [Math]::Min($alreadyRead, $contentLength) } else { 0 }
    if ($copyCount -gt 0) {
      $bodyMem.Write($allBytes, $bodyStart, $copyCount)
    }
  }

  while ($bodyMem.Length -lt $contentLength) {
    $remaining = $contentLength - [int]$bodyMem.Length
    $toRead = [Math]::Min($buf.Length, $remaining)
    $read = $Stream.Read($buf, 0, $toRead)
    if ($read -le 0) { break }
    $bodyMem.Write($buf, 0, $read)
  }

  $bodyBytes = $bodyMem.ToArray()
  $bodyText = if ($bodyBytes.Length -gt 0) { [System.Text.Encoding]::UTF8.GetString($bodyBytes) } else { "" }

  $qIdx = $rawTarget.IndexOf('?')
  $rawPath = if ($qIdx -ge 0) { $rawTarget.Substring(0, $qIdx) } else { $rawTarget }
  $rawQuery = if ($qIdx -ge 0) { $rawTarget.Substring($qIdx + 1) } else { "" }

  $decodedPath = [System.Uri]::UnescapeDataString($rawPath)
  $queryParams = Parse-QueryString -Query $rawQuery

  return @{
    Method      = $method
    RawTarget   = $rawTarget
    Path        = $decodedPath
    Query       = $queryParams
    Headers     = $headers
    BodyText    = $bodyText
  }
}

function Send-Response {
  param(
    [System.Net.Sockets.NetworkStream]$Stream,
    [int]$StatusCode = 200,
    [string]$StatusText = "OK",
    [string]$ContentType = "text/plain; charset=utf-8",
    [byte[]]$BodyBytes = $null,
    [hashtable]$ExtraHeaders = $null,
    [switch]$HeadOnly
  )

  if ($null -eq $BodyBytes) { $BodyBytes = [byte[]]@() }

  $sb = New-Object System.Text.StringBuilder
  [void]$sb.Append("HTTP/1.1 $StatusCode $StatusText`r`n")
  if (-not [string]::IsNullOrEmpty($ContentType)) {
    [void]$sb.Append("Content-Type: $ContentType`r`n")
  }
  [void]$sb.Append("Content-Length: $($BodyBytes.Length)`r`n")
  [void]$sb.Append("X-Content-Type-Options: nosniff`r`n")
  if ($null -ne $ExtraHeaders) {
    foreach ($key in $ExtraHeaders.Keys) {
      [void]$sb.Append("${key}: $($ExtraHeaders[$key])`r`n")
    }
  }
  [void]$sb.Append("Connection: close`r`n`r`n")

  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($sb.ToString())
  $Stream.Write($headerBytes, 0, $headerBytes.Length)
  if (-not $HeadOnly -and $BodyBytes.Length -gt 0) {
    $Stream.Write($BodyBytes, 0, $BodyBytes.Length)
  }
}

function Send-Json {
  param(
    [System.Net.Sockets.NetworkStream]$Stream,
    [int]$StatusCode,
    [string]$StatusText,
    $Payload,
    [switch]$HeadOnly
  )
  $json = ConvertTo-Json -InputObject $Payload -Depth 8
  $bytes = $Utf8NoBom.GetBytes($json)
  Send-Response -Stream $Stream -StatusCode $StatusCode -StatusText $StatusText `
    -ContentType "application/json; charset=utf-8" -BodyBytes $bytes `
    -ExtraHeaders @{ "Cache-Control" = "no-store" } -HeadOnly:$HeadOnly
}

function Test-AdminAuthorized {
  param($Request, $Config)
  if (-not $Request.Headers.ContainsKey("X-Admin-Pin")) {
    return $false
  }
  $providedPin = [string]$Request.Headers["X-Admin-Pin"]
  $expectedPin = [string]$Config.adminPin
  return (-not [string]::IsNullOrEmpty($expectedPin) -and $providedPin -ceq $expectedPin)
}

function Test-BlockedStaticPath {
  param([string]$RelPath)
  if ([string]::IsNullOrEmpty($RelPath)) { return $true }

  $normalizedSlashes = $RelPath -replace '\\', '/'
  if ($normalizedSlashes -match '\.\.') { return $true }

  $segments = @($normalizedSlashes.TrimStart('/') -split '/' | Where-Object { -not [string]::IsNullOrEmpty($_) })
  foreach ($seg in $segments) {
    if ($seg.StartsWith('.')) { return $true }
  }

  if ($segments.Count -ge 1 -and $segments[0].Equals("data", [System.StringComparison]::OrdinalIgnoreCase)) {
    return $true
  }
  if ($normalizedSlashes.ToLowerInvariant().EndsWith(".ps1")) {
    return $true
  }
  $blockedRootFiles = @("server.js", "package.json", "package-lock.json", "render.yaml", "readme.md")
  if ($segments.Count -eq 1 -and $blockedRootFiles -contains $segments[0].ToLowerInvariant()) {
    return $true
  }

  return $false
}

function Handle-ApiRequest {
  param($Request, [System.Net.Sockets.NetworkStream]$Stream)

  $method = $Request.Method
  $path = $Request.Path
  if ($path.Length -gt 1) {
    $path = $path.TrimEnd('/')
  }
  $headOnly = ($method -eq "HEAD")

  if ($method -eq "OPTIONS") {
    Send-Response -Stream $Stream -StatusCode 204 -StatusText "No Content" -ContentType "" `
      -ExtraHeaders @{
        "Access-Control-Allow-Origin"  = "*"
        "Access-Control-Allow-Methods" = "GET, POST, PATCH, DELETE, OPTIONS"
        "Access-Control-Allow-Headers" = "Content-Type, X-Admin-Pin"
        "Cache-Control"                = "no-store"
      }
    return
  }

  # GET /api/health
  if ($path -eq "/api/health") {
    if ($method -ne "GET" -and $method -ne "HEAD") {
      Send-Json -Stream $Stream -StatusCode 405 -StatusText "Method Not Allowed" -Payload ([ordered]@{ ok = $false; error = "Method not allowed" })
      return
    }
    Send-Json -Stream $Stream -StatusCode 200 -StatusText "OK" -Payload ([ordered]@{ ok = $true; service = "shri-shyam-backend" }) -HeadOnly:$headOnly
    return
  }

  # POST /api/admin/login
  if ($path -eq "/api/admin/login") {
    if ($method -ne "POST") {
      Send-Json -Stream $Stream -StatusCode 405 -StatusText "Method Not Allowed" -Payload ([ordered]@{ ok = $false; error = "Method not allowed" })
      return
    }
    $bodyObj = $null
    try {
      if ([string]::IsNullOrWhiteSpace($Request.BodyText)) { throw "Empty body" }
      $bodyObj = $Request.BodyText | ConvertFrom-Json
    } catch {
      Send-Json -Stream $Stream -StatusCode 400 -StatusText "Bad Request" -Payload ([ordered]@{ ok = $false; error = "Invalid JSON request body." })
      return
    }

    $cfg = Read-Config
    $pin = if ($null -ne $bodyObj.pin) { [string]$bodyObj.pin } else { "" }
    $expectedPin = [string]$cfg.adminPin
    if (-not [string]::IsNullOrEmpty($expectedPin) -and $pin -ceq $expectedPin) {
      Send-Json -Stream $Stream -StatusCode 200 -StatusText "OK" -Payload ([ordered]@{ ok = $true })
    } else {
      Send-Json -Stream $Stream -StatusCode 401 -StatusText "Unauthorized" -Payload ([ordered]@{ ok = $false; error = "Invalid PIN" })
    }
    return
  }

  # GET /api/bookings/export.csv (Protected)
  if ($path -eq "/api/bookings/export.csv") {
    if ($method -ne "GET" -and $method -ne "HEAD") {
      Send-Json -Stream $Stream -StatusCode 405 -StatusText "Method Not Allowed" -Payload ([ordered]@{ ok = $false; error = "Method not allowed" })
      return
    }
    $cfg = Read-Config
    if (-not (Test-AdminAuthorized -Request $Request -Config $cfg)) {
      Send-Json -Stream $Stream -StatusCode 401 -StatusText "Unauthorized" -Payload ([ordered]@{ ok = $false; error = "Unauthorized" })
      return
    }
    $bookings = Sort-BookingsNewestFirst -Bookings (Read-Bookings)
    $csvText = Convert-BookingsToCsv -Bookings $bookings
    $csvBytes = $Utf8NoBom.GetBytes($csvText)
    Send-Response -Stream $Stream -StatusCode 200 -StatusText "OK" `
      -ContentType "text/csv; charset=utf-8" -BodyBytes $csvBytes `
      -ExtraHeaders @{
        "Content-Disposition" = 'attachment; filename="bookings-export.csv"'
        "Cache-Control"       = "no-store"
      } -HeadOnly:$headOnly
    return
  }

  # /api/bookings (GET protected, POST public)
  if ($path -eq "/api/bookings") {
    if ($method -eq "POST") {
      $bodyObj = $null
      try {
        if ([string]::IsNullOrWhiteSpace($Request.BodyText)) { throw "Empty body" }
        $bodyObj = $Request.BodyText | ConvertFrom-Json
      } catch {
        Send-Json -Stream $Stream -StatusCode 400 -StatusText "Bad Request" -Payload ([ordered]@{ ok = $false; error = "Invalid JSON request body." })
        return
      }

      $name = if ($null -ne $bodyObj.name) { ([string]$bodyObj.name).Trim() } else { "" }
      $phoneDigits = Normalize-IndianPhone -RawPhone ([string]$bodyObj.phone)
      $appliance = if ($null -ne $bodyObj.appliance) { ([string]$bodyObj.appliance).Trim() } else { "" }
      $area = if ($null -ne $bodyObj.area) { ([string]$bodyObj.area).Trim() } else { "" }
      $locationUrl = Sanitize-LocationUrl -RawUrl $bodyObj.locationUrl
      $slot = if ($null -ne $bodyObj.slot) { ([string]$bodyObj.slot).Trim() } else { "" }
      $issue = if ($null -ne $bodyObj.issue) { ([string]$bodyObj.issue).Trim() } else { "" }
      $lang = if ($null -ne $bodyObj.lang -and -not [string]::IsNullOrWhiteSpace([string]$bodyObj.lang)) { ([string]$bodyObj.lang).Trim().ToLowerInvariant() } else { "en" }

      if ($name.Length -lt 2) {
        Send-Json -Stream $Stream -StatusCode 400 -StatusText "Bad Request" -Payload ([ordered]@{ ok = $false; error = "Please enter a valid customer name (at least 2 characters)." })
        return
      }
      if ($phoneDigits -notmatch '^[6-9]\d{9}$') {
        Send-Json -Stream $Stream -StatusCode 400 -StatusText "Bad Request" -Payload ([ordered]@{ ok = $false; error = "Please enter a valid 10-digit Indian mobile number." })
        return
      }
      if ([string]::IsNullOrWhiteSpace($appliance)) {
        Send-Json -Stream $Stream -StatusCode 400 -StatusText "Bad Request" -Payload ([ordered]@{ ok = $false; error = "Please select an appliance or service category." })
        return
      }
      if ($area.Length -lt 3) {
        Send-Json -Stream $Stream -StatusCode 400 -StatusText "Bad Request" -Payload ([ordered]@{ ok = $false; error = "Please enter your area or street address (at least 3 characters)." })
        return
      }

      $allBookings = Read-Bookings
      $refId = New-BookingRefId -ExistingBookings $allBookings
      $now = [DateTime]::UtcNow.ToString("o")

      $booking = [ordered]@{
        id          = $refId
        refId       = $refId
        status      = "pending"
        name        = $name
        phone       = $phoneDigits
        appliance   = $appliance
        area        = $area
        locationUrl = $locationUrl
        slot        = $slot
        issue       = $issue
        lang        = $lang
        notes       = ""
        createdAt   = $now
        updatedAt   = $now
      }

      $updatedList = New-Object System.Collections.Generic.List[object]
      foreach ($existing in @($allBookings)) {
        $updatedList.Add($existing)
      }
      $updatedList.Add($booking)
      Save-Bookings -Bookings $updatedList.ToArray()

      Send-Json -Stream $Stream -StatusCode 201 -StatusText "Created" -Payload ([ordered]@{ ok = $true; booking = $booking })
      return
    }

    if ($method -eq "GET" -or $method -eq "HEAD") {
      $cfg = Read-Config
      if (-not (Test-AdminAuthorized -Request $Request -Config $cfg)) {
        Send-Json -Stream $Stream -StatusCode 401 -StatusText "Unauthorized" -Payload ([ordered]@{ ok = $false; error = "Unauthorized" })
        return
      }

      $allBookings = Read-Bookings
      $counts = Get-BookingCounts -Bookings $allBookings
      $sorted = Sort-BookingsNewestFirst -Bookings $allBookings

      $statusFilter = if ($Request.Query.ContainsKey("status")) { ([string]$Request.Query["status"]).Trim().ToLowerInvariant() } else { "" }
      if (-not [string]::IsNullOrEmpty($statusFilter) -and $statusFilter -ne "all") {
        if ($ValidStatuses -notcontains $statusFilter) {
          Send-Json -Stream $Stream -StatusCode 400 -StatusText "Bad Request" -Payload ([ordered]@{ ok = $false; error = "Invalid status filter." })
          return
        }
        $filtered = @($sorted | Where-Object { ([string]$_.status).ToLowerInvariant() -eq $statusFilter })
      } else {
        $filtered = @($sorted)
      }

      $respPayload = [ordered]@{
        ok       = $true
        bookings = $filtered
        counts   = $counts
      }
      Send-Json -Stream $Stream -StatusCode 200 -StatusText "OK" -Payload $respPayload -HeadOnly:$headOnly
      return
    }

    Send-Json -Stream $Stream -StatusCode 405 -StatusText "Method Not Allowed" -Payload ([ordered]@{ ok = $false; error = "Method not allowed" })
    return
  }

  # PATCH or DELETE /api/bookings/<id> (Protected)
  if ($path -match '^/api/bookings/([^/]+)$') {
    $targetId = $Matches[1].Trim()
    if ($method -ne "PATCH" -and $method -ne "DELETE") {
      Send-Json -Stream $Stream -StatusCode 405 -StatusText "Method Not Allowed" -Payload ([ordered]@{ ok = $false; error = "Method not allowed" })
      return
    }

    $cfg = Read-Config
    if (-not (Test-AdminAuthorized -Request $Request -Config $cfg)) {
      Send-Json -Stream $Stream -StatusCode 401 -StatusText "Unauthorized" -Payload ([ordered]@{ ok = $false; error = "Unauthorized" })
      return
    }

    $allBookings = Read-Bookings
    $matchIndex = -1
    for ($i = 0; $i -lt $allBookings.Count; $i++) {
      $b = $allBookings[$i]
      if (([string]$b.id).Equals($targetId, [System.StringComparison]::OrdinalIgnoreCase) -or
          ([string]$b.refId).Equals($targetId, [System.StringComparison]::OrdinalIgnoreCase)) {
        $matchIndex = $i
        break
      }
    }

    if ($matchIndex -lt 0) {
      Send-Json -Stream $Stream -StatusCode 404 -StatusText "Not Found" -Payload ([ordered]@{ ok = $false; error = "Booking not found" })
      return
    }

    if ($method -eq "DELETE") {
      $remaining = New-Object System.Collections.Generic.List[object]
      for ($i = 0; $i -lt $allBookings.Count; $i++) {
        if ($i -ne $matchIndex) {
          $remaining.Add($allBookings[$i])
        }
      }
      Save-Bookings -Bookings $remaining.ToArray()
      Send-Json -Stream $Stream -StatusCode 200 -StatusText "OK" -Payload ([ordered]@{ ok = $true })
      return
    }

    # PATCH
    $bodyObj = $null
    try {
      if ([string]::IsNullOrWhiteSpace($Request.BodyText)) { throw "Empty body" }
      $bodyObj = $Request.BodyText | ConvertFrom-Json
    } catch {
      Send-Json -Stream $Stream -StatusCode 400 -StatusText "Bad Request" -Payload ([ordered]@{ ok = $false; error = "Invalid JSON request body." })
      return
    }

    $booking = Convert-BookingToOrdered -Item $allBookings[$matchIndex]
    $propNames = @($bodyObj.PSObject.Properties | ForEach-Object { $_.Name })

    if ($propNames -contains "status") {
      $newStatus = ([string]$bodyObj.status).Trim().ToLowerInvariant()
      if ($ValidStatuses -notcontains $newStatus) {
        Send-Json -Stream $Stream -StatusCode 400 -StatusText "Bad Request" -Payload ([ordered]@{ ok = $false; error = "Invalid status. Must be pending, in_progress, completed, or cancelled." })
        return
      }
      $booking.status = $newStatus
    }

    if ($propNames -contains "notes") {
      $booking.notes = if ($null -eq $bodyObj.notes) { "" } else { [string]$bodyObj.notes }
    }

    $booking.updatedAt = [DateTime]::UtcNow.ToString("o")
    $allBookings[$matchIndex] = $booking
    Save-Bookings -Bookings $allBookings

    Send-Json -Stream $Stream -StatusCode 200 -StatusText "OK" -Payload ([ordered]@{ ok = $true; booking = $booking })
    return
  }

  Send-Json -Stream $Stream -StatusCode 404 -StatusText "Not Found" -Payload ([ordered]@{ ok = $false; error = "Endpoint not found" })
}

function Handle-StaticRequest {
  param($Request, [System.Net.Sockets.NetworkStream]$Stream)

  $method = $Request.Method
  if ($method -ne "GET" -and $method -ne "HEAD") {
    Send-Json -Stream $Stream -StatusCode 405 -StatusText "Method Not Allowed" -Payload ([ordered]@{ ok = $false; error = "Method not allowed" })
    return
  }

  $headOnly = ($method -eq "HEAD")
  $relPath = $Request.Path
  if ($relPath -eq "/") { $relPath = "/index.html" }

  if (Test-BlockedStaticPath -RelPath $relPath) {
    $forbidden = $Utf8NoBom.GetBytes("403 Forbidden")
    Send-Response -Stream $Stream -StatusCode 403 -StatusText "Forbidden" `
      -ContentType "text/plain; charset=utf-8" -BodyBytes $forbidden -HeadOnly:$headOnly
    return
  }

  $safeRel = $relPath.TrimStart('/', '\') -replace '/', '\'
  $fullPath = $null
  try {
    $fullPath = [System.IO.Path]::GetFullPath((Join-Path $RootFull $safeRel))
  } catch {
    $bad = $Utf8NoBom.GetBytes("400 Bad Request")
    Send-Response -Stream $Stream -StatusCode 400 -StatusText "Bad Request" `
      -ContentType "text/plain; charset=utf-8" -BodyBytes $bad -HeadOnly:$headOnly
    return
  }

  if (-not $fullPath.StartsWith($RootWithSep, [System.StringComparison]::OrdinalIgnoreCase)) {
    $forbidden = $Utf8NoBom.GetBytes("403 Forbidden")
    Send-Response -Stream $Stream -StatusCode 403 -StatusText "Forbidden" `
      -ContentType "text/plain; charset=utf-8" -BodyBytes $forbidden -HeadOnly:$headOnly
    return
  }

  if ($fullPath.Equals($DataDir, [System.StringComparison]::OrdinalIgnoreCase) -or
      $fullPath.StartsWith($DataDirWithSep, [System.StringComparison]::OrdinalIgnoreCase) -or
      $fullPath.EndsWith(".ps1", [System.StringComparison]::OrdinalIgnoreCase)) {
    $forbidden = $Utf8NoBom.GetBytes("403 Forbidden")
    Send-Response -Stream $Stream -StatusCode 403 -StatusText "Forbidden" `
      -ContentType "text/plain; charset=utf-8" -BodyBytes $forbidden -HeadOnly:$headOnly
    return
  }

  $relativePart = $fullPath.Substring($RootWithSep.Length)
  foreach ($part in ($relativePart -split '[\\/]')) {
    if ($part.StartsWith('.')) {
      $forbidden = $Utf8NoBom.GetBytes("403 Forbidden")
      Send-Response -Stream $Stream -StatusCode 403 -StatusText "Forbidden" `
        -ContentType "text/plain; charset=utf-8" -BodyBytes $forbidden -HeadOnly:$headOnly
      return
    }
  }

  if (Test-Path -LiteralPath $fullPath -PathType Leaf) {
    $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
    $contentType = if ($MimeTypes.ContainsKey($ext)) { $MimeTypes[$ext] } else { "application/octet-stream" }
    $body = [System.IO.File]::ReadAllBytes($fullPath)
    Send-Response -Stream $Stream -StatusCode 200 -StatusText "OK" `
      -ContentType $contentType -BodyBytes $body `
      -ExtraHeaders @{ "Cache-Control" = "no-cache" } -HeadOnly:$headOnly
  } else {
    $notFound = $Utf8NoBom.GetBytes("404 Not Found")
    Send-Response -Stream $Stream -StatusCode 404 -StatusText "Not Found" `
      -ContentType "text/plain; charset=utf-8" -BodyBytes $notFound -HeadOnly:$headOnly
  }
}

Ensure-DataFiles

$Listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
$Listener.Start()
Write-Host "Serving '$RootFull' at http://127.0.0.1:$Port/ (Press Ctrl+C to stop)"

try {
  while ($true) {
    $Client = $Listener.AcceptTcpClient()
    try {
      $Client.ReceiveTimeout = 10000
      $Client.SendTimeout = 10000
      $Stream = $Client.GetStream()

      $req = Read-HttpRequest -Stream $Stream
      if ($null -eq $req) {
        continue
      }
      if ($req.ContainsKey("ErrorCode")) {
        $errBytes = $Utf8NoBom.GetBytes($req.ErrorText)
        Send-Response -Stream $Stream -StatusCode $req.ErrorCode -StatusText $req.ErrorText `
          -ContentType "text/plain; charset=utf-8" -BodyBytes $errBytes
        $Stream.Flush()
        continue
      }

      if ($req.Path -eq "/api" -or $req.Path.StartsWith("/api/")) {
        Handle-ApiRequest -Request $req -Stream $Stream
      } else {
        Handle-StaticRequest -Request $req -Stream $Stream
      }

      $Stream.Flush()
    } catch {
      try {
        if ($null -ne $Stream -and $Stream.CanWrite) {
          Send-Json -Stream $Stream -StatusCode 500 -StatusText "Internal Server Error" `
            -Payload ([ordered]@{ ok = $false; error = "Internal server error" })
          $Stream.Flush()
        }
      } catch {
        # Ignore write failure on broken client socket
      }
    } finally {
      $Client.Close()
    }
  }
} finally {
  $Listener.Stop()
}
