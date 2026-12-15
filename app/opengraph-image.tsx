import { ogContentType, ogSize, renderOgImage } from '../src/lib/og-card'

export const alt = 'DealRadar – tilbud som tåler et nærmere blikk'
export const size = ogSize
export const contentType = ogContentType

export default function OpenGraphImage() {
  return renderOgImage('Tilbud som tåler et nærmere blikk', 'Norske deals vurdert med pris og historikk')
}
