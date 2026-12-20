import { useEffect, useRef, useState } from 'react'
import { CheckIcon } from './Icons.jsx'

function MenuItem({ item, onRun }) {
  if (item.divider) {
    return <div className="mx-2 my-1 border-t border-neutral-300 dark:border-neutral-600" />
  }
  return (
    <button
      type="button"
      onClick={() => onRun(item)}
      className={`flex w-full items-center gap-1 px-3 py-1.5 text-left text-[13px] whitespace-nowrap text-neutral-800 hover:bg-blue-600 hover:text-white dark:text-neutral-200 ${
        item.selected ? 'bg-blue-200 font-medium dark:bg-blue-700/60' : ''
      }`}
    >
      <span className="flex w-4 shrink-0 justify-center">
        {item.checked ? <CheckIcon /> : null}
      </span>
      <span className="flex-1">{item.label}</span>
      {item.shortcut ? (
        <span className="pl-6 text-xs opacity-60">{item.shortcut}</span>
      ) : null}
    </button>
  )
}

export default function MenuBar({ actions, settings, languages, currentLanguage }) {
  const [openMenu, setOpenMenu] = useState(null)
  const barRef = useRef(null)

  useEffect(() => {
    if (!openMenu) return
    function onPointerDown(event) {
      if (!barRef.current?.contains(event.target)) setOpenMenu(null)
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') setOpenMenu(null)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [openMenu])

  function runItem(item) {
    setOpenMenu(null)
    item.onClick?.()
  }

  const menus = [
    {
      name: 'File',
      items: [
        { label: 'New File', onClick: actions.newFile },
        { label: 'Open File...', shortcut: 'Ctrl+O', onClick: actions.openFiles },
        { divider: true },
        { label: 'Save', shortcut: 'Ctrl+S', onClick: actions.save },
        { label: 'Save As...', shortcut: 'Ctrl+Shift+S', onClick: actions.saveAs },
        { label: 'Save All', shortcut: 'Ctrl+Alt+S', onClick: actions.saveAll },
        { divider: true },
        { label: 'Close Tab', onClick: actions.closeTab },
        { label: 'Close All Tabs', onClick: actions.closeAllTabs },
      ],
    },
    {
      name: 'Edit',
      items: [
        { label: 'Undo', shortcut: 'Ctrl+Z', onClick: () => actions.runAction('undo') },
        { label: 'Redo', shortcut: 'Ctrl+Y', onClick: () => actions.runAction('redo') },
        { divider: true },
        { label: 'Cut', shortcut: 'Ctrl+X', onClick: () => actions.runAction('editor.action.clipboardCutAction') },
        { label: 'Copy', shortcut: 'Ctrl+C', onClick: () => actions.runAction('editor.action.clipboardCopyAction') },
        { label: 'Paste', shortcut: 'Ctrl+V', onClick: () => actions.runAction('editor.action.clipboardPasteAction') },
        { label: 'Delete', shortcut: 'Del', onClick: actions.deleteSelection },
        { divider: true },
        { label: 'Select All', shortcut: 'Ctrl+A', onClick: () => actions.runAction('editor.action.selectAll') },
        { divider: true },
        { label: 'Duplicate Line', shortcut: 'Shift+Alt+Down', onClick: () => actions.runAction('editor.action.copyLinesDownAction') },
        { label: 'Move Line Up', shortcut: 'Alt+Up', onClick: () => actions.runAction('editor.action.moveLinesUpAction') },
        { label: 'Move Line Down', shortcut: 'Alt+Down', onClick: () => actions.runAction('editor.action.moveLinesDownAction') },
        { label: 'Delete Line', shortcut: 'Ctrl+Shift+K', onClick: () => actions.runAction('editor.action.deleteLines') },
        { divider: true },
        { label: 'Upper Case', onClick: () => actions.runAction('editor.action.transformToUppercase') },
        { label: 'Lower Case', onClick: () => actions.runAction('editor.action.transformToLowercase') },
        { label: 'Trim Trailing Whitespace', onClick: () => actions.runAction('editor.action.trimTrailingWhitespace') },
      ],
    },
    {
      name: 'Search',
      items: [
        { label: 'Find...', shortcut: 'Ctrl+F', onClick: () => actions.runAction('actions.find') },
        { label: 'Replace...', shortcut: 'Ctrl+H', onClick: () => actions.runAction('editor.action.startFindReplaceAction') },
        { label: 'Find Next', shortcut: 'F3', onClick: () => actions.runAction('editor.action.nextMatchFindAction') },
        { label: 'Find Previous', shortcut: 'Shift+F3', onClick: () => actions.runAction('editor.action.previousMatchFindAction') },
        { divider: true },
        { label: 'Go to Line...', shortcut: 'Ctrl+G', onClick: () => actions.runAction('editor.action.gotoLine') },
      ],
    },
    {
      name: 'View',
      items: [
        { label: 'Light Mode', checked: settings.theme === 'light', onClick: () => actions.setTheme('light') },
        { label: 'Dark Mode', checked: settings.theme === 'dark', onClick: () => actions.setTheme('dark') },
        { divider: true },
        { label: 'Word Wrap', shortcut: 'Ctrl+Alt+W', checked: settings.wordWrap, onClick: actions.toggleWordWrap },
        { label: 'Minimap', checked: settings.minimap, onClick: actions.toggleMinimap },
        { label: 'Status Bar', checked: settings.statusBar, onClick: actions.toggleStatusBar },
        { label: 'Show Whitespace', checked: settings.renderWhitespace === 'all', onClick: actions.toggleWhitespace },
        { label: 'Line Numbers', checked: settings.lineNumbers, onClick: actions.toggleLineNumbers },
        { divider: true },
        { label: 'Increase Font Size', shortcut: 'Ctrl+=', onClick: actions.increaseFontSize },
        { label: 'Decrease Font Size', shortcut: 'Ctrl+-', onClick: actions.decreaseFontSize },
      ],
    },
    {
      name: 'Language',
      wide: true,
      items: languages.map((lang) => ({
        label: lang.label,
        checked: lang.id === currentLanguage,
        selected: lang.id === currentLanguage,
        onClick: () => actions.selectLanguage(lang.id),
      })),
    },
  ]

  return (
    <nav
      ref={barRef}
      className="relative flex shrink-0 items-center bg-neutral-200 select-none dark:bg-neutral-800"
    >
      {menus.map((menu) => (
        <div key={menu.name} className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === menu.name ? null : menu.name)}
            onMouseEnter={() => {
              if (openMenu) setOpenMenu(menu.name)
            }}
            className={`px-3 py-1.5 text-[13px] text-neutral-800 dark:text-neutral-200 ${
              openMenu === menu.name
                ? 'bg-white text-neutral-900 dark:bg-neutral-900 dark:text-white'
                : 'hover:bg-blue-600 hover:text-white'
            }`}
          >
            {menu.name}
          </button>
          {openMenu === menu.name ? (
            <div
              className={`absolute top-full left-0 z-50 border border-neutral-400 bg-white py-1 shadow-xl dark:border-neutral-600 dark:bg-neutral-900 ${
                menu.wide ? 'max-h-[70vh] w-64 overflow-y-auto' : ''
              }`}
            >
              {menu.items.map((item, index) => (
                <MenuItem key={`${menu.name}-${index}`} item={item} onRun={runItem} />
              ))}
            </div>
          ) : null}
        </div>
      ))}
    </nav>
  )
}
