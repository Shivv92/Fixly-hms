import { useEffect, useRef, useState } from 'react'
import { defaultSettings } from '../data/settings.js'
import {
  clearWorkspaceCache,
  clearWorkspaceConfiguration,
  configureWorkspace,
  findLocalWorkspaceChanges,
  hydrateWorkspaceCache,
  isWorkspaceCacheFor,
  readLegacyWorkspaceData,
  readLegacyWorkspaceSnapshot,
  saveWorkspaceDocument,
} from '../data/recordStorage.js'
import { isSupabaseConfigured, supabase } from '../lib/supabase.js'
import { AuthContext } from './AuthContext.js'

const emptyCollections = {
  patients: [],
  doctors: [],
  appointments: [],
  beds: [],
  invoices: [],
  settings: defaultSettings,
}

export function AuthProvider({ children }) {
  const [sessionState, setSessionState] = useState({ loading: isSupabaseConfigured, session: null, error: '' })
  const [workspaceState, setWorkspaceState] = useState({ status: 'loading', userId: '', hospital: null, savedDocuments: [], collectionsToImport: [], error: '', legacyData: null })
  const currentUserId = sessionState.session?.user.id
  const previousUserId = useRef('')

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return

    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setSessionState({ loading: false, session, error: '' })
    })

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      setSessionState({ loading: false, session: data.session, error: error?.message || '' })
    }).catch((error) => {
      if (active) setSessionState({ loading: false, session: null, error: error.message || 'Unable to restore the saved sign-in session.' })
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    const userId = currentUserId
    if (previousUserId.current && previousUserId.current !== userId) clearWorkspaceCache()
    previousUserId.current = userId || ''
    if (!userId || !supabase) {
      clearWorkspaceConfiguration()
      return
    }

    let active = true
    const loadWorkspace = async () => {
      try {
        const { data: memberships, error: membershipError } = await supabase
          .from('hospital_members')
          .select('hospital_id, role')
          .eq('user_id', userId)
          .limit(2)
        if (membershipError) throw membershipError
        if (!memberships?.length) throw new Error('This account has no hospital workspace. Sign up again after applying the Supabase database migration.')
        if (memberships.length > 1) throw new Error('This account belongs to more than one hospital. Workspace switching is not enabled yet.')

        const membership = memberships[0]
        const { data: hospital, error: hospitalError } = await supabase
          .from('hospitals')
          .select('id, name')
          .eq('id', membership.hospital_id)
          .single()
        if (hospitalError) throw hospitalError

        const { data: documents, error: documentsError } = await supabase
          .from('hms_documents')
          .select('collection, payload, revision')
          .eq('hospital_id', hospital.id)
        if (documentsError) throw documentsError

        const savedDocuments = documents || []
        configureWorkspace(hospital.id, savedDocuments)
        if (!isWorkspaceCacheFor(hospital.id)) {
          let legacyData
          try {
            legacyData = readLegacyWorkspaceData()
          } catch (legacyError) {
            legacyData = {
              documents: emptyCollections,
              hasData: false,
              error: legacyError.message,
              rawStorage: readLegacyWorkspaceSnapshot(),
            }
          }
          const collectionsToImport = legacyData.error ? [] : findLocalWorkspaceChanges(legacyData, savedDocuments)
          if (legacyData.error || collectionsToImport.length > 0) {
            if (active) setWorkspaceState({
              status: 'migration',
              userId,
              hospital,
              role: membership.role,
              savedDocuments,
              collectionsToImport,
              error: '',
              legacyData,
            })
            return
          }
        }

        hydrateWorkspaceCache(savedDocuments, { ...defaultSettings, hospitalName: hospital.name }, hospital.id)
        if (active) setWorkspaceState({ status: 'ready', userId, hospital, role: membership.role, savedDocuments, collectionsToImport: [], error: '', legacyData: null })
      } catch (error) {
        if (active) setWorkspaceState({ status: 'error', userId, hospital: null, error: error.message || 'Unable to load the hospital workspace.', legacyData: null })
      }
    }

    loadWorkspace()
    return () => { active = false }
  }, [currentUserId])

  const signOut = async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    clearWorkspaceCache()
    clearWorkspaceConfiguration()
  }

  const importLegacyData = async () => {
    const { legacyData, hospital, userId, role, savedDocuments, collectionsToImport } = workspaceState
    if (!legacyData || !hospital || !userId) throw new Error('There is no browser data to import.')

    setWorkspaceState((current) => ({ ...current, importing: true, error: '' }))
    try {
      if (legacyData.error) throw new Error(`Saved browser data could not be imported: ${legacyData.error}`)
      const mergedDocuments = new Map(savedDocuments.map((document) => [document.collection, document]))
      for (const collection of collectionsToImport) {
        const payload = legacyData.documents[collection]
        await saveWorkspaceDocument(collection, payload)
        mergedDocuments.set(collection, { collection, payload })
      }
      const savedWorkspaceDocuments = [...mergedDocuments.values()]
      hydrateWorkspaceCache(savedWorkspaceDocuments, { ...defaultSettings, hospitalName: hospital.name }, hospital.id)
      setWorkspaceState({
        status: 'ready',
        userId,
        hospital,
        role,
        savedDocuments: savedWorkspaceDocuments,
        collectionsToImport: [],
        error: '',
        legacyData: null,
      })
    } catch (error) {
      setWorkspaceState((current) => ({ ...current, importing: false, error: error.message || 'The browser data could not be imported.' }))
      throw error
    }
  }

  const startEmptyWorkspace = () => {
    const { hospital, userId, role, savedDocuments } = workspaceState
    clearWorkspaceCache()
    hydrateWorkspaceCache(savedDocuments, { ...defaultSettings, hospitalName: hospital?.name || defaultSettings.hospitalName }, hospital?.id)
    setWorkspaceState({ status: 'ready', userId, hospital, role, savedDocuments, collectionsToImport: [], error: '', legacyData: null })
  }

  const value = {
    configured: isSupabaseConfigured,
    authLoading: sessionState.loading,
    authError: sessionState.error,
    session: sessionState.session,
    user: sessionState.session?.user || null,
    workspace: workspaceState,
    signOut,
    importLegacyData,
    startEmptyWorkspace,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
