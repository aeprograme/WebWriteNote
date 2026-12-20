import { useEffect, useRef, useState } from 'react'
import { CheckIcon } from './Icons.jsx'

export default function StatusBar({
  cursor,
  stats,
  fontSize,
  languages,
  currentLanguage,
  currentLanguageLabel,
  onSelectLanguage,
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    function onPointerDown(event) {
      if (!ref.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  return (
    <footer className="relative flex shrink-0 items-center gap-4 overflow-x-auto bg-neutral-200 px-3 py-1 text-xs whitespace-nowrap text-neutral-700 select-none dark:bg-neutral-800 dark:text-neutral-300">
      <span>
        Ln {cursor.line}, Col {cursor.column}
      </span>
      <span>Length: {stats.length}</span>
      <span>Lines: {stats.lines}</span>
      <span className="flex-1" />
      <span>Font: {fontSize}</span>
      <span>UTF-8</span>
      <span>{stats.eol}</span>
      <div ref={ref} className="relative">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="rounded-sm bg-blue-200 px-1.5 py-0.5 font-medium hover:bg-blue-600 hover:text-white dark:bg-blue-700/60"
        >
          {currentLanguageLabel}
        </button>
        {open ? (
          <div className="absolute right-0 bottom-full z-50 mb-1 max-h-80 w-56 overflow-y-auto border border-neutral-400 bg-white py-1 shadow-xl dark:border-neutral-600 dark:bg-neutral-900">
            {languages.map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() => {
                  setOpen(false)
                  onSelectLanguage(lang.id)
                }}
                className={`flex w-full items-center gap-1 px-3 py-1.5 text-left text-[13px] text-neutral-800 hover:bg-blue-600 hover:text-white dark:text-neutral-200 ${
                  lang.id === currentLanguage ? 'bg-blue-200 font-medium dark:bg-blue-700/60' : ''
                }`}
              >
                <span className="flex w-4 shrink-0 justify-center">
                  {lang.id === currentLanguage ? <CheckIcon /> : null}
                </span>
                <span className="flex-1">{lang.label}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </footer>
  )
}
