; ALG PRINT — pastel Windows 11-inspired assisted installer styling.
; Auto-loaded by electron-builder from build/installer.nsh for installer + uninstaller.

!ifndef ALG_PASTEL_INSTALLER_NSH
!define ALG_PASTEL_INSTALLER_NSH

!include WinMessages.nsh
!include LogicLib.nsh

; Soft pastel surface used by MUI's header, navigation and branding areas.
!ifndef MUI_BGCOLOR
  !define MUI_BGCOLOR F7F5FF
!endif
!ifndef MUI_TEXTCOLOR
  !define MUI_TEXTCOLOR 273449
!endif
!ifndef MUI_INSTFILESPAGE_PROGRESSBAR
  !define MUI_INSTFILESPAGE_PROGRESSBAR smooth
!endif
!ifndef MUI_INSTFILESPAGE_COLORS
  !define MUI_INSTFILESPAGE_COLORS "0x273449 0xF5F3FF"
!endif

!ifndef BUILD_UNINSTALLER
  !define MUI_CUSTOMFUNCTION_GUIINIT ALGPastelGuiInit
!else
  !define MUI_CUSTOMFUNCTION_UNGUIINIT un.ALGPastelUnGuiInit
!endif

; electron-builder calls this hook immediately before inserting MUI_PAGE_INSTFILES.
; Supplying the page SHOW callback here styles the real installation/progress page
; without replacing any of electron-builder's wizard pages.
!ifndef BUILD_UNINSTALLER
  !macro customPageAfterChangeDir
    !define MUI_PAGE_CUSTOMFUNCTION_SHOW ALGPastelInstFilesShow
  !macroend
!endif

!macro ALG_PASTEL_STYLE_OUTER
  ; Soft off-white window surface.
  SetCtlColors $HWNDPARENT 0x273449 0xF8FAFF

  ; Navigation buttons: pastel blue / lavender / rose with native rounded metrics.
  GetDlgItem $0 $HWNDPARENT 1
  SetCtlColors $0 0x1E3A8A 0xBAE6FD
  GetDlgItem $0 $HWNDPARENT 3
  SetCtlColors $0 0x4C1D95 0xEDE9FE
  GetDlgItem $0 $HWNDPARENT 2
  SetCtlColors $0 0x9F1239 0xFFE4E6

  ; Branding strip uses the same pastel palette rather than classic grey.
  GetDlgItem $0 $HWNDPARENT 1028
  SetCtlColors $0 0x64748B 0xF1EDFF
  GetDlgItem $0 $HWNDPARENT 1256
  SetCtlColors $0 0x64748B 0xF1EDFF
!macroend

!macro ALG_PASTEL_STYLE_CHILDREN PARENT
  Push $0
  Push $1
  Push $2

  StrCpy $2 ${PARENT}

  ; Keep static labels transparent so no white blocks appear on the pastel page.
  FindWindow $1 $2 "" "Static"
  ${While} $1 <> 0
    SetCtlColors $1 0x334155 transparent
    FindWindow $1 $2 "" "Static" $1
  ${EndWhile}

  ; Pastel page buttons (Browse, Show details, etc.).
  FindWindow $1 $2 "" "Button"
  ${While} $1 <> 0
    SetCtlColors $1 0x1E3A8A 0xDBEAFE
    FindWindow $1 $2 "" "Button" $1
  ${EndWhile}

  ; Inputs and license/log surfaces remain white for readable Arabic text.
  FindWindow $1 $2 "" "Edit"
  ${While} $1 <> 0
    SetCtlColors $1 0x1E293B 0xFFFFFF
    FindWindow $1 $2 "" "Edit" $1
  ${EndWhile}

  FindWindow $1 $2 "" "RichEdit20W"
  ${While} $1 <> 0
    SetCtlColors $1 0x1E293B 0xFFFFFF
    FindWindow $1 $2 "" "RichEdit20W" $1
  ${EndWhile}

  FindWindow $1 $2 "" "RichEdit20A"
  ${While} $1 <> 0
    SetCtlColors $1 0x1E293B 0xFFFFFF
    FindWindow $1 $2 "" "RichEdit20A" $1
  ${EndWhile}

  ; Smooth pastel loading progress bar on the installation page.
  FindWindow $1 $2 "" "msctls_progress32"
  ${While} $1 <> 0
    SendMessage $1 0x0409 0 0xC4B5FD ; PBM_SETBARCOLOR — soft violet
    SendMessage $1 0x2001 0 0xEDE9FE ; PBM_SETBKCOLOR — pale lavender
    FindWindow $1 $2 "" "msctls_progress32" $1
  ${EndWhile}

  Pop $2
  Pop $1
  Pop $0
!macroend

!ifndef BUILD_UNINSTALLER
Function ALGPastelGuiInit
  !insertmacro ALG_PASTEL_STYLE_OUTER
FunctionEnd
!endif

!ifdef BUILD_UNINSTALLER
Function un.ALGPastelUnGuiInit
  !insertmacro ALG_PASTEL_STYLE_OUTER
FunctionEnd
!endif

!ifndef BUILD_UNINSTALLER
Function ALGPastelInstFilesShow
  !insertmacro ALG_PASTEL_STYLE_OUTER

  ; MUI creates a child #32770 dialog for the installation page.
  FindWindow $2 "#32770" "" $HWNDPARENT
  ${If} $2 <> 0
    SetCtlColors $2 0x273449 0xF8FAFF
    !insertmacro ALG_PASTEL_STYLE_CHILDREN $2
  ${EndIf}

  !insertmacro ALG_PASTEL_STYLE_CHILDREN $HWNDPARENT
FunctionEnd
!endif

!endif