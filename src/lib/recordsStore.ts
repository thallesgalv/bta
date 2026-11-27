import type { Auth } from 'firebase/auth'
import type { DocumentReference } from 'firebase/firestore'
import { useSyncExternalStore } from 'react'
import config from '@/firebase.config.json'
import { deriveRecords, parseEntries, parseLegacyRecords } from '@/lib/huntEntries'
import type { HuntEntry, HuntRecord } from '@/types'

// Hunt entries live in one public Firestore document (`bta/data`), writable only by the owner
// (see firestore.rules). localStorage is kept as a cache so the page renders instantly.
// With an empty firebase.config.json the app falls back to local-only mode.
// The Firebase SDK is loaded on demand so it stays out of the main bundle.

const CACHE_KEY = 'bta:hunt-entries'
const LEGACY_CACHE_KEY = 'bta:hunt-records'

const { ownerEmail, ...firebaseOptions } = config
export const cloudEnabled = Boolean(firebaseOptions.apiKey && firebaseOptions.projectId)

export interface SignedInUser {
  email: string | null
  name: string | null
  photoUrl: string | null
}

export interface RecordsState {
  entries: HuntEntry[]
  // Best counted entry per creature, derived from `entries`.
  records: HuntRecord[]
  loaded: boolean
  user: SignedInUser | null
  canEdit: boolean
  syncError: string | null
}

function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

function readCache(): HuntEntry[] {
  const cached = readJson(CACHE_KEY)
  return cached !== null ? parseEntries(cached) : parseLegacyRecords(readJson(LEGACY_CACHE_KEY))
}

function writeCache(entries: HuntEntry[]): void {
  localStorage.setItem(CACHE_KEY, JSON.stringify(entries))
}

const initialEntries = readCache()

let state: RecordsState = {
  entries: initialEntries,
  records: deriveRecords(initialEntries),
  loaded: !cloudEnabled,
  user: null,
  canEdit: !cloudEnabled,
  syncError: null,
}

const listeners = new Set<() => void>()

function update(patch: Partial<RecordsState>): void {
  state = { ...state, ...patch }
  if (patch.entries) state.records = deriveRecords(patch.entries)
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

interface Cloud {
  auth: Auth
  dataRef: DocumentReference
  setDoc: typeof import('firebase/firestore').setDoc
  authModule: typeof import('firebase/auth')
}

let cloud: Cloud | null = null
// null until the first snapshot arrives.
let remoteExists: boolean | null = null

async function pushRemote(entries: HuntEntry[]): Promise<void> {
  if (!cloud) return
  try {
    await cloud.setDoc(cloud.dataRef, { entries, updatedAt: new Date().toISOString() })
    if (state.syncError) update({ syncError: null })
  } catch (error) {
    console.error('Failed to save to Firestore', error)
    update({ syncError: 'Could not save to the cloud. Changes are only on this device.' })
  }
}

// First owner sign-in with an empty cloud: upload what this device already has.
function maybeMigrateLocalData(): void {
  if (remoteExists === false && state.canEdit && state.entries.length > 0) {
    remoteExists = true
    void pushRemote(state.entries)
  }
}

async function connectCloud(): Promise<void> {
  const [{ initializeApp }, authModule, firestore] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ])
  const app = initializeApp(firebaseOptions)
  const auth = authModule.getAuth(app)
  const dataRef = firestore.doc(firestore.getFirestore(app), 'bta', 'data')
  cloud = { auth, dataRef, setDoc: firestore.setDoc, authModule }

  firestore.onSnapshot(
    dataRef,
    (snapshot) => {
      remoteExists = snapshot.exists()
      if (snapshot.exists()) {
        const data = snapshot.data()
        const entries = Array.isArray(data.entries)
          ? parseEntries(data.entries)
          : parseLegacyRecords(data.records)
        writeCache(entries)
        update({ entries, loaded: true })
      } else {
        update({ loaded: true })
      }
      maybeMigrateLocalData()
    },
    (error) => {
      console.error('Failed to load from Firestore', error)
      update({ loaded: true, syncError: 'Could not load from the cloud. Showing cached data.' })
    },
  )

  authModule.onAuthStateChanged(auth, (user) => {
    const isOwner = Boolean(
      user?.email &&
        user.emailVerified &&
        user.email.toLowerCase() === ownerEmail.toLowerCase(),
    )
    update({
      user: user ? { email: user.email, name: user.displayName, photoUrl: user.photoURL } : null,
      canEdit: isOwner,
    })
    maybeMigrateLocalData()
  })
}

if (cloudEnabled) {
  connectCloud().catch((error) => {
    console.error('Failed to start Firebase', error)
    update({ loaded: true, syncError: 'Could not connect to the cloud. Showing cached data.' })
  })
}

function saveEntries(entries: HuntEntry[]): void {
  if (!state.canEdit) return
  writeCache(entries)
  update({ entries })
  if (cloudEnabled) void pushRemote(entries)
}

export function addEntries(newEntries: HuntEntry[]): void {
  saveEntries([...state.entries, ...newEntries])
}

export function deleteEntry(entryId: string): void {
  saveEntries(state.entries.filter((e) => e.entryId !== entryId))
}

export function deleteCreatureEntries(creatureId: string): void {
  saveEntries(state.entries.filter((e) => e.creatureId !== creatureId))
}

export async function signIn(): Promise<void> {
  if (!cloud) return
  try {
    await cloud.authModule.signInWithPopup(cloud.auth, new cloud.authModule.GoogleAuthProvider())
  } catch (error) {
    console.error('Sign-in failed', error)
  }
}

export async function signOut(): Promise<void> {
  if (cloud) await cloud.authModule.signOut(cloud.auth)
}

export function useRecordsStore(): RecordsState {
  return useSyncExternalStore(subscribe, () => state)
}
