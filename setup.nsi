Unicode True
!include "MUI2.nsh"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\InkTrail"
Name "InkTrail Studio Professional"
!ifdef COMPACT
OutFile "release/InkTrail-12.0.2-Compact-x64.exe"
!else
OutFile "release/InkTrail-12.0.2-Setup-x64.exe"
!endif
InstallDir "$LOCALAPPDATA\Programs\InkTrail"
InstallDirRegKey HKCU "${KEY}" "InstallLocation"
RequestExecutionLevel user
SetCompressor zlib
VIProductVersion "12.0.2.0"
VIAddVersionKey /LANG=1033 "CompanyName" "Omega Offset Printers"
VIAddVersionKey /LANG=1033 "FileDescription" "InkTrail Studio Professional Setup"
VIAddVersionKey /LANG=1033 "ProductName" "InkTrail Studio Professional"
VIAddVersionKey /LANG=1033 "FileVersion" "12.0.2"
VIAddVersionKey /LANG=1033 "ProductVersion" "12.0.2"
VIAddVersionKey /LANG=1033 "Author" "SB Luwang"
VIAddVersionKey /LANG=1033 "LegalCopyright" "Copyright Omega Offset Printers"
!define MUI_ICON "build\InkTrail.ico"
!define MUI_UNICON "build\InkTrail.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "build\wizard.bmp"
!define MUI_WELCOMEPAGE_TITLE "Install InkTrail Studio 12.0 Professional"
!define MUI_WELCOMEPAGE_TEXT "Create whiteboard animations offline on Windows x64.$\r$\n$\r$\nAuthor: SB Luwang$\r$\nPublisher: Omega Offset Printers$\r$\n$\r$\nClose InkTrail before continuing. Setup installs for your Windows account. Use the optional update shortcut to check for new versions."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\InkTrail.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
Function .onInit
 ReadRegStr $0 HKCU "${KEY}" "DisplayVersion"
 StrCmp $0 "12.0.2" 0 done
 IfSilent done
 MessageBox MB_OKCANCEL|MB_ICONQUESTION "Repair InkTrail 12.0 Professional? Setup will reinstall the application files for this edition. Your saved projects and preferences are preserved." IDOK done
 Abort
 done:
FunctionEnd
Section "InkTrail Studio and offline library" Studio
 SectionIn RO
 SetOutPath "$INSTDIR"
 !ifdef COMPACT
 File /r /x weights "build\InkTrail\*.*"
 !else
 File /r "build\InkTrail\*.*"
 !endif
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortCut "$SMPROGRAMS\InkTrail Studio.lnk" "$INSTDIR\InkTrail.exe"
 CreateShortCut "$SMPROGRAMS\InkTrail Offline.lnk" "$INSTDIR\InkTrail.exe" "--offline"
 CreateShortCut "$SMPROGRAMS\InkTrail Safe Mode.lnk" "$INSTDIR\InkTrail.exe" "--safe-mode"
 CreateShortCut "$SMPROGRAMS\InkTrail with updates.lnk" "$INSTDIR\InkTrail.exe" "--allow-updates"
 WriteRegStr HKCU "${KEY}" "DisplayName" "InkTrail Studio Professional"
 WriteRegStr HKCU "${KEY}" "DisplayVersion" "12.0.2"
 WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\InkTrail.exe"
 WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
 WriteRegStr HKCU "${KEY}" "Publisher" "Omega Offset Printers"
 WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Open InkTrail projects in Explorer" Projects
 WriteRegStr HKCU "Software\Classes\InkTrailStudio.Board" "" "InkTrail Studio project"
 WriteRegStr HKCU "Software\Classes\InkTrailStudio.Board\DefaultIcon" "" '"$INSTDIR\InkTrail.exe",0'
 WriteRegStr HKCU "Software\Classes\InkTrailStudio.Board\shell\open\command" "" '"$INSTDIR\InkTrail.exe" "--open-board=%1"'
 WriteRegStr HKCU "Software\Classes\.inktrail\OpenWithProgids" "InkTrailStudio.Board" ""
 ReadRegStr $0 HKCU "Software\Classes\.inktrail" ""
 StrCmp $0 "" 0 +2
 WriteRegStr HKCU "Software\Classes\.inktrail" "" "InkTrailStudio.Board"
 System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd
Section "Desktop shortcut" Desktop
 CreateShortCut "$DESKTOP\InkTrail Studio.lnk" "$INSTDIR\InkTrail.exe"
SectionEnd
!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
 !insertmacro MUI_DESCRIPTION_TEXT ${Studio} "Includes the editor, illustrations, speech recognition and video encoder."
 !insertmacro MUI_DESCRIPTION_TEXT ${Projects} "Register InkTrail in Open with for .inktrail files."
 !insertmacro MUI_DESCRIPTION_TEXT ${Desktop} "Launch InkTrail Studio from your desktop."
!insertmacro MUI_FUNCTION_DESCRIPTION_END
Section "Uninstall"
 Delete "$SMPROGRAMS\InkTrail with updates.lnk"
 Delete "$SMPROGRAMS\InkTrail Offline.lnk"
 Delete "$SMPROGRAMS\InkTrail Safe Mode.lnk"
 Delete "$SMPROGRAMS\InkTrail Studio.lnk"
 Delete "$DESKTOP\InkTrail Studio.lnk"
 ReadRegStr $0 HKCU "Software\Classes\.inktrail" ""
 StrCmp $0 "InkTrailStudio.Board" 0 +2
 DeleteRegValue HKCU "Software\Classes\.inktrail" ""
 DeleteRegValue HKCU "Software\Classes\.inktrail\OpenWithProgids" "InkTrailStudio.Board"
 DeleteRegKey /ifempty HKCU "Software\Classes\.inktrail\OpenWithProgids"
 DeleteRegKey /ifempty HKCU "Software\Classes\.inktrail"
 DeleteRegKey HKCU "Software\Classes\InkTrailStudio.Board"
 System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
 DeleteRegKey HKCU "${KEY}"
 !include "build/remove.nsh"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
SectionEnd
