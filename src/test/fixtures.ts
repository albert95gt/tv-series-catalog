import type { Show } from '../api/tvmaze'

export function makeShow(id: number, rating: number | null): Show {
  return {
    id,
    name: `Show ${id}`,
    url: `https://www.tvmaze.com/shows/${id}`,
    genres: ['Drama'],
    premiered: '2010-05-01',
    status: 'Ended',
    summary: `<p>Summary of show ${id}.</p>`,
    rating: { average: rating },
    image: null,
  }
}
