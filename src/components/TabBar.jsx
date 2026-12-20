import { CloseIcon } from './Icons.jsx'

export default function TabBar({ tabs, activeId, onSelect, onClose }) {
  return (
    <div className="flex shrink-0 items-end gap-0.5 overflow-x-auto bg-neutral-200 px-1 pt-1 dark:bg-neutral-800">
      {tabs.map((tab) => {
        const active = tab.id === activeId
        const dirty = tab.content !== tab.savedContent
        return (
          <div
            key={tab.id}
            onClick={() => onSelect(tab.id)}
            onAuxClick={(event) => {
              if (event.button === 1) onClose(tab.id)
            }}
            title={tab.name}
            className={`group flex max-w-48 min-w-28 cursor-default items-center gap-1.5 border-x border-t px-2.5 py-1.5 text-[13px] select-none ${
              active
                ? 'border-neutral-400 bg-white text-neutral-900 dark:border-neutral-600 dark:bg-[#1e1e1e] dark:text-neutral-100'
                : 'border-transparent bg-neutral-300/70 text-neutral-700 hover:bg-neutral-100 dark:bg-neutral-700/50 dark:text-neutral-300 dark:hover:bg-neutral-700'
            }`}
          >
            {dirty ? (
              <span
                title="Unsaved changes"
                className="h-2 w-2 shrink-0 rounded-full bg-amber-500"
              />
            ) : null}
            <span className="flex-1 truncate">{tab.name}</span>
            <button
              type="button"
              title="Close Tab"
              onClick={(event) => {
                event.stopPropagation()
                onClose(tab.id)
              }}
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded-sm text-neutral-500 opacity-70 hover:bg-red-500 hover:text-white group-hover:opacity-100 dark:text-neutral-400"
            >
              <CloseIcon />
            </button>
          </div>
        )
      })}
    </div>
  )
}
