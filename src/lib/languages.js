import * as monaco from 'monaco-editor'

const PREFERRED_EXTENSIONS = {
  pug: '.pug',
}

const FALLBACK_EXTENSIONS = {
  cpp: '.cpp',
  cuda: '.cu',
  mysql: '.sql',
  pgsql: '.sql',
  redshift: '.sql',
  plaintext: '.txt',
  ignore: '.gitignore',
}

const SPECIAL_FILENAMES = {
  dockerfile: 'dockerfile',
  makefile: 'makefile',
  gnumakefile: 'makefile',
  'cmakelists.txt': 'cmake',
  rakefile: 'ruby',
  gemfile: 'ruby',
  jakefile: 'javascript',
  config: 'ini',
  '.gitignore': 'ignore',
  '.npmignore': 'ignore',
  '.dockerignore': 'ignore',
  '.editorconfig': 'ini',
  '.gitattributes': 'ini',
  '.gitconfig': 'ini',
}

let cachedLanguages = null

export function getLanguages() {
  if (cachedLanguages) return cachedLanguages
  const ids = new Set()
  const list = monaco.languages.getLanguages().map((lang) => {
    ids.add(lang.id)
    const label =
      lang.aliases?.find((alias) => /[A-Z]/.test(alias)) || lang.aliases?.[0] || lang.id
    return {
      id: lang.id,
      label,
      extensions: (lang.extensions || []).map((ext) => ext.toLowerCase()),
      filenames: (lang.filenames || []).map((name) => name.toLowerCase()),
    }
  })
  list.sort((a, b) => a.label.localeCompare(b.label))
  cachedLanguages = { list, ids }
  return cachedLanguages
}

export function getLanguageLabel(languageId) {
  return getLanguages().list.find((lang) => lang.id === languageId)?.label || languageId
}

export function getExtensionForLanguage(languageId) {
  if (PREFERRED_EXTENSIONS[languageId]) return PREFERRED_EXTENSIONS[languageId]
  const lang = getLanguages().list.find((entry) => entry.id === languageId)
  const ext = lang?.extensions?.[0]
  if (ext) return ext.startsWith('.') ? ext : `.${ext}`
  return FALLBACK_EXTENSIONS[languageId] || '.txt'
}

export function getLanguageForFileName(fileName) {
  const { list, ids } = getLanguages()
  const lower = fileName.toLowerCase()
  const special = SPECIAL_FILENAMES[lower]
  if (special && ids.has(special)) return special
  if (lower.startsWith('dockerfile')) return ids.has('dockerfile') ? 'dockerfile' : 'plaintext'
  const byFileName = list.find((lang) => lang.filenames.includes(lower))
  if (byFileName) return byFileName.id
  const dotIndex = lower.lastIndexOf('.')
  if (dotIndex === -1) return 'plaintext'
  const ext = lower.slice(dotIndex)
  const byExtension = list.find((lang) => lang.extensions.includes(ext))
  if (byExtension) return byExtension.id
  if (ids.has('ignore') && (ext === '.ignore' || lower === '.gitignore')) return 'ignore'
  return 'plaintext'
}

export function getFileExtension(fileName) {
  const dotIndex = fileName.lastIndexOf('.')
  return dotIndex > 0 ? fileName.slice(dotIndex).toLowerCase() : ''
}

export function withLanguageExtension(fileName, languageId) {
  const trimmed = fileName.trim().replace(/[\\/]/g, '')
  if (!trimmed) return trimmed
  const withoutTrailingDot = trimmed.endsWith('.') ? trimmed.slice(0, -1) : trimmed
  if (getFileExtension(withoutTrailingDot)) return withoutTrailingDot
  return `${withoutTrailingDot}${getExtensionForLanguage(languageId)}`
}
