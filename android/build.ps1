$ErrorActionPreference = 'Stop'

function Invoke-AndroidTool($Path, $Arguments) {
    & $Path @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Android build command failed: $Path ($LASTEXITCODE)" }
}

$sdk = Split-Path (Split-Path (Get-Command adb).Source)
$tools = Join-Path $sdk 'build-tools/36.1.0'
$android = Join-Path $sdk 'platforms/android-35/android.jar'
$jdk = 'C:/Program Files/Android/Android Studio/jbr'
$env:JAVA_HOME = $jdk
$dist = Join-Path $PSScriptRoot '../web/dist'
$build = Join-Path $PSScriptRoot 'build'
$drawables = Join-Path $build 'res/drawable-nodpi'
$classes = Join-Path $build 'classes'
$dex = Join-Path $build 'dex'
$apk = Join-Path $build 'OstavDesk-Android.apk'
New-Item -ItemType Directory -Force -Path $drawables,$classes,$dex | Out-Null
$html = [IO.File]::ReadAllText((Join-Path $dist 'index.html'))
$html = $html.Replace('<html lang="pl">', '<html lang="pl" data-preview>')
$html = [regex]::Replace($html, '(?m)^\s*<link rel="(?:icon|apple-touch-icon|manifest)"[^>]+>\s*', "`n")
$html = $html.Replace('<link rel="stylesheet" href="./style.css">', '<style>' + [IO.File]::ReadAllText((Join-Path $dist 'style.css')) + '</style>')
foreach ($script in 'domain.js','app.js') {
    $html = $html.Replace('<script defer src="./' + $script + '"></script>', '')
    $html = $html.Replace('</body>', '<script>' + [IO.File]::ReadAllText((Join-Path $dist $script)) + '</script></body>')
}
$htmlBytes = [Text.Encoding]::UTF8.GetBytes($html)
$encoded = [Convert]::ToBase64String($htmlBytes)
$javaSource = Join-Path $build 'EmbeddedPage.java'
$source = [System.Collections.Generic.List[string]]::new()
$source.Add('package com.ostavcorp.ostavdesk;')
$source.Add('final class EmbeddedPage {')
$source.Add('    static String html() {')
$source.Add('        StringBuilder data = new StringBuilder();')
for ($offset = 0; $offset -lt $encoded.Length; $offset += 8000) {
    $chunk = $encoded.Substring($offset, [Math]::Min(8000, $encoded.Length - $offset))
    $source.Add('        data.append("' + $chunk + '");')
}
$source.Add('        return new String(android.util.Base64.decode(data.toString(), android.util.Base64.DEFAULT), java.nio.charset.StandardCharsets.UTF_8);')
$source.Add('    }')
$source.Add('}')
[IO.File]::WriteAllLines($javaSource, $source)
Copy-Item -LiteralPath (Join-Path $dist 'icon-192.png') -Destination (Join-Path $drawables 'app_icon.png')

$aapt2 = Join-Path $tools 'aapt2.exe'
$compiled = Join-Path $build 'compiled.zip'
$unsigned = Join-Path $build 'unsigned.apk'
$aligned = Join-Path $build 'aligned.apk'
$key = Join-Path $PSScriptRoot 'demo-signing.p12'
Invoke-AndroidTool $aapt2 @('compile','--dir',(Join-Path $build 'res'),'-o',$compiled)
Invoke-AndroidTool $aapt2 @('link','-o',$unsigned,'-I',$android,'--manifest',(Join-Path $PSScriptRoot 'AndroidManifest.xml'),$compiled)
Invoke-AndroidTool (Join-Path $jdk 'bin/javac.exe') @('-encoding','UTF-8','--release','8','-classpath',$android,'-d',$classes,(Join-Path $PSScriptRoot 'MainActivity.java'),$javaSource)
[string[]]$classFiles = (Get-ChildItem -LiteralPath $classes -Recurse -Filter '*.class').FullName
Invoke-AndroidTool (Join-Path $tools 'd8.bat') (@('--lib',$android,'--min-api','26','--output',$dex) + $classFiles)

Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::Open($unsigned,[IO.Compression.ZipArchiveMode]::Update)
try { [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Join-Path $dex 'classes.dex'),'classes.dex') | Out-Null }
finally { $zip.Dispose() }

Invoke-AndroidTool (Join-Path $tools 'zipalign.exe') @('-f','-P','16','4',$unsigned,$aligned)
if (-not (Test-Path -LiteralPath $key)) {
    Invoke-AndroidTool (Join-Path $jdk 'bin/keytool.exe') @('-genkeypair','-keystore',$key,'-storetype','PKCS12','-storepass','android','-keypass','android','-alias','ostavdesk','-dname','CN=OstavDesk Demo','-keyalg','RSA','-keysize','2048','-validity','10000')
}
$signer = Join-Path $tools 'apksigner.bat'
Invoke-AndroidTool $signer @('sign','--ks',$key,'--ks-key-alias','ostavdesk','--ks-pass','pass:android','--key-pass','pass:android','--v4-signing-enabled','false','--out',$apk,$aligned)
Invoke-AndroidTool $signer @('verify','--verbose',$apk)
Invoke-AndroidTool $aapt2 @('dump','badging',$apk)
