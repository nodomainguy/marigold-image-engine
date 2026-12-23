param (
    [string]$svgFile,
    [string]$emfFile
)

Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Xml

[xml]$svg = Get-Content $svgFile

# Get viewBox or width/height
$vb = $svg.svg.viewBox
if ($vb) {
    $parts = $vb.Split(" ")
    $width = [float]$parts[2]
    $height = [float]$parts[3]
} else {
    $width = [float]($svg.svg.width -replace '[^\d\.]', '')
    $height = [float]($svg.svg.height -replace '[^\d\.]', '')
}

$refBmp = New-Object System.Drawing.Bitmap 1, 1
$refG = [System.Drawing.Graphics]::FromImage($refBmp)
$hdc = $refG.GetHdc()

$rect = New-Object System.Drawing.RectangleF 0, 0, $width, $height
$metafile = New-Object System.Drawing.Imaging.Metafile($emfFile, $hdc, $rect, [System.Drawing.Imaging.MetafileFrameUnit]::Pixel, [System.Drawing.Imaging.EmfType]::EmfPlusDual)
$g = [System.Drawing.Graphics]::FromImage($metafile)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

function Parse-Color ($hexStr, $opacity=1.0) {
    if (-not $hexStr -or $hexStr -eq "none") { return $null }
    $hexStr = $hexStr.Trim()
    if ($hexStr.StartsWith("#")) {
        $hexStr = $hexStr.Substring(1)
        if ($hexStr.Length -eq 3) {
            $r = [Convert]::ToInt32($hexStr.Substring(0,1)*2, 16)
            $g = [Convert]::ToInt32($hexStr.Substring(1,1)*2, 16)
            $b = [Convert]::ToInt32($hexStr.Substring(2,1)*2, 16)
        } elseif ($hexStr.Length -eq 6) {
            $r = [Convert]::ToInt32($hexStr.Substring(0,2), 16)
            $g = [Convert]::ToInt32($hexStr.Substring(2,2), 16)
            $b = [Convert]::ToInt32($hexStr.Substring(4,2), 16)
        } else {
            return [System.Drawing.Color]::Black
        }
        $a = [int]([Math]::Round($opacity * 255))
        return [System.Drawing.Color]::FromArgb($a, $r, $g, $b)
    }
    return [System.Drawing.Color]::FromName($hexStr)
}

function Build-Path ($d) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    # Normalize command letters with spaces
    $tokens = [regex]::Matches($d, "([a-zA-Z]|[-+]?[0-9]*\.?[0-9]+(?:[eE][-+]?[0-9]+)?)") | ForEach-Object { $_.Value }
    
    $idx = 0
    $curX = 0.0
    $curY = 0.0
    $startX = 0.0
    $startY = 0.0
    $currentCmd = ""

    while ($idx -lt $tokens.Count) {
        $token = $tokens[$idx]
        if ($token -match "^[a-zA-Z]$") {
            $currentCmd = $token
            $idx++
        }

        switch ($currentCmd) {
            "M" {
                $curX = [float]$tokens[$idx++]
                $curY = [float]$tokens[$idx++]
                $startX = $curX
                $startY = $curY
                $path.StartFigure()
                $currentCmd = "L" # Subsequent coords after M are treated as L
            }
            "m" {
                $curX += [float]$tokens[$idx++]
                $curY += [float]$tokens[$idx++]
                $startX = $curX
                $startY = $curY
                $path.StartFigure()
                $currentCmd = "l"
            }
            "L" {
                $x = [float]$tokens[$idx++]
                $y = [float]$tokens[$idx++]
                $path.AddLine($curX, $curY, $x, $y)
                $curX = $x
                $curY = $y
            }
            "l" {
                $x = $curX + [float]$tokens[$idx++]
                $y = $curY + [float]$tokens[$idx++]
                $path.AddLine($curX, $curY, $x, $y)
                $curX = $x
                $curY = $y
            }
            "H" {
                $x = [float]$tokens[$idx++]
                $path.AddLine($curX, $curY, $x, $curY)
                $curX = $x
            }
            "h" {
                $x = $curX + [float]$tokens[$idx++]
                $path.AddLine($curX, $curY, $x, $curY)
                $curX = $x
            }
            "V" {
                $y = [float]$tokens[$idx++]
                $path.AddLine($curX, $curY, $curX, $y)
                $curY = $y
            }
            "v" {
                $y = $curY + [float]$tokens[$idx++]
                $path.AddLine($curX, $curY, $curX, $y)
                $curY = $y
            }
            "Q" {
                $qx = [float]$tokens[$idx++]
                $qy = [float]$tokens[$idx++]
                $x = [float]$tokens[$idx++]
                $y = [float]$tokens[$idx++]
                # Convert Quadratic Bezier to Cubic
                $c1x = $curX + (2.0 / 3.0) * ($qx - $curX)
                $c1y = $curY + (2.0 / 3.0) * ($qy - $curY)
                $c2x = $x + (2.0 / 3.0) * ($qx - $x)
                $c2y = $y + (2.0 / 3.0) * ($qy - $y)
                $path.AddBezier($curX, $curY, $c1x, $c1y, $c2x, $c2y, $x, $y)
                $curX = $x
                $curY = $y
            }
            "C" {
                $c1x = [float]$tokens[$idx++]
                $c1y = [float]$tokens[$idx++]
                $c2x = [float]$tokens[$idx++]
                $c2y = [float]$tokens[$idx++]
                $x = [float]$tokens[$idx++]
                $y = [float]$tokens[$idx++]
                $path.AddBezier($curX, $curY, $c1x, $c1y, $c2x, $c2y, $x, $y)
                $curX = $x
                $curY = $y
            }
            "z" {
                $path.CloseFigure()
                $curX = $startX
                $curY = $startY
            }
            "Z" {
                $path.CloseFigure()
                $curX = $startX
                $curY = $startY
            }
            default {
                $idx++
            }
        }
    }
    return $path
}

