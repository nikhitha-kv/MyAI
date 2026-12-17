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
    $c1 = [System.Drawing.Color]::FromArgb(255, 244, 250, 243)
    $c2 = [System.Drawing.Color]::FromArgb(255, 203, 234, 215)
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $c1, $c2, 48.0)
    $g.FillRectangle($bgBrush, $rect)
    $bgBrush.Dispose()

    # Soft multi-ring luminous sanctuary aura
    $auraOuter = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(65, 255, 255, 255))
    $sOuter = [float]($Size * 0.78)
    $oOuter = [float](($Size - $sOuter) / 2.0)
    $g.FillEllipse($auraOuter, $oOuter, $oOuter, $sOuter, $sOuter)
    $auraOuter.Dispose()

    $auraInner = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(80, 224, 245, 231))
    $sInner = [float]($Size * 0.56)
    $oInner = [float](($Size - $sInner) / 2.0)
    $g.FillEllipse($auraInner, $oInner, $oInner, $sInner, $sInner)
    $auraInner.Dispose()
  } else {
    $g.Clear([System.Drawing.Color]::Transparent)
  }

  if ($Mode -ne 'background') {
    $scale = if ($Mode -eq 'foreground' -or $Mode -eq 'monochrome') { ($Size / 512.0) * 0.68 } else { ($Size / 512.0) * 0.86 }
    $offset = ($Size - (512.0 * $scale)) / 2.0
    $g.TranslateTransform([float]$offset, [float]$offset)
    $g.ScaleTransform([float]$scale, [float]$scale)

    # Upper & Lower wings separated for realistic butterfly depth
    $upperLeft = New-Object System.Drawing.Drawing2D.GraphicsPath
    $upperLeft.AddBezier(254, 248, 218, 152, 118, 108, 86, 166)
    $upperLeft.AddBezier(86, 166, 66, 206, 118, 266, 242, 260)
    $upperLeft.CloseFigure()

    $upperRight = New-Object System.Drawing.Drawing2D.GraphicsPath
    $upperRight.AddBezier(258, 248, 294, 152, 394, 108, 426, 166)
    $upperRight.AddBezier(426, 166, 446, 206, 394, 266, 270, 260)
    $upperRight.CloseFigure()

    $lowerLeft = New-Object System.Drawing.Drawing2D.GraphicsPath
    $lowerLeft.AddBezier(246, 262, 178, 268, 134, 314, 154, 364)
    $lowerLeft.AddBezier(154, 364, 172, 404, 234, 368, 252, 294)
    $lowerLeft.CloseFigure()

    $lowerRight = New-Object System.Drawing.Drawing2D.GraphicsPath
    $lowerRight.AddBezier(266, 262, 334, 268, 378, 314, 358, 364)
    $lowerRight.AddBezier(358, 364, 340, 404, 278, 368, 260, 294)
    $lowerRight.CloseFigure()

    if ($Mode -eq 'monochrome') {
      $monoBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
      $g.FillPath($monoBrush, $upperLeft)
      $g.FillPath($monoBrush, $upperRight)
      $g.FillPath($monoBrush, $lowerLeft)
      $g.FillPath($monoBrush, $lowerRight)
      $g.FillEllipse($monoBrush, 248, 198, 16, 118)
      $sparkPts = [System.Drawing.PointF[]]@(
        (New-Object System.Drawing.PointF(256, 112)),
        (New-Object System.Drawing.PointF(264, 142)),
        (New-Object System.Drawing.PointF(294, 150)),
        (New-Object System.Drawing.PointF(264, 158)),
        (New-Object System.Drawing.PointF(256, 188)),
        (New-Object System.Drawing.PointF(248, 158)),
        (New-Object System.Drawing.PointF(218, 150)),
        (New-Object System.Drawing.PointF(248, 142))
      )
      $g.FillPolygon($monoBrush, $sparkPts)
      $monoBrush.Dispose()
    } else {
      # Lower wings slightly deeper forest-emerald for depth
      $lowLBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        (New-Object System.Drawing.PointF(140, 260)),
        (New-Object System.Drawing.PointF(256, 390)),
        [System.Drawing.Color]::FromArgb(255, 68, 153, 108),
        [System.Drawing.Color]::FromArgb(255, 39, 102, 70)
      )
      $lowRBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        (New-Object System.Drawing.PointF(372, 260)),
        (New-Object System.Drawing.PointF(256, 390)),
        [System.Drawing.Color]::FromArgb(255, 86, 174, 128),
        [System.Drawing.Color]::FromArgb(255, 46, 116, 80)
      )
      $g.FillPath($lowLBrush, $lowerLeft)
      $g.FillPath($lowRBrush, $lowerRight)
      $lowLBrush.Dispose()
      $lowRBrush.Dispose()

      # Upper wings luminous jade-mint gradient
      $upLBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        (New-Object System.Drawing.PointF(86, 130)),
        (New-Object System.Drawing.PointF(252, 264)),
        [System.Drawing.Color]::FromArgb(255, 118, 212, 162),
        [System.Drawing.Color]::FromArgb(255, 56, 136, 94)
      )
      $upRBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        (New-Object System.Drawing.PointF(426, 130)),
        (New-Object System.Drawing.PointF(260, 264)),
        [System.Drawing.Color]::FromArgb(255, 136, 224, 177),
        [System.Drawing.Color]::FromArgb(255, 64, 148, 104)
      )
      $g.FillPath($upLBrush, $upperLeft)
      $g.FillPath($upRBrush, $upperRight)
      $upLBrush.Dispose()
      $upRBrush.Dispose()

      # Delicate translucent wing shimmer & organic venation
      $rimPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(110, 255, 253, 245), 3.0)
      $g.DrawPath($rimPen, $upperLeft)
      $g.DrawPath($rimPen, $upperRight)
      $rimPen.Dispose()

      $veinPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(85, 244, 255, 248), 2.8)
      $veinPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
      $veinPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
      $g.DrawBezier($veinPen, 242, 248, 195, 204, 150, 172, 110, 166)
      $g.DrawBezier($veinPen, 242, 254, 190, 232, 148, 222, 112, 218)
      $g.DrawBezier($veinPen, 270, 248, 317, 204, 362, 172, 402, 166)
      $g.DrawBezier($veinPen, 270, 254, 322, 232, 364, 222, 400, 218)
      $g.DrawBezier($veinPen, 244, 278, 210, 304, 186, 330, 172, 352)
      $g.DrawBezier($veinPen, 268, 278, 302, 304, 326, 330, 340, 352)
      $veinPen.Dispose()

      # Subtle golden wing-spot accents
      $spotBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(130, 248, 220, 138))
      $g.FillEllipse($spotBrush, 118, 172, 16, 16)
      $g.FillEllipse($spotBrush, 378, 172, 16, 16)
      $spotBrush.Dispose()

      # Flowing infinity light ribbon
      $infPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(235, 255, 253, 248), 9.0)
      $infPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
      $infPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
      $infPath = New-Object System.Drawing.Drawing2D.GraphicsPath
      $infPath.AddBezier(184, 256, 184, 224, 226, 224, 256, 256)
      $infPath.AddBezier(256, 256, 286, 288, 328, 288, 328, 256)
      $infPath.AddBezier(328, 256, 328, 224, 286, 224, 256, 256)
      $infPath.AddBezier(256, 256, 226, 288, 184, 288, 184, 256)
      $g.DrawPath($infPen, $infPath)
      $infPen.Dispose()
      $infPath.Dispose()

      # Sculpted butterfly body & head + delicate antennae
      $bodyBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 29, 66, 46))
      $g.FillEllipse($bodyBrush, 249, 206, 14, 110)
      $g.FillEllipse($bodyBrush, 247, 192, 18, 18)
      $antPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 29, 66, 46), 4.5)
      $antPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
      $antPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
      $g.DrawBezier($antPen, 252, 196, 240, 170, 224, 160, 212, 164)
      $g.DrawBezier($antPen, 260, 196, 272, 170, 288, 160, 300, 164)
      $antPen.Dispose()
      $bodyBrush.Dispose()

      # Glowing halo + AI crystal sparkle above
      $haloBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(70, 245, 208, 114))
      $g.FillEllipse($haloBrush, 224, 114, 64, 64)
      $haloBrush.Dispose()

      $sparkBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 242, 198, 92))
      $sparkPts = [System.Drawing.PointF[]]@(
        (New-Object System.Drawing.PointF(256, 112)),
        (New-Object System.Drawing.PointF(263, 139)),
        (New-Object System.Drawing.PointF(290, 146)),
        (New-Object System.Drawing.PointF(263, 153)),
        (New-Object System.Drawing.PointF(256, 180)),
        (New-Object System.Drawing.PointF(249, 153)),
        (New-Object System.Drawing.PointF(222, 146)),
        (New-Object System.Drawing.PointF(249, 139))
      )
      $g.FillPolygon($sparkBrush, $sparkPts)
      $sparkBrush.Dispose()

      $centerDot = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 253, 248))
      $g.FillEllipse($centerDot, 248, 248, 16, 16)
      $centerDot.Dispose()
    }

    $upperLeft.Dispose()
    $upperRight.Dispose()
    $lowerLeft.Dispose()
    $lowerRight.Dispose()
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

Write-Output "Regenerated layered MyAI brand PNG assets."
