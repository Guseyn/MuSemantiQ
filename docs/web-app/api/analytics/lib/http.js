import body from '#docs-nodes/body.js'

const MAX_JSON_BODY_SIZE_IN_MB = 0.01

export class BadRequestError extends Error {
  constructor(message, statusCode = 400) {
    super(message)
    this.name = 'BadRequestError'
    this.statusCode = statusCode
  }
}

export async function jsonBody(stream) {
  let json
  try {
    const rawBody = await body(stream, { maxSize: MAX_JSON_BODY_SIZE_IN_MB })
    json = JSON.parse(rawBody.toString('utf-8'))
  } catch (error) {
    throw new BadRequestError('The body is not JSON, or it is too long')
  }
  if (json === null || typeof json !== 'object') {
    throw new BadRequestError('The body is not a JSON object')
  }
  return json
}

export function streamSuccessResponse(stream, obj, headers = {}) {
  stream.respond({
    ':status': 200,
    'content-type': 'application/json',
    'cache-control': 'no-store',
    ...headers
  })
  stream.end(JSON.stringify(obj))
}

export function streamEmptyResponse(stream) {
  stream.respond({ ':status': 204, 'cache-control': 'no-store' })
  stream.end()
}

export function streamErrorResponse(stream, error) {
  const isExpected = error instanceof BadRequestError
  if (!isExpected) {
    console.error('[analytics]', error)
  }
  stream.respond({
    ':status': isExpected ? error.statusCode : 500,
    'content-type': 'application/json',
    'cache-control': 'no-store'
  })
  stream.end(JSON.stringify({ error: isExpected ? error.message : 'Something went wrong' }))
}
