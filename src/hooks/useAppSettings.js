import { useEffect, useState } from 'react'
import axios from 'axios'
import { BASE_URL } from '../config/api'

// The public (non-secret) Application Setting values, loaded once and shared.
let promise = null
const load = () => {
  if (!promise) {
    promise = axios
      .get(`${BASE_URL}/api/app-settings/public`)
      .then((res) => (res.data?.status ? res.data.data : null))
      .catch(() => { promise = null; return null })
  }
  return promise
}

export const useAppSettings = () => {
  const [settings, setSettings] = useState(null)
  useEffect(() => {
    let alive = true
    load().then((data) => { if (alive) setSettings(data) })
    return () => { alive = false }
  }, [])
  return settings
}
