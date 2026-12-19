export const views = [
  'station-250', 'station-100', 'station-40', 'station-20', 'station-7',
  'wide', 'pair-100', 'shelter-250', 'rear-100', 'shelter-40', 'shelter-22', 'door-0', 'door-2', 'door-4',
  ...['heliconia', 'rosette'].flatMap(plant => ['white', 'red'].flatMap(light =>
    ['20', '40', '40-study'].map(d => `${plant}-${light}-${d}`))),
]