# Select all <path> elements
$nsMgr = New-Object System.Xml.XmlNamespaceManager($svg.NameTable)
$nsMgr.AddNamespace("svg", "http://www.w3.org/2000/svg")
$paths = $svg.SelectNodes("//svg:path", $nsMgr)

foreach ($p in $paths) {
    $d = $p.GetAttribute("d")
    if (-not $d) { continue }

    $style = $p.GetAttribute("style")
    $fillAttr = $p.GetAttribute("fill")
    $strokeAttr = $p.GetAttribute("stroke")
    $strokeWidthAttr = $p.GetAttribute("stroke-width")
    $opacityAttr = $p.GetAttribute("opacity")

    $fill = $null
    $stroke = $null
    $strokeWidth = 1.0
    $opacity = 1.0

    if ($opacityAttr) { $opacity = [float]$opacityAttr }

    if ($style) {
        $props = $style.Split(";")
        foreach ($prop in $props) {
            $kv = $prop.Split(":")
            if ($kv.Length -eq 2) {
                $k = $kv[0].Trim()
                $v = $kv[1].Trim()
                if ($k -eq "fill") { $fill = $v }
                elseif ($k -eq "stroke") { $stroke = $v }
                elseif ($k -eq "stroke-width") { $strokeWidth = [float]($v -replace '[^\d\.]', '') }
                elseif ($k -eq "opacity") { $opacity = [float]$v }
                elseif ($k -eq "fill-opacity") { $fillOpacity = [float]$v }
                elseif ($k -eq "stroke-opacity") { $strokeOpacity = [float]$v }
            }
        }
    }
    if ($fillAttr) { $fill = $fillAttr }
    if ($strokeAttr) { $stroke = $strokeAttr }
    if ($strokeWidthAttr) { $strokeWidth = [float]($strokeWidthAttr -replace '[^\d\.]', '') }

    $fillColor = Parse-Color $fill $opacity
    $strokeColor = Parse-Color $stroke $opacity

    if ($fillColor -or $strokeColor) {
        $gPath = Build-Path $d
        if ($gPath.PointCount -gt 0) {
            if ($fillColor -and $fillColor -ne [System.Drawing.Color]::Empty -and $fill -ne "none") {
                $brush = New-Object System.Drawing.SolidBrush $fillColor
                $g.FillPath($brush, $gPath)
                $brush.Dispose()
            }
            if ($strokeColor -and $strokeColor -ne [System.Drawing.Color]::Empty -and $stroke -ne "none" -and $strokeWidth -gt 0) {
                $pen = New-Object System.Drawing.Pen $strokeColor, $strokeWidth
                $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
                $g.DrawPath($pen, $gPath)
                $pen.Dispose()
            }
        }
        $gPath.Dispose()
    }
}

$g.Dispose()
$metafile.Dispose()
$refG.ReleaseHdc($hdc)
$refG.Dispose()
$refBmp.Dispose()

$outFileItem = Get-Item $emfFile
Write-Output "Successfully generated vector EMF: $emfFile ($($outFileItem.Length) bytes)"

