; =========================================================================
; Quincaillerie Pro Desktop — Inno Setup Installer Script
; EL GOLEA DEV — Offline-First Commercial POS & ERP
; =========================================================================
#define MyAppName "Quincaillerie Pro"
#define MyAppVersion "1.0.3"
#define MyAppPublisher "EL GOLEA DEV"
#define MyAppExeName "QuincailleriePro.exe"

[Setup]
AppId={{E8A214C9-9A2E-4F21-BD34-202611071000}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\{#MyAppName}
DefaultGroupName={#MyAppName}
AllowNoIcons=yes
OutputDir=..\dist\installer
OutputBaseFilename=QuincailleriePro-Setup-1.0.3
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
ArchitecturesInstallIn64BitMode=x64compatible
UninstallDisplayIcon={app}\{#MyAppExeName}
PrivilegesRequired=admin

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "..\build\stage\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{sys}\netsh.exe"; Parameters: "advfirewall firewall add rule name=""QuincailleriePro LAN Server"" dir=in action=allow protocol=TCP localport=8080 profile=private"; Flags: runhidden; StatusMsg: "Configuring Windows Firewall for LAN Android Sync..."
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "{sys}\netsh.exe"; Parameters: "advfirewall firewall delete rule name=""QuincailleriePro LAN Server"""; Flags: runhidden
