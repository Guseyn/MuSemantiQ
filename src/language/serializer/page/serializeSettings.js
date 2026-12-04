'use strict'

/**
 * A page's styles or midi settings, each as `<name> is <value>`, by the table of
 * `commands` for its kind. Keys the table does not know, and empty values, are
 * not written.
 */
export default function serializeSettings (values, commands) {
  return Object.entries(values || {})
    .filter(([ key, value ]) => commands[key] && value !== undefined && value !== null && value !== '')
    .map(([ key, value ]) => `${commands[key]} is ${value}`)
}
