Add-Type -AssemblyName System.Drawing

function New-MyAIBitmap {
  param(
    [int]$Size,
    [string]$OutputPath,
    [ValidateSet('full', 'foreground', 'background', 'monochrome', 'splash')]
    [string]$Mode
  )

  $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

  if ($Mode -eq 'full' -or $Mode -eq 'background') {
    $rect = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)
    $c1 = [System.Drawing.Color]::FromArgb(255, 238, 248, 240)
    $c2 = [System.Drawing.Color]::FromArgb(255, 210, 236, 220)
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $c1, $c2, 45.0)
    $g.FillRectangle($bgBrush, $rect)
    $bgBrush.Dispose()

    # Soft subtle botanical glow circle
    $glowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(55, 255, 255, 255))
    $glowSize = [float]($Size * 0.72)
    $glowOffset = [float](($Size - $glowSize) / 2.0)
    $g.FillEllipse($glowBrush, $glowOffset, $glowOffset, $glowSize, $glowSize)
    $glowBrush.Dispose()
  } else {
    $g.Clear([System.Drawing.Color]::Transparent)
  }

  if ($Mode -ne 'background') {
    # Scale from 512x512 virtual canvas; adaptive foreground uses ~66% safe zone
    $scale = if ($Mode -eq 'foreground' -or $Mode -eq 'monochrome') { ($Size / 512.0) * 0.70 } else { ($Size / 512.0) * 0.88 }
    $offset = ($Size - (512.0 * $scale)) / 2.0
    $g.TranslateTransform([float]$offset, [float]$offset)
    $g.ScaleTransform([float]$scale, [float]$scale)

    $leftPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $leftPath.AddBezier(254, 252, 210, 155, 112, 118, 98, 176)
    $leftPath.AddBezier(98, 176, 86, 226, 144, 268, 236, 266)
    $leftPath.AddBezier(236, 266, 200, 284, 148, 310, 158, 354)
    $leftPath.AddBezier(158, 354, 168, 394, 226, 368, 254, 294)
    $leftPath.CloseFigure()

    $rightPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $rightPath.AddBezier(258, 252, 302, 155, 400, 118, 414, 176)
    $rightPath.AddBezier(414, 176, 426, 226, 368, 268, 276, 266)
    $rightPath.AddBezier(276, 266, 312, 284, 364, 310, 354, 354)
    $rightPath.AddBezier(354, 354, 344, 394, 286, 368, 258, 294)
    $rightPath.CloseFigure()

    if ($Mode -eq 'monochrome') {
      $monoBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
      $g.FillPath($monoBrush, $leftPath)
      $g.FillPath($monoBrush, $rightPath)

      $bodyPath = New-Object System.Drawing.Drawing2D.GraphicsPath
      $bodyPath.AddEllipse(248, 198, 16, 120)
      $g.FillPath($monoBrush, $bodyPath)
      $bodyPath.Dispose()

      $sparkPts = [System.Drawing.PointF[]]@(
        (New-Object System.Drawing.PointF(256, 116)),
        (New-Object System.Drawing.PointF(264, 144)),
        (New-Object System.Drawing.PointF(292, 152)),
        (New-Object System.Drawing.PointF(264, 160)),
        (New-Object System.Drawing.PointF(256, 188)),
        (New-Object System.Drawing.PointF(248, 160)),
        (New-Object System.Drawing.PointF(220, 152)),
        (New-Object System.Drawing.PointF(248, 144))
      )
      $g.FillPolygon($monoBrush, $sparkPts)
      $monoBrush.Dispose()
    } else {
      $leftBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        (New-Object System.Drawing.PointF(100, 140)),
        (New-Object System.Drawing.PointF(256, 360)),
        [System.Drawing.Color]::FromArgb(255, 93, 179, 130),
        [System.Drawing.Color]::FromArgb(255, 54, 124, 86)
      )
      $rightBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        (New-Object System.Drawing.PointF(412, 140)),
        (New-Object System.Drawing.PointF(256, 360)),
        [System.Drawing.Color]::FromArgb(255, 122, 208, 161),
        [System.Drawing.Color]::FromArgb(255, 69, 147, 105)
      )
      $g.FillPath($leftBrush, $leftPath)
      $g.FillPath($rightBrush, $rightPath)
      $leftBrush.Dispose()
      $rightBrush.Dispose()

      # Infinity flowing ribbon
      $infPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(230, 255, 253, 248), 10.0)
      $infPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
      $infPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
      $infPath = New-Object System.Drawing.Drawing2D.GraphicsPath
      $infPath.AddBezier(180, 256, 180, 224, 224, 224, 256, 256)
      $infPath.AddBezier(256, 256, 288, 288, 332, 288, 332, 256)
      $infPath.AddBezier(332, 256, 332, 224, 288, 224, 256, 256)
      $infPath.AddBezier(256, 256, 224, 288, 180, 288, 180, 256)
      $g.DrawPath($infPen, $infPath)
      $infPen.Dispose()
      $infPath.Dispose()

      # Body & antennae
      $bodyBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 35, 79, 55))
      $g.FillEllipse($bodyBrush, 248, 198, 16, 118)
      $antPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 35, 79, 55), 5.0)
      $antPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
      $antPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
      $g.DrawBezier($antPen, 252, 202, 242, 178, 228, 168, 216, 168)
      $g.DrawBezier($antPen, 260, 202, 270, 178, 284, 168, 296, 168)
      $antPen.Dispose()
      $bodyBrush.Dispose()

      # Central glowing AI sparkle
      $sparkBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 238, 196, 100))
      $sparkPts = [System.Drawing.PointF[]]@(
        (New-Object System.Drawing.PointF(256, 120)),
        (New-Object System.Drawing.PointF(263, 145)),
        (New-Object System.Drawing.PointF(288, 152)),
        (New-Object System.Drawing.PointF(263, 159)),
        (New-Object System.Drawing.PointF(256, 184)),
        (New-Object System.Drawing.PointF(249, 159)),
        (New-Object System.Drawing.PointF(224, 152)),
        (New-Object System.Drawing.PointF(249, 145))
      )
      $g.FillPolygon($sparkBrush, $sparkPts)
      $sparkBrush.Dispose()

      $centerDot = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 253, 248))
      $g.FillEllipse($centerDot, 247, 247, 18, 18)
      $centerDot.Dispose()
    }

    $leftPath.Dispose()
    $rightPath.Dispose()
  }

  $g.Dispose()
  $bmp.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

$imgDir = "E:\myapps\MyAI\assets\images"
New-Item -ItemType Directory -Force -Path $imgDir | Out-Null

New-MyAIBitmap -Size 1024 -OutputPath "$imgDir\icon.png" -Mode 'full'
New-MyAIBitmap -Size 1024 -OutputPath "$imgDir\android-icon-foreground.png" -Mode 'foreground'
New-MyAIBitmap -Size 1024 -OutputPath "$imgDir\android-icon-background.png" -Mode 'background'
New-MyAIBitmap -Size 1024 -OutputPath "$imgDir\android-icon-monochrome.png" -Mode 'monochrome'
New-MyAIBitmap -Size 512 -OutputPath "$imgDir\splash-icon.png" -Mode 'splash'
New-MyAIBitmap -Size 96 -OutputPath "$imgDir\notification-icon.png" -Mode 'monochrome'
New-MyAIBitmap -Size 64 -OutputPath "$imgDir\favicon.png" -Mode 'full'

Write-Output "Generated all MyAI brand PNG assets."
