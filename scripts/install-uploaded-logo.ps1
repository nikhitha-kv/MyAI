Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\admin\.gemini\antigravity-cli\brain\8f2d436b-898b-450f-94c8-2aa59a2fc84e\.user_uploaded\uploaded_media_1797562953449.png"
$imgDir = "E:\myapps\MyAI\assets\images"
New-Item -ItemType Directory -Force -Path $imgDir | Out-Null

$src = New-Object System.Drawing.Bitmap($srcPath)

function Save-SquircleLogo {
  param([int]$Size, [string]$OutPath, [double]$InsetRatio, [bool]$FillDarkBg)

  $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

  if ($FillDarkBg) {
    $rectBg = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
      $rectBg,
      [System.Drawing.Color]::FromArgb(255, 6, 30, 27),
      [System.Drawing.Color]::FromArgb(255, 13, 55, 48),
      45.0
    )
    $g.FillRectangle($bgBrush, $rectBg)
    $bgBrush.Dispose()
  } else {
    $g.Clear([System.Drawing.Color]::Transparent)
  }

  $drawSize = [float]($Size * $InsetRatio)
  $offset = [float](($Size - $drawSize) / 2.0)

  # Crop slightly inside the outer white border (5% margin on 1254px source) and clip with smooth squircle/circle
  $clipPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  $r = [float]($drawSize * 0.24)
  $d = $r * 2.0
  $x = $offset
  $y = $offset
  $w = $drawSize
  $h = $drawSize
  $clipPath.AddArc($x, $y, $d, $d, 180, 90)
  $clipPath.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $clipPath.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $clipPath.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $clipPath.CloseFigure()

  $g.SetClip($clipPath)
  $cropMargin = [int]($src.Width * 0.036)
  $srcRect = New-Object System.Drawing.Rectangle($cropMargin, $cropMargin, ($src.Width - 2 * $cropMargin), ($src.Height - 2 * $cropMargin))
  $destRect = New-Object System.Drawing.RectangleF($x, $y, $w, $h)
  $g.DrawImage($src, $destRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
  $g.ResetClip()

  $clipPath.Dispose()
  $g.Dispose()
  $bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

function Save-AdaptiveBackground {
  param([int]$Size, [string]$OutPath)
  $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $rect = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)
  $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $rect,
    [System.Drawing.Color]::FromArgb(255, 6, 30, 27),
    [System.Drawing.Color]::FromArgb(255, 14, 58, 50),
    45.0
  )
  $g.FillRectangle($bgBrush, $rect)
  $bgBrush.Dispose()
  $g.Dispose()
  $bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

Save-SquircleLogo -Size 1024 -OutPath "$imgDir\myai-logo.png" -InsetRatio 0.96 -FillDarkBg $false
Save-SquircleLogo -Size 1024 -OutPath "$imgDir\icon.png" -InsetRatio 0.94 -FillDarkBg $true
Save-SquircleLogo -Size 1024 -OutPath "$imgDir\android-icon-foreground.png" -InsetRatio 0.72 -FillDarkBg $false
Save-AdaptiveBackground -Size 1024 -OutPath "$imgDir\android-icon-background.png"
Save-SquircleLogo -Size 512 -OutPath "$imgDir\splash-icon.png" -InsetRatio 0.94 -FillDarkBg $false
Save-SquircleLogo -Size 64 -OutPath "$imgDir\favicon.png" -InsetRatio 0.96 -FillDarkBg $false

$src.Dispose()
Write-Output "Installed uploaded MyAI logo assets."
