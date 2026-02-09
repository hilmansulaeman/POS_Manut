'use client'

import { useEffect } from 'react'

export default function ForceVisibleInputs() {
  useEffect(() => {
    const apply = (root: ParentNode = document) => {
      try {
        const els = root.querySelectorAll('input, textarea, select')
        els.forEach((el) => {
          if (!el.classList.contains('force-visible-input')) {
            el.classList.add('force-visible-input')
          }
        })
      } catch (e) {
        // ignore
      }
    }

    apply()

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.addedNodes && m.addedNodes.length) {
          m.addedNodes.forEach((node) => {
            if (node instanceof Element) {
              if (node.matches && (node.matches('input') || node.matches('textarea') || node.matches('select'))) {
                node.classList.add('force-visible-input')
              } else {
                apply(node)
              }
            }
          })
        }
      }
    })

    observer.observe(document.body, { childList: true, subtree: true })

    // also re-apply on focus in case styles are toggled
    const reapplyOnFocus = () => apply()
    window.addEventListener('focusin', reapplyOnFocus)

    return () => {
      observer.disconnect()
      window.removeEventListener('focusin', reapplyOnFocus)
    }
  }, [])

  return null
}
