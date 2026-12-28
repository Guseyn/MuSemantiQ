import { BadRequestError } from './http.js'

const MAXIMAL_PAGE_LENGTH = 300

/** "/docs/" and "/docs" are one page, and so are "/" and "/index.html". The query is never kept. */
export default function pageOf(value) {
  const page = String(value || '').split(/[?#]/)[0]
  if (!page.startsWith('/') || page.length > MAXIMAL_PAGE_LENGTH) {
    throw new BadRequestError('page is a path, like /docs')
  }
  return page.replace(/^\/index\.html$/, '/').replace(/(.)\/+$/, '$1')
}
