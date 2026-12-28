import { streamSuccessResponse } from './lib/http.js'
import { expiredSessionCookie } from './lib/session.js'

// DELETE /analytics/session
export default async function ({ stream }) {
  streamSuccessResponse(stream, { signedOut: true }, { 'set-cookie': expiredSessionCookie() })
}
