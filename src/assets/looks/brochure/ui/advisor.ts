import { brick, cream, dot, gold, lemon, line, mint, navy, path, red, sea, svg, teal } from './print.ts'

const skin = '#ffa66e', shadow = '#cf6242', hair = '#153246', light = '#ffce91', lip = '#723731'

// Keep the turn of the jaw, frames, bridge registered between impressions.
const bust =
  dot(gold, 80, 80, 78) +
  path(lemon, 'M80 96 7 55Q10 46 16 39ZM80 96 36 16Q46 9 57 6ZM80 96 98 5Q110 8 119 14ZM80 96 145 38Q151 47 154 56ZM80 96 157 85L154 103ZM80 96 4 96L3 78Z') +
  // Flared lapels, club tie and enamel pin.
  path(mint, 'M20 130Q24 116 44 111L59 105 102 104 126 114Q135 118 139 131A78 78 0 0 1 20 130Z', 3) +
  path(cream, 'M24 127Q29 117 45 113L58 109 77 155Q45 154 24 127M101 109L123 115Q135 119 137 130Q120 150 94 154Z') +
  path(sea, 'M50 114 58 101 104 100 116 116 98 155Q86 158 77 156Z') +
  path(skin, 'M59 85 98 95 99 116 88 130 58 113Z', 3) +
  path(shadow, 'M60 90 97 99 98 116 91 124Q71 120 60 104Z') +
  path(red, 'M80 128 96 127 94 136 99 154 83 157 87 137Z', 2) +
  path(brick, 'M87 137 94 135 94 139 86 142Z') +
  path(teal, 'M54 107 88 126 76 137 53 117ZM88 126 102 111 104 136Z', 2) +
  path(cream, 'M58 103 80 156 57 149 44 132 55 126 39 121 48 111ZM102 105 119 120 108 125 118 131 106 149 96 155Z', 2) +
  dot(gold, 38, 133, 5, 1.7) +
  // Pencil, exposed behind the near ear.
  path(red, 'M51 85 16 48 22 43 56 81Z', 3) +
  path(cream, 'M21 52 26 47 30 51 25 56Z') +
  path(hair, 'M46 92C36 77 23 55 40 38Q34 28 46 17L49 23C64 5 89 6 102 14Q120 12 124 28Q134 32 121 54L99 58 57 100Z', 3) +
  path(sea, 'M43 51Q41 33 78 28Q62 36 60 45L64 33ZM56 26Q75 4 106 20Q86 17 73 24L85 16Z') +
  path(skin, 'M57 51Q65 37 71 27Q94 33 113 29Q123 40 122 59L121 88Q118 101 105 111Q101 116 86 114L65 105Q56 100 52 89C36 93 30 64 46 66Q52 66 54 72Z', 3.5) +
  path(shadow, 'M55 74 59 52Q65 39 72 29L80 31Q61 56 65 82Q66 101 87 113L66 104Q57 98 53 87L44 86Q34 76 41 70Q48 65 55 74') +
  line(lip, 2.5, 'M42 75Q46 71 50 80L47 81') +
  path(light, 'M72 54 83 39 106 38 111 50 96 57ZM102 80 118 73 117 86 106 88Z') +
  path(shadow, 'M61 70Q69 98 90 78L98 86 106 81Q120 91 124 69Z') +
  // Spectacles. The far lens is foreshortened.
  path(cream, 'M59 68C59 49 92 49 92 68S59 88 59 68M101 66C101 48 127 48 127 66S101 85 101 66') +
  line(navy, 4, 'M47 64 60 66M92 65Q96 62 101 64M59 68C59 49 92 49 92 68S59 88 59 68M101 66C101 48 127 48 127 66S101 85 101 66') +
  path(shadow, 'M92 70 92 85 104 83 101 80Z') +
  line(lip, 2.6, 'M96 69 103 81 96 84') +
  path(shadow, 'M81 103 101 103Q91 108 81 103')

function portrait(brows: string, eyes: string, mouth: string) {
  return svg(160, 160, bust + line(hair, 5, brows) + eyes + mouth + dot('none', 80, 80, 78, 4))
}
function gaze(dx: number, dy: number) {
  return [78, 116].map((x, i) =>
    dot(hair, x + dx, 68 - 2 * i + dy, 5.5) + dot(cream, x + 1 + dx, 66 - 2 * i + dy, 1.6),
  ).join('')
}

export const advisor = {
  neutral: portrait(
    'M65 49Q74 43 85 47M106 46Q113 41 120 45',
    gaze(0, 0),
    line(lip, 3.6, 'M78 92Q88 100 105 92'),
  ),
  pleased: portrait(
    'M66 46Q74 38 85 43M105 43Q113 37 119 42',
    line(hair, 4.2, 'M68 70Q75 60 84 69M107 68Q114 59 121 67'),
    path(lip, 'M73 88Q87 94 108 88Q103 104 92 104Q81 104 73 88') +
    path(cream, 'M78 91Q92 95 104 91L101 96Q92 99 81 95Z'),
  ),
  dry: portrait(
    'M67 45Q76 33 87 40M105 49 119 47',
    gaze(2, 1) + path(cream, 'M64 59H87V68H64ZM105 57H123V66H105Z') +
    line(hair, 3.8, 'M66 67 86 68M106 66H122'),
    line(lip, 3.8, 'M75 87Q79 95 90 95L105 94'),
  ),
  concerned: portrait(
    'M65 51Q79 49 86 41M104 42Q110 47 120 48',
    gaze(-2, 2) + line(hair, 3.1, 'M67 67 84 64M107 62 120 65'),
    line(lip, 3.8, 'M80 96Q91 91 104 96'),
  ),
}
