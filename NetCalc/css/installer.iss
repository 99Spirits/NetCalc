; NetCalc Professional Installer Script

#define MyAppName "NetCalc"
#define MyAppVersion "1.0"
#define MyAppPublisher "99Labs"
#define MyAppExeName "NetCalc.exe"

[Setup]
AppId={{B4A9E7C0-1D4D-4A9A-A5A0-9A5E7A3B1A2C}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\{#MyAppName}
DisableProgramGroupPage=yes
OutputDir=Output
OutputBaseFilename=NetCalc-Setup-v1.0
Compression=lzma
SolidCompression=yes
WizardStyle=modern
; If you get an icon later, uncomment the next line and provide the path
; SetupIconFile=icons\favicon.ico

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
; This tells Inno Setup to grab EVERYTHING from the Nativefier build folder
Source: "C:\Users\99 SPIRITS\NetCalc-win32-x64\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent