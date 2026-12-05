// Reading the keyboard for the walk controls.

/**
 * The physical key, as event.code names it. Some input methods and remote or
 * virtual keyboards leave code empty, which would silently drop the key, so
 * rebuild it from the character then.
 */
export function physical(event: KeyboardEvent): string {
  if (event.code && event.code !== 'Unidentified') return event.code
  if (/^[a-z]$/i.test(event.key)) return `Key${event.key.toUpperCase()}`
  return event.key === ' ' ? 'Space' : event.key
}
