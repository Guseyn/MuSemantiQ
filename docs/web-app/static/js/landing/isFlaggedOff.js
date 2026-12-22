/*
  Whether an element belongs to a feature flag that is off: it is marked
  data-feature="<name>", and the server didn't list that name as on in
  <html data-features> (see /css/features.css, which hides it). The tabs and the
  rail use this to leave such a slide or screen out of their counts.
*/
export default function isFlaggedOff(element) {
  const feature = element.dataset.feature
  if (!feature) {
    return false
  }
  const on = (document.documentElement.dataset.features || '').split(/\s+/)
  return !on.includes(feature)
}
