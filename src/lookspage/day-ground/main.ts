const name = new URLSearchParams(location.search).get('print')
if (name) (await import('./photo.ts')).expose(name)
export {}
