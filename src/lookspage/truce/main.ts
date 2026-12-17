import { assetSpec } from '../../contract/asset-names.ts'

const params = new URLSearchParams(location.search)
if (params.get('view') === 'lab') {
  const { lab } = await import('./lab.ts')
  await lab(assetSpec('animal.compy').clips.includes('warn') && !params.has('original'))
} else await import('./animals.ts')
