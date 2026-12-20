import {
  CloseIcon,
  CopyIcon,
  CutIcon,
  FilePlusIcon,
  FolderOpenIcon,
  MoonIcon,
  PasteIcon,
  RedoIcon,
  ReplaceIcon,
  SaveAsIcon,
  SaveIcon,
  SearchIcon,
  SunIcon,
  UndoIcon,
  WrapIcon,
} from './Icons.jsx'

function ToolbarButton({ title, onClick, active, children }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`flex h-7 w-7 items-center justify-center rounded-sm text-neutral-700 hover:bg-blue-600 hover:text-white dark:text-neutral-300 ${
        active ? 'bg-blue-600 text-white dark:bg-blue-600' : ''
      }`}
    >
      {children}
    </button>
  )
}

function Separator() {
  return <div className="mx-1 h-5 w-px bg-neutral-400 dark:bg-neutral-600" />
}

export default function Toolbar({ actions, settings }) {
  return (
    <div className="flex shrink-0 items-center gap-0.5 overflow-x-auto bg-neutral-200 px-1.5 py-1 dark:bg-neutral-800">
      <ToolbarButton title="New File" onClick={actions.newFile}>
        <FilePlusIcon className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton title="Open File... (Ctrl+O)" onClick={actions.openFiles}>
        <FolderOpenIcon className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton title="Save (Ctrl+S)" onClick={actions.save}>
        <SaveIcon className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton title="Save As... (Ctrl+Shift+S)" onClick={actions.saveAs}>
        <SaveAsIcon className="h-4 w-4" />
      </ToolbarButton>
      <Separator />
      <ToolbarButton title="Close Tab" onClick={actions.closeTab}>
        <CloseIcon className="h-4 w-4" />
      </ToolbarButton>
      <Separator />
      <ToolbarButton title="Undo (Ctrl+Z)" onClick={() => actions.runAction('undo')}>
        <UndoIcon className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton title="Redo (Ctrl+Y)" onClick={() => actions.runAction('redo')}>
        <RedoIcon className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton title="Cut (Ctrl+X)" onClick={() => actions.runAction('editor.action.clipboardCutAction')}>
        <CutIcon className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton title="Copy (Ctrl+C)" onClick={() => actions.runAction('editor.action.clipboardCopyAction')}>
        <CopyIcon className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton title="Paste (Ctrl+V)" onClick={() => actions.runAction('editor.action.clipboardPasteAction')}>
        <PasteIcon className="h-4 w-4" />
      </ToolbarButton>
      <Separator />
      <ToolbarButton title="Find... (Ctrl+F)" onClick={() => actions.runAction('actions.find')}>
        <SearchIcon className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton title="Replace... (Ctrl+H)" onClick={() => actions.runAction('editor.action.startFindReplaceAction')}>
        <ReplaceIcon className="h-4 w-4" />
      </ToolbarButton>
      <Separator />
      <ToolbarButton title="Word Wrap (Ctrl+Alt+W)" onClick={actions.toggleWordWrap} active={settings.wordWrap}>
        <WrapIcon className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        title={settings.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        onClick={() => actions.setTheme(settings.theme === 'dark' ? 'light' : 'dark')}
      >
        {settings.theme === 'dark' ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
      </ToolbarButton>
    </div>
  )
}
