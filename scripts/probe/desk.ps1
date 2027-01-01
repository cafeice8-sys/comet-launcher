Add-Type -AssemblyName System.Windows.Forms,System.Drawing
$d=$args[0];New-Item -ItemType Directory -Force $d | Out-Null
for($i=0;$i -lt 46;$i++){ try{ $b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds;$m=New-Object System.Drawing.Bitmap $b.Width,$b.Height;$g=[System.Drawing.Graphics]::FromImage($m);$g.CopyFromScreen($b.Location,[System.Drawing.Point]::Empty,$b.Size);$m.Save("$d\$([string]::Format('{0:000}',$i*4))s.png");$g.Dispose();$m.Dispose() }catch{ Write-Host $_ }; Start-Sleep -Milliseconds 3900 }
