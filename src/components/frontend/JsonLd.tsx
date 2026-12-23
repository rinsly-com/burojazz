import React from 'react'

const SCRIPT_ESCAPES: Record<string, string> = {
  '&': '\\u0026',
  '<': '\\u003c',
  '>': '\\u003e',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
}

export function jsonForScript(data: unknown): string {
  return JSON.stringify(data).replace(/[&<>\u2028\u2029]/g, (ch) => SCRIPT_ESCAPES[ch] ?? ch)
}

/**
 * Renders one `<script type="application/ld+json">` tag. `data` may be a single
 * JSON-LD object or an array of them (both are valid top-level JSON-LD).
 */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonForScript(data) }}
    />
  )
}
