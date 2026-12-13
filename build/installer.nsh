; CTW Launcher: сохраняем игровые данные при удалении и обновлении.
; electron-builder вызывает этот макрос вместо стандартного удаления файлов.
; Папка data (моды, конфиги, .minecraft) остаётся на месте.
!macro customRemoveFiles
  RMDir /r "$INSTDIR\locales"
  RMDir /r "$INSTDIR\resources"

  Delete "$INSTDIR\*.exe"
  Delete "$INSTDIR\*.dll"
  Delete "$INSTDIR\*.pak"
  Delete "$INSTDIR\*.bin"
  Delete "$INSTDIR\*.dat"
  Delete "$INSTDIR\*.json"
  Delete "$INSTDIR\*.txt"
  Delete "$INSTDIR\*.html"
  Delete "$INSTDIR\*.ico"

  ; Удаляем сам каталог только если в нём не осталось пользовательских данных.
  RMDir "$INSTDIR"
!macroend
