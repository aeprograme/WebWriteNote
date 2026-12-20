import * as monaco from 'monaco-editor'
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker'
import { useEffect, useRef, useState } from 'react'
import MenuBar from './components/MenuBar.jsx'
import Toolbar from './components/Toolbar.jsx'
import TabBar from './components/TabBar.jsx'
import StatusBar from './components/StatusBar.jsx'
import { ConfirmCloseDialog, SaveAsDialog } from './components/Dialogs.jsx'
import {
  getExtensionForLanguage,
  getFileExtension,
  getLanguageForFileName,
  getLanguageLabel,
  getLanguages,
  withLanguageExtension,
} from './lib/languages.js'
import { downloadTextFile, sanitizeFileName } from './lib/files.js'

self.MonacoEnvironment = {
  getWorker() {
    return new EditorWorker()
  },
}

const SETTINGS_KEY = 'webwritenote-settings'

function loadSettings() {
  const defaults = {
    theme: window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
    fontSize: 14,
    wordWrap: false,
    minimap: true,
    statusBar: true,
    renderWhitespace: 'none',
    lineNumbers: true,
  }
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')
    return {
      theme: saved.theme === 'dark' || saved.theme === 'light' ? saved.theme : defaults.theme,
      fontSize:
        typeof saved.fontSize === 'number' && saved.fontSize >= 8 && saved.fontSize <= 32
          ? saved.fontSize
          : defaults.fontSize,
      wordWrap: Boolean(saved.wordWrap),
      minimap: saved.minimap !== undefined ? Boolean(saved.minimap) : defaults.minimap,
      statusBar: saved.statusBar !== undefined ? Boolean(saved.statusBar) : defaults.statusBar,
      renderWhitespace: saved.renderWhitespace === 'all' ? 'all' : 'none',
      lineNumbers: saved.lineNumbers !== undefined ? Boolean(saved.lineNumbers) : defaults.lineNumbers,
    }
  } catch {
    return defaults
  }
}

