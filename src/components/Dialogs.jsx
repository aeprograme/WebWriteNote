import { useEffect, useRef, useState } from 'react'

function useEscape(onEscape) {
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') onEscape()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onEscape])
}

export function SaveAsDialog({ title, initialName, extensionHint, onConfirm, onCancel }) {
  const [value, setValue] = useState(initialName || '')
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  useEscape(onCancel)

  const trimmed = value.trim()
  const canSave = trimmed.length > 0

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40">
      <form
        className="w-96 max-w-[calc(100vw-2rem)] border border-neutral-400 bg-neutral-100 p-4 shadow-2xl dark:border-neutral-600 dark:bg-neutral-800"
        onSubmit={(event) => {
          event.preventDefault()
          if (canSave) onConfirm(trimmed)
        }}
      >
        <h2 className="mb-3 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          {title}
        </h2>
        <label className="mb-1 block text-[13px] text-neutral-700 dark:text-neutral-300">
          File name:
          <input
            ref={inputRef}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={`filename${extensionHint || ''}`}
            className="mt-1 w-full border border-neutral-400 bg-white px-2 py-1.5 text-sm text-neutral-900 outline-none focus:border-blue-600 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100"
          />
        </label>
        {extensionHint ? (
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Extension {extensionHint} will be added if missing.
          </p>
        ) : null}
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="submit"
            disabled={!canSave}
            className="bg-blue-600 px-4 py-1.5 text-[13px] text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Save
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="border border-neutral-400 px-4 py-1.5 text-[13px] text-neutral-800 hover:bg-neutral-200 dark:border-neutral-600 dark:text-neutral-200 dark:hover:bg-neutral-700"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}

export function ConfirmCloseDialog({ fileNames, onSave, onDontSave, onCancel }) {
  useEscape(onCancel)

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40">
      <div className="w-105 max-w-[calc(100vw-2rem)] border border-neutral-400 bg-neutral-100 p-4 shadow-2xl dark:border-neutral-600 dark:bg-neutral-800">
        <h2 className="mb-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          Unsaved Changes
        </h2>
        <p className="text-[13px] leading-relaxed text-neutral-700 dark:text-neutral-300">
          {fileNames.length === 1
            ? `"${fileNames[0]}" has unsaved changes. Save before closing?`
            : `${fileNames.map((name) => `"${name}"`).join(', ')} have unsaved changes. Save before closing?`}
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onSave}
            className="bg-blue-600 px-4 py-1.5 text-[13px] text-white hover:bg-blue-500"
          >
            Save
          </button>
          <button
            type="button"
            onClick={onDontSave}
            className="border border-neutral-400 px-4 py-1.5 text-[13px] text-neutral-800 hover:bg-neutral-200 dark:border-neutral-600 dark:text-neutral-200 dark:hover:bg-neutral-700"
          >
            Don&apos;t Save
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="border border-neutral-400 px-4 py-1.5 text-[13px] text-neutral-800 hover:bg-neutral-200 dark:border-neutral-600 dark:text-neutral-200 dark:hover:bg-neutral-700"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
