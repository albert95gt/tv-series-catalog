const ratingFormat = new Intl.NumberFormat('uk-UA', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

export function formatRating(rating: number): string {
  return ratingFormat.format(rating)
}

// UTC, because the date has no time: a local time zone could shift it by one day.
const dateFormat = new Intl.DateTimeFormat('uk-UA', { dateStyle: 'long', timeZone: 'UTC' })

// normalizeShow guarantees only that the value starts with a 4-digit year.
// Without a full, real date only the year is shown.
export function formatPremiered(premiered: string): string {
  const date = new Date(`${premiered}T00:00:00Z`)
  // Date can roll an impossible day over ("2008-02-31" becomes March 2), so compare back.
  const isRealDate = !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === premiered
  return isRealDate ? dateFormat.format(date) : premiered.slice(0, 4)
}
