# MyAI 2.0 — APK Build Script
# Run this script from the project root to build debug and release APKs

Write-Host "🦋 MyAI 2.0 — Building APKs..." -ForegroundColor Cyan
Write-Host ""

# 1. Clean previous builds
Write-Host "1️⃣  Cleaning previous builds..." -ForegroundColor Yellow
Set-Location android
.\gradlew clean
Set-Location ..

# 2. Build Debug APK
Write-Host ""
Write-Host "2️⃣  Building Debug APK (this may take 5-10 minutes)..." -ForegroundColor Yellow
Set-Location android
.\gradlew assembleDebug --stacktrace
$debugSuccess = $LASTEXITCODE -eq 0
Set-Location ..

if ($debugSuccess) {
    Write-Host "✅ Debug APK built successfully!" -ForegroundColor Green
    Copy-Item android/app/build/outputs/apk/debug/app-debug.apk dist/MyAI-debug.apk -Force
    Write-Host "   Location: dist/MyAI-debug.apk" -ForegroundColor Gray
} else {
    Write-Host "❌ Debug build failed. Check the error above." -ForegroundColor Red
    exit 1
}

# 3. Build Release APK
Write-Host ""
Write-Host "3️⃣  Building Release APK (signed)..." -ForegroundColor Yellow
Set-Location android
.\gradlew assembleRelease --stacktrace
$releaseSuccess = $LASTEXITCODE -eq 0
Set-Location ..

if ($releaseSuccess) {
    Write-Host "✅ Release APK built successfully!" -ForegroundColor Green
    Copy-Item android/app/build/outputs/apk/release/app-release.apk dist/MyAI-release.apk -Force
    Write-Host "   Location: dist/MyAI-release.apk" -ForegroundColor Gray
} else {
    Write-Host "❌ Release build failed. Check the error above." -ForegroundColor Red
    exit 1
}

# 4. Summary
Write-Host ""
Write-Host "🎉 Build Complete!" -ForegroundColor Cyan
Write-Host ""
Write-Host "APK Files:" -ForegroundColor White
Get-ChildItem dist/MyAI-*.apk | ForEach-Object {
    $sizeMB = [math]::Round($_.Length / 1MB, 2)
    Write-Host "  📦 $($_.Name) — $sizeMB MB" -ForegroundColor Gray
}

Write-Host ""
Write-Host "Next Steps:" -ForegroundColor White
Write-Host "  1. Install on device: adb install dist/MyAI-release.apk" -ForegroundColor Gray
Write-Host "  2. Open Settings → AI Companion" -ForegroundColor Gray
Write-Host "  3. Enter your OpenRouter key" -ForegroundColor Gray
Write-Host "  4. Test Chat tab with natural language" -ForegroundColor Gray
Write-Host ""
