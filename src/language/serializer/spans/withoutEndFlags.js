'use strict'

/**
 * A span's mark without the flags that say which end it is.
 */
export default function withoutEndFlags (mark) {
  const { finish, after, ...rest } = mark
  return rest
}
