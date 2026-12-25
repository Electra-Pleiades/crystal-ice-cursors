[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$backupReg = Join-Path $PSScriptRoot 'backup\original-windows-cursors.reg'
if (-not (Test-Path -LiteralPath $backupReg)) {
  # Running the .cmd from a cloned repository: use the backup written by
  # install.ps1 into the default per-user install location.
  $backupReg = Join-Path $env:LOCALAPPDATA 'CrystalCursorSkin\backup\original-windows-cursors.reg'
}
$backupJson = Join-Path $PSScriptRoot 'backup\original-cursors.json'
if (-not (Test-Path -LiteralPath $backupReg)) {
  throw 'Original backup missing: backup\original-windows-cursors.reg'
}

& reg.exe import $backupReg | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Registry import failed.' }

# Remove the custom named scheme entry added by install.ps1.
$schemesPath = 'HKCU:\Control Panel\Cursors\Schemes'
if (Test-Path -LiteralPath $schemesPath) {
  $schemes = Get-Item -LiteralPath $schemesPath
  if ($schemes.GetValueNames() -contains 'Crystal Ice') {
    Remove-ItemProperty -LiteralPath $schemesPath -Name 'Crystal Ice'
  }
  $schemes = Get-Item -LiteralPath $schemesPath
  if (@($schemes.GetValueNames()).Count -eq 0 -and @($schemes.GetSubKeyNames()).Count -eq 0) {
    Remove-Item -LiteralPath $schemesPath
  }
}

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class CrystalCursorRestoreNative {
  [DllImport("user32.dll", SetLastError = true)]
  public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);
}
'@

if (-not [CrystalCursorRestoreNative]::SystemParametersInfo(0x0057, 0, [IntPtr]::Zero, 2)) {
  throw ('SystemParametersInfo(SPI_SETCURSORS) failed: ' + [Runtime.InteropServices.Marshal]::GetLastWin32Error())
}

Write-Host 'Original cursor scheme restored.'