export default function App() {
  const containerRef = useRef(null)
  const editorRef = useRef(null)
  const modelsRef = useRef(new Map())
  const fileInputRef = useRef(null)
  const idCounterRef = useRef(1)
  const untitledCounterRef = useRef(1)
  const dragCounterRef = useRef(0)
  const actionsRef = useRef(null)

  const [settings, setSettings] = useState(loadSettings)
  const [tabs, setTabs] = useState([
    {
      id: 'tab-1',
      name: 'untitled-1',
      fileName: null,
      language: 'plaintext',
      content: '',
      savedContent: '',
    },
  ])
  const [activeId, setActiveId] = useState('tab-1')
  const [cursor, setCursor] = useState({ line: 1, column: 1 })
  const [saveDialog, setSaveDialog] = useState(null)
  const [closeRequest, setCloseRequest] = useState(null)
  const [dragging, setDragging] = useState(false)

  const tabsRef = useRef(tabs)
  const activeIdRef = useRef(activeId)
  const settingsRef = useRef(settings)
  useEffect(() => {
    tabsRef.current = tabs
  }, [tabs])
  useEffect(() => {
    activeIdRef.current = activeId
  }, [activeId])
  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  const activeTab = tabs.find((tab) => tab.id === activeId) || tabs[0]
  const languages = getLanguages().list

  function nextTabId() {
    idCounterRef.current += 1
    return `tab-${idCounterRef.current}`
  }

  function makeUntitledTab() {
    untitledCounterRef.current += 1
    return {
      id: nextTabId(),
      name: `untitled-${untitledCounterRef.current}`,
      fileName: null,
      language: 'plaintext',
      content: '',
      savedContent: '',
    }
  }

  function getOrCreateModel(tab) {
    let model = modelsRef.current.get(tab.id)
    if (!model) {
      model = monaco.editor.createModel(
        tab.content,
        tab.language,
        monaco.Uri.parse(`wwn:///${tab.id}`),
      )
      modelsRef.current.set(tab.id, model)
    }
    return model
  }

  function getContent(tab) {
    return modelsRef.current.get(tab.id)?.getValue() ?? tab.content
  }

  function isDirty(tab) {
    return getContent(tab) !== tab.savedContent
  }

  function persistDownload(tab, finalName, finalLanguage) {
    const content = getContent(tab)
    downloadTextFile(content, finalName)
    const language = finalLanguage || tab.language
    if (language !== tab.language) {
      const model = modelsRef.current.get(tab.id)
      if (model) monaco.editor.setModelLanguage(model, language)
    }
    setTabs((prev) =>
      prev.map((entry) =>
        entry.id === tab.id
          ? { ...entry, name: finalName, fileName: finalName, savedContent: content, language, content }
          : entry,
      ),
    )
  }

  function executeClose(ids) {
    const currentTabs = tabsRef.current
    const remaining = currentTabs.filter((tab) => !ids.includes(tab.id))
    let targetTab
    if (remaining.length === 0) {
      targetTab = makeUntitledTab()
    } else if (!ids.includes(activeIdRef.current)) {
      targetTab = remaining.find((tab) => tab.id === activeIdRef.current) || remaining[0]
    } else {
      const activeIndex = currentTabs.findIndex((tab) => tab.id === activeIdRef.current)
      targetTab =
        remaining.find((tab) => currentTabs.findIndex((entry) => entry.id === tab.id) > activeIndex) ||
        remaining[remaining.length - 1]
    }

    const editor = editorRef.current
    if (editor) {
      const targetModel = getOrCreateModel(targetTab)
      if (editor.getModel() === modelsRef.current.get(activeIdRef.current) || ids.includes(activeIdRef.current)) {
        editor.setModel(targetModel)
      }
    }
    for (const id of ids) {
      modelsRef.current.get(id)?.dispose()
      modelsRef.current.delete(id)
    }
    setTabs(remaining.length > 0 ? remaining : [targetTab])
    setActiveId(targetTab.id)
    setCursor({ line: 1, column: 1 })
  }

  function requestClose(ids) {
    if (ids.length === 0) return
    const dirtyIds = ids.filter((id) => {
      const tab = tabsRef.current.find((entry) => entry.id === id)
      return tab ? isDirty(tab) : false
    })
    if (dirtyIds.length === 0) {
      executeClose(ids)
    } else {
      setCloseRequest({ ids, dirtyIds })
    }
  }

  async function addFiles(fileList) {
    const created = []
    let lastExistingId = null
    for (const file of fileList) {
      const existing =
        tabsRef.current.find((tab) => tab.fileName === file.name) ||
        created.find((tab) => tab.fileName === file.name)
      if (existing) {
        lastExistingId = existing.id
        continue
      }
      let text
      try {
        text = await file.text()
      } catch {
        continue
      }
      created.push({
        id: nextTabId(),
        name: file.name,
        fileName: file.name,
        language: getLanguageForFileName(file.name),
        content: text,
        savedContent: text,
      })
    }
    if (created.length > 0) {
      setTabs((prev) => [...prev, ...created])
      setActiveId(created[created.length - 1].id)
    } else if (lastExistingId) {
      setActiveId(lastExistingId)
    }
  }

  function saveTabById(tabId) {
    const tab = tabsRef.current.find((entry) => entry.id === tabId)
    if (!tab) return
    if (!tab.fileName) {
      setSaveDialog({ tabId, mode: 'save', saveAllQueue: null, closeAfterIds: null })
    } else {
      persistDownload(tab, tab.fileName)
    }
  }

  function saveAll() {
    const untitledDirtyIds = []
    for (const tab of tabsRef.current) {
      if (tab.fileName) {
        persistDownload(tab, tab.fileName)
      } else if (isDirty(tab)) {
        untitledDirtyIds.push(tab.id)
      }
    }
    if (untitledDirtyIds.length > 0) {
      setSaveDialog({
        tabId: untitledDirtyIds[0],
        mode: 'save',
        saveAllQueue: untitledDirtyIds,
        closeAfterIds: null,
      })
    }
  }

  function runEditorAction(actionId) {
    const editor = editorRef.current
    if (!editor) return
    editor.focus()
    if (actionId === 'undo') {
      editor.trigger('wwn-menu', 'undo', null)
      return
    }
    if (actionId === 'redo') {
      editor.trigger('wwn-menu', 'redo', null)
      return
    }
    if (actionId === 'editor.action.selectAll') {
      const model = editor.getModel()
      if (model) editor.setSelection(model.getFullModelRange())
      return
    }
    editor.getAction(actionId)?.run()
  }

  const actions = {
    newFile() {
      const tab = makeUntitledTab()
      setTabs((prev) => [...prev, tab])
      setActiveId(tab.id)
    },
    openFiles() {
      fileInputRef.current?.click()
    },
    save() {
      if (activeIdRef.current) saveTabById(activeIdRef.current)
    },
    saveAs() {
      const tab = tabsRef.current.find((entry) => entry.id === activeIdRef.current)
      if (!tab) return
      setSaveDialog({
        tabId: tab.id,
        mode: 'saveAs',
        initialName: tab.fileName || '',
        saveAllQueue: null,
        closeAfterIds: null,
      })
    },
    saveAll,
    closeTab() {
      if (activeIdRef.current) requestClose([activeIdRef.current])
    },
    closeAllTabs() {
      requestClose(tabsRef.current.map((tab) => tab.id))
    },
    runAction: runEditorAction,
    deleteSelection() {
      const editor = editorRef.current
      if (!editor) return
      editor.focus()
      editor.trigger('wwn-menu', 'deleteRight', null)
    },
    selectLanguage(languageId) {
      const tab = tabsRef.current.find((entry) => entry.id === activeIdRef.current)
      if (!tab || tab.language === languageId) return
      const model = modelsRef.current.get(tab.id)
      if (model) monaco.editor.setModelLanguage(model, languageId)
      setTabs((prev) =>
        prev.map((entry) => (entry.id === tab.id ? { ...entry, language: languageId } : entry)),
      )
    },
    setTheme(theme) {
      setSettings((prev) => ({ ...prev, theme }))
    },
    toggleWordWrap() {
      setSettings((prev) => ({ ...prev, wordWrap: !prev.wordWrap }))
    },
    toggleMinimap() {
      setSettings((prev) => ({ ...prev, minimap: !prev.minimap }))
    },
    toggleStatusBar() {
      setSettings((prev) => ({ ...prev, statusBar: !prev.statusBar }))
    },
    toggleWhitespace() {
      setSettings((prev) => ({
        ...prev,
        renderWhitespace: prev.renderWhitespace === 'all' ? 'none' : 'all',
      }))
    },
    toggleLineNumbers() {
      setSettings((prev) => ({ ...prev, lineNumbers: !prev.lineNumbers }))
    },
    increaseFontSize() {
      setSettings((prev) => ({ ...prev, fontSize: Math.min(32, prev.fontSize + 1) }))
    },
    decreaseFontSize() {
      setSettings((prev) => ({ ...prev, fontSize: Math.max(8, prev.fontSize - 1) }))
    },
  }
  useEffect(() => {
    actionsRef.current = actions
  })

  useEffect(() => {
    const modelsMap = modelsRef.current
    const container = containerRef.current
    if (!container || editorRef.current) return
    const initial = settingsRef.current
    const editor = monaco.editor.create(container, {
      theme: initial.theme === 'dark' ? 'vs-dark' : 'vs',
      fontSize: initial.fontSize,
      wordWrap: initial.wordWrap ? 'on' : 'off',
      minimap: { enabled: initial.minimap },
      renderWhitespace: initial.renderWhitespace,
      lineNumbers: initial.lineNumbers ? 'on' : 'off',
      automaticLayout: true,
      scrollBeyondLastLine: false,
      fontFamily: "Consolas, 'Courier New', monospace",
      tabSize: 4,
      insertSpaces: true,
      smoothScrolling: true,
    })
    editorRef.current = editor

    const activeTabAtMount =
      tabsRef.current.find((tab) => tab.id === activeIdRef.current) || tabsRef.current[0]
    if (activeTabAtMount) editor.setModel(getOrCreateModel(activeTabAtMount))

    editor.onDidChangeModelContent(() => {
      const model = editor.getModel()
      if (!model) return
      let changedTabId = null
      for (const [tabId, tabModel] of modelsRef.current.entries()) {
        if (tabModel === model) {
          changedTabId = tabId
          break
        }
      }
      if (!changedTabId) return
      const value = model.getValue()
      setTabs((prev) =>
        prev.map((tab) => (tab.id === changedTabId ? { ...tab, content: value } : tab)),
      )
    })
    editor.onDidChangeCursorPosition((event) => {
      setCursor({ line: event.position.lineNumber, column: event.position.column })
    })

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => actionsRef.current.save())
    editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyS,
      () => actionsRef.current.saveAs(),
    )
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyO, () =>
      actionsRef.current.openFiles(),
    )
    editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyMod.Alt | monaco.KeyCode.KeyS,
      () => actionsRef.current.saveAll(),
    )
    editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyMod.Alt | monaco.KeyCode.KeyW,
      () => actionsRef.current.toggleWordWrap(),
    )

    return () => {
      editor.dispose()
      editorRef.current = null
      for (const model of modelsMap.values()) model.dispose()
      modelsMap.clear()
    }
  }, [])

  useEffect(() => {
    const editor = editorRef.current
    if (!editor) return
    const tab = tabs.find((entry) => entry.id === activeId)
    if (!tab) return
    const model = getOrCreateModel(tab)
    if (editor.getModel() !== model) {
      editor.setModel(model)
      editor.focus()
      setCursor({ line: 1, column: 1 })
    }
  }, [activeId, tabs])

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch {
      // storage unavailable
    }
    document.documentElement.classList.toggle('dark', settings.theme === 'dark')
    const editor = editorRef.current
    if (editor) {
      monaco.editor.setTheme(settings.theme === 'dark' ? 'vs-dark' : 'vs')
      editor.updateOptions({
        fontSize: settings.fontSize,
        wordWrap: settings.wordWrap ? 'on' : 'off',
        minimap: { enabled: settings.minimap },
        renderWhitespace: settings.renderWhitespace,
        lineNumbers: settings.lineNumbers ? 'on' : 'off',
      })
    }
  }, [settings])

  useEffect(() => {
    function onKeyDown(event) {
      const mod = event.ctrlKey || event.metaKey
      if (!mod) return
      if (containerRef.current?.contains(document.activeElement)) return
      const key = event.key.toLowerCase()
      if (key === 's' && event.shiftKey) {
        event.preventDefault()
        actionsRef.current.saveAs()
      } else if (key === 's' && event.altKey) {
        event.preventDefault()
        actionsRef.current.saveAll()
      } else if (key === 's') {
        event.preventDefault()
        actionsRef.current.save()
      } else if (key === 'o') {
        event.preventDefault()
        actionsRef.current.openFiles()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    function onDragOver(event) {
      event.preventDefault()
    }
    function onDrop(event) {
      event.preventDefault()
    }
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('drop', onDrop)
    }
  }, [])

  useEffect(() => {
    if (!activeTab) return
    const dirty = activeTab.content !== activeTab.savedContent
    document.title = `${dirty ? '● ' : ''}${activeTab.name} - WebWriteNote`
  }, [activeTab])

  function handleSaveDialogConfirm(rawName) {
    if (!saveDialog) return
    const tab = tabs.find((entry) => entry.id === saveDialog.tabId)
    if (!tab) {
      setSaveDialog(null)
      return
    }
    const cleanName = sanitizeFileName(rawName)
    if (!cleanName) return
    const finalName = withLanguageExtension(cleanName, tab.language)
    const finalLanguage = getFileExtension(finalName)
      ? getLanguageForFileName(finalName)
      : tab.language
    persistDownload(tab, finalName, finalLanguage)

    if (saveDialog.closeAfterIds) {
      const nextId = saveDialog.closeAfterIds.find((id) => {
        if (id === tab.id) return false
        const entry = tabs.find((candidate) => candidate.id === id)
        return entry ? !entry.fileName && isDirty(entry) : false
      })
      if (nextId) {
        setSaveDialog({ ...saveDialog, tabId: nextId, initialName: '', mode: 'save' })
      } else {
        const idsToClose = saveDialog.closeAfterIds
        setSaveDialog(null)
        executeClose(idsToClose)
      }
      return
    }

    if (saveDialog.saveAllQueue) {
      const nextId = saveDialog.saveAllQueue.find((id) => {
        if (id === tab.id) return false
        const entry = tabs.find((candidate) => candidate.id === id)
        return entry ? !entry.fileName && isDirty(entry) : false
      })
      if (nextId) {
        setSaveDialog({ ...saveDialog, tabId: nextId, initialName: '', mode: 'save' })
      } else {
        setSaveDialog(null)
      }
      return
    }

    setSaveDialog(null)
  }

  function handleCloseSave() {
    if (!closeRequest) return
    const { ids, dirtyIds } = closeRequest
    setCloseRequest(null)
    let firstUntitledId = null
    for (const id of dirtyIds) {
      const tab = tabs.find((entry) => entry.id === id)
      if (!tab) continue
      if (tab.fileName) {
        persistDownload(tab, tab.fileName)
      } else if (!firstUntitledId) {
        firstUntitledId = id
      }
    }
    if (firstUntitledId) {
      setSaveDialog({
        tabId: firstUntitledId,
        mode: 'save',
        saveAllQueue: null,
        closeAfterIds: ids,
      })
    } else {
      executeClose(ids)
    }
  }

  const saveDialogTab = saveDialog ? tabs.find((tab) => tab.id === saveDialog.tabId) : null
  const activeContent = activeTab?.content || ''

  return (
    <div
      className="flex h-full flex-col bg-neutral-200 text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100"
      onDragEnter={(event) => {
        if (!event.dataTransfer?.types?.includes('Files')) return
        dragCounterRef.current += 1
        setDragging(true)
      }}
      onDragLeave={() => {
        dragCounterRef.current -= 1
        if (dragCounterRef.current <= 0) {
          dragCounterRef.current = 0
          setDragging(false)
        }
      }}
      onDrop={(event) => {
        event.preventDefault()
        dragCounterRef.current = 0
        setDragging(false)
        if (event.dataTransfer?.files?.length) addFiles(Array.from(event.dataTransfer.files))
      }}
    >
      <MenuBar
        actions={actions}
        settings={settings}
        languages={languages}
        currentLanguage={activeTab?.language || 'plaintext'}
      />
      <Toolbar actions={actions} settings={settings} />
      <TabBar
        tabs={tabs}
        activeId={activeId}
        onSelect={setActiveId}
        onClose={(id) => requestClose([id])}
      />
      <div className="relative min-h-0 flex-1 bg-white dark:bg-[#1e1e1e]">
        <div ref={containerRef} className="absolute inset-0" />
        {dragging ? (
          <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center border-2 border-dashed border-blue-600 bg-blue-600/10">
            <span className="bg-white px-4 py-2 text-sm font-medium text-neutral-900 shadow dark:bg-neutral-800 dark:text-neutral-100">
              Drop files to open
            </span>
          </div>
        ) : null}
      </div>
      {settings.statusBar && activeTab ? (
        <StatusBar
          cursor={cursor}
          stats={{
            length: activeContent.length,
            lines: activeContent ? activeContent.split('\n').length : 1,
            eol: activeContent.includes('\r\n') ? 'CRLF' : 'LF',
          }}
          fontSize={settings.fontSize}
          languages={languages}
          currentLanguage={activeTab.language}
          currentLanguageLabel={getLanguageLabel(activeTab.language)}
          onSelectLanguage={actions.selectLanguage}
        />
      ) : null}

      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files || [])
          event.target.value = ''
          if (files.length) addFiles(files)
        }}
      />

      {saveDialog && saveDialogTab ? (
        <SaveAsDialog
          title={
            saveDialog.mode === 'saveAs'
              ? 'Save As'
              : `Save ${saveDialogTab.name}`
          }
          initialName={saveDialog.initialName || ''}
          extensionHint={getExtensionForLanguage(saveDialogTab.language)}
          onConfirm={handleSaveDialogConfirm}
          onCancel={() => setSaveDialog(null)}
        />
      ) : null}

      {closeRequest ? (
        <ConfirmCloseDialog
          fileNames={closeRequest.dirtyIds
            .map((id) => tabs.find((tab) => tab.id === id)?.name)
            .filter(Boolean)}
          onSave={handleCloseSave}
          onDontSave={() => {
            const ids = closeRequest.ids
            setCloseRequest(null)
            executeClose(ids)
          }}
          onCancel={() => setCloseRequest(null)}
        />
      ) : null}
    </div>
  )
}
