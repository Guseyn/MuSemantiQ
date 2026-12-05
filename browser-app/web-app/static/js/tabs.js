/*
  The Preview and Code tabs of each example on the page.

  One listener on the document rather than one per tab list: the examples are
  inside <template>s that the loaders unwrap after this has run, so there is
  nothing to find yet when it does. A tab shows its panel and hides the other
  ones of its list; the arrow keys move between tabs, as the ARIA tabs pattern
  has it.
*/
function select (tab) {
  const tabs = [ ...tab.closest('[role="tablist"]').querySelectorAll('[role="tab"]') ]
  for (const one of tabs) {
    const selected = one === tab
    one.setAttribute('aria-selected', String(selected))
    one.tabIndex = selected ? 0 : -1
    document.getElementById(one.getAttribute('aria-controls')).hidden = !selected
  }
}

document.addEventListener('click', (event) => {
  const tab = event.target.closest('[role="tab"][aria-controls]')
  if (tab) {
    select(tab)
  }
})

document.addEventListener('keydown', (event) => {
  const tab = event.target.closest && event.target.closest('[role="tab"][aria-controls]')
  if (!tab || (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')) {
    return
  }
  const tabs = [ ...tab.closest('[role="tablist"]').querySelectorAll('[role="tab"]') ]
  const next = tabs[(tabs.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]
  select(next)
  next.focus()
})
