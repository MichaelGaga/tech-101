; Windows installer for Tech 101, built with Inno Setup 6.
; GitHub builds it on every push (see .github/workflows/build.yml).

#ifndef AppVersion
  #define AppVersion "0.1.0"
#endif

[Setup]
AppId={{A1858A5E-ACF6-497D-8060-9366D057FB51}
AppName=Tech 101
AppVersion={#AppVersion}
AppVerName=Tech 101 {#AppVersion}
AppPublisher=Mike's Modding Workshop
DefaultDirName={autopf}\Tech 101
DefaultGroupName=Tech 101
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
OutputDir=..\dist
OutputBaseFilename=Tech101-Setup
SetupIconFile=..\assets\icon.ico
UninstallDisplayIcon={app}\Tech101.exe
UninstallDisplayName=Tech 101
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes
RestartApplications=no

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Put a Tech 101 icon on the desktop"; GroupDescription: "Shortcuts:"

[Files]
Source: "..\dist\Tech101\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "installed.txt"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{autoprograms}\Tech 101"; Filename: "{app}\Tech101.exe"
Name: "{autodesktop}\Tech 101"; Filename: "{app}\Tech101.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\Tech101.exe"; Description: "Open Tech 101 now"; Flags: nowait postinstall skipifsilent
