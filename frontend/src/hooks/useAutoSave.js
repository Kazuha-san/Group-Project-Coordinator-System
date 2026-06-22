import { useState, useEffect, useCallback, useRef } from 'react'

/**
 * Hook for auto-saving form input to localStorage
 * @param {string} key - Unique key for localStorage
 * @param {any} initialValue - Initial value if nothing saved
 * @param {number} debounceMs - Debounce delay in ms (default: 1000)
 * @returns [value, setValue, clearSaved]
 */
export function useAutoSave(key, initialValue, debounceMs = 1000) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved !== null ? JSON.parse(saved) : initialValue
    } catch {
      return initialValue
    }
  })

  const timeoutRef = useRef(null)
  const isInitialMount = useRef(true)

  // Load from localStorage on mount (already done in initial state, but this ensures fresh load)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(key)
      if (saved !== null) {
        const parsed = JSON.parse(saved)
        // Only update if value changed and it's not the initial mount
        if (!isInitialMount.current && parsed !== value) {
          setValue(parsed)
        }
      }
    } catch (e) {
      console.warn('useAutoSave: failed to load saved value', e)
    }
    isInitialMount.current = false
  }, [key])

  // Debounced save to localStorage
  const setValueWithSave = useCallback((newValue) => {
    setValue(newValue)
    
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    
    // Set new timeout for debounced save
    timeoutRef.current = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(newValue))
      } catch (e) {
        console.warn('useAutoSave: failed to save value', e)
      }
    }, debounceMs)
  }, [key, debounceMs])

  // Clear saved data
  const clearSaved = useCallback(() => {
    try {
      localStorage.removeItem(key)
    } catch (e) {
      console.warn('useAutoSave: failed to clear saved value', e)
    }
  }, [key])

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  return [value, setValueWithSave, clearSaved]
}

export default useAutoSave