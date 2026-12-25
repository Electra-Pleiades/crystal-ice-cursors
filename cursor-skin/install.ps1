[CmdletBinding()]
param(
  [string]$Destination = (Join-Path $env:LOCALAPPDATA 'CrystalCursorSkin')
)

$ErrorActionPreference = 'Stop'
$sourceCursors = Join-Path $PSScriptRoot 'cursors'
$manifestPath = Join-Path $PSScriptRoot 'cursors-manifest.json'
if (-not (Test-Path -LiteralPath $sourceCursors) -or -not (Test-Path -LiteralPath $manifestPath)) {
  throw 'Cursor pack is incomplete: cursors or manifest missing.'
}

New-Item -ItemType Directory -Path $Destination -Force | Out-Null
$destCursors = Join-Path $Destination 'cursors'
New-Item -ItemType Directory -Path $destCursors -Force | Out-Null
Copy-Item -Path (Join-Path $sourceCursors '*.cur') -Destination $destCursors -Force

# Snapshot the user's current scheme before changing it, so the installed
# rollback script restores this computer's settings (not someone else's).
$destBackup = Join-Path $Destination 'backup'
if (-not (Test-Path -LiteralPath (Join-Path $destBackup 'original-windows-cursors.reg'))) {
  New-Item -ItemType Directory -Path $destBackup -Force | Out-Null
  & reg.exe export 'HKCU\Control Panel\Cursors' (Join-Path $destBackup 'original-windows-cursors.reg') /y | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Unable to back up the current cursor settings.' }
}
if (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'restore-original.ps1')) {
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'restore-original.ps1') -Destination $Destination -Force
}
if (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'restore-original.cmd')) {
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'restore-original.cmd') -Destination $Destination -Force
}

# Standard Windows cursor roles that have a matching crystal icon.
$roles = [ordered]@{
  Arrow       = 'arrow.cur'
  Help        = 'help.cur'
  AppStarting = 'working.cur'
  Wait        = 'busy.cur'
  Crosshair   = 'crosshair.cur'
  IBeam       = 'text.cur'
  No          = 'not-allowed.cur'
  SizeNS      = 'resize-ns.cur'
  SizeWE      = 'resize-we.cur'
  SizeNWSE    = 'diag-nwse.cur'
  SizeNESW    = 'diag-nesw.cur'
  SizeAll     = 'move.cur'
  Hand        = 'hand.cur'
}

$cursorKey = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Control Panel\Cursors', $true)
if ($null -eq $cursorKey) { throw 'Unable to open HKCU\Control Panel\Cursors' }
try {
  foreach ($role in $roles.Keys) {
    $path = Join-Path $destCursors $roles[$role]
    $cursorKey.SetValue($role, $path, [Microsoft.Win32.RegistryValueKind]::String)
  }
  $cursorKey.SetValue('', 'Crystal Ice', [Microsoft.Win32.RegistryValueKind]::String)
} finally {
  $cursorKey.Close()
}

# Register a named scheme in the per-user Schemes list so Mouse Properties can list it.
# The order is the Windows 17-slot order (Arrow ... Person); gaps use the previous system cursors.
$order = @('Arrow','Help','AppStarting','Wait','Crosshair','IBeam','NWPen','No','SizeNS','SizeWE','SizeNWSE','SizeNESW','SizeAll','UpArrow','Hand','Pin','Person')
$fallback = @{
  NWPen   = (Join-Path $env:SystemRoot 'cursors\aero_pen.cur')
  UpArrow = (Join-Path $env:SystemRoot 'cursors\aero_up.cur')
  Pin     = (Join-Path $env:SystemRoot 'cursors\aero_pin.cur')
  Person  = (Join-Path $env:SystemRoot 'cursors\aero_person.cur')
}
$schemeParts = foreach ($slot in $order) {
  if ($roles.Contains($slot)) { Join-Path $destCursors $roles[$slot] } else { $fallback[$slot] }
}
$schemesKey = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey('Control Panel\Cursors\Schemes')
try {
  $schemesKey.SetValue('Crystal Ice', ($schemeParts -join ','), [Microsoft.Win32.RegistryValueKind]::String)
} finally {
  $schemesKey.Close()
}

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class CrystalCursorNative {
  [DllImport("user32.dll", SetLastError = true)]
  public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);
}
'@

if (-not [CrystalCursorNative]::SystemParametersInfo(0x0057, 0, [IntPtr]::Zero, 2)) {
  throw ('SystemParametersInfo(SPI_SETCURSORS) failed: ' + [Runtime.InteropServices.Marshal]::GetLastWin32Error())
}

Write-Host 'Crystal Ice cursor scheme installed.'
Write-Host ("Cursor files: " + $destCursors)
Write-Host ("Mapped roles: " + $roles.Count)
Write-Host ("Rollback script: " + (Join-Path $Destination 'restore-original.ps1'))
