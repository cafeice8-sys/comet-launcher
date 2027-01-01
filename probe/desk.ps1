Add-Type -AssemblyName System.Windows.Forms,System.Drawing
$d=$args[0];$flag=Join-Path $args[1] 'joinflag';New-Item -ItemType Directory -Force $d | Out-Null
$t0=Get-Date;$last=-10;$n=0
while($n -lt 260 -and ((Get-Date)-$t0).TotalSeconds -lt 800){ $fast=Test-Path $flag;$t=((Get-Date)-$t0).TotalSeconds
 if($fast -or ($t-$last -ge 5 -and $t -lt 240)){ $last=$t;$n++;try{ $b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds;$m=New-Object System.Drawing.Bitmap $b.Width,$b.Height;$g=[System.Drawing.Graphics]::FromImage($m);$g.CopyFromScreen($b.Location,[System.Drawing.Point]::Empty,$b.Size);$p='a';if($fast){$p='j'};$m.Save("$d\$p$([string]::Format('{0:0000.0}',$t)).png");$g.Dispose();$m.Dispose() }catch{ Write-Host $_ } }
 Start-Sleep -Milliseconds 350 }
