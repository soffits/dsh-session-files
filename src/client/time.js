export function timeFormatter(locale, now = () => new Date()) {
  const clock = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' })
  const day = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' })
  const dated = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' })
  return (time) => {
    const date = new Date(time)
    if (typeof time !== 'number' || Number.isNaN(date.getTime())) return undefined
    const today = now()
    const text = date.toDateString() === today.toDateString()
      ? clock.format(date)
      : date.getFullYear() === today.getFullYear() ? day.format(date) : dated.format(date)
    return { iso: date.toISOString(), text }
  }
}
