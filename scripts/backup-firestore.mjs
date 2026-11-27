// Downloads the public Firestore document `bta/data` and saves it to
// backups/YYYY-MM-DD.json when it differs from the latest backup.
// Run by .github/workflows/backup.yml; no credentials needed (the doc is public-read).
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const config = JSON.parse(await readFile(path.join(root, 'src/firebase.config.json'), 'utf8'))

if (!config.projectId) {
  console.log('firebase.config.json has no projectId yet; skipping backup.')
  process.exit(0)
}

const url = `https://firestore.googleapis.com/v1/projects/${config.projectId}/databases/(default)/documents/bta/data`
const response = await fetch(url)
if (response.status === 404) {
  console.log('Document bta/data does not exist yet; skipping backup.')
  process.exit(0)
}
if (!response.ok) {
  throw new Error(`Firestore responded ${response.status}: ${await response.text()}`)
}

// Firestore REST returns typed values ({ stringValue: "x" }); convert to plain JSON.
function fromFirestore(value) {
  if ('nullValue' in value) return null
  if ('booleanValue' in value) return value.booleanValue
  if ('integerValue' in value) return Number(value.integerValue)
  if ('doubleValue' in value) return value.doubleValue
  if ('stringValue' in value) return value.stringValue
  if ('timestampValue' in value) return value.timestampValue
  if ('arrayValue' in value) return (value.arrayValue.values ?? []).map(fromFirestore)
  if ('mapValue' in value) return fromFields(value.mapValue.fields ?? {})
  throw new Error(`Unsupported Firestore value: ${JSON.stringify(value)}`)
}

function fromFields(fields) {
  return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, fromFirestore(v)]))
}

const document = await response.json()
const content = `${JSON.stringify(fromFields(document.fields ?? {}), null, 2)}\n`

const backupsDir = path.join(root, 'backups')
await mkdir(backupsDir, { recursive: true })
const existing = (await readdir(backupsDir)).filter((f) => f.endsWith('.json')).sort()
const latest = existing.at(-1)
if (latest && (await readFile(path.join(backupsDir, latest), 'utf8')) === content) {
  console.log(`No changes since ${latest}.`)
  process.exit(0)
}

const fileName = `${new Date().toISOString().slice(0, 10)}.json`
await writeFile(path.join(backupsDir, fileName), content)
console.log(`Saved backups/${fileName}`)
