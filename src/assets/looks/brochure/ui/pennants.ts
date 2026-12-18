import { cream, gold, navy, path, red, svg, teal } from './print.ts'

// Same convex cuts on the enamel and on the inspection card. Coordinates
// run from -12 to 12 across the cloth and down from the hanging bar.
type Point = [number, number]
type Shape = [string, Point[]]
const slab = (ink: string, x: number, y: number, w: number, h: number): Shape => [
  ink,
  [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ],
]
const oval = (ink: string, x: number, y: number, w: number, h: number, n = 12): Shape => [
  ink,
  Array.from({ length: n }, (_, i) => [
    x + w * Math.cos((i * 2 * Math.PI) / n),
    y + h * Math.sin((i * 2 * Math.PI) / n),
  ]),
]

export const cloth = [
  {
    field: teal,
    cuts: [
      slab(navy, -9, 4, 2, 8),
      slab(navy, 7, 4, 2, 8),
      [
        navy,
        [
          [-11, 7],
          [-8, 0],
          [8, 0],
          [11, 7],
        ],
      ],
      [
        cream,
        [
          [-9, 5.5],
          [-7, 1.5],
          [7, 1.5],
          [9, 5.5],
        ],
      ],
      [
        red,
        [
          [-5, 5.5],
          [-4, 1.5],
          [-1, 1.5],
          [-1, 5.5],
        ],
      ],
      [
        red,
        [
          [1, 5.5],
          [1, 1.5],
          [4, 1.5],
          [5, 5.5],
        ],
      ],
      // The walk stops short of the stand. Keep daylight between the two.
      [
        navy,
        [
          [-1, 7],
          [5, 7],
          [6, 11],
          [2, 14],
          [-5, 13],
        ],
      ],
      [
        cream,
        [
          [0, 7],
          [4, 7],
          [4, 11],
          [2, 12],
          [-2, 12],
        ],
      ],
      [
        navy,
        [
          [-11, 22],
          [-5, 15],
          [4, 16],
          [1, 20],
        ],
      ],
      [
        cream,
        [
          [-9, 21],
          [-5, 16],
          [2, 17],
          [0, 20],
        ],
      ],
    ],
  },
  {
    field: gold,
    cuts: [
      [
        navy,
        [
          [-9, 8],
          [9, 8],
          [11, 19],
          [-11, 19],
        ],
      ],
      oval(navy, 0, 7.5, 9, 5.5),
      oval(cream, 0, 7.5, 7.2, 3.5),
      oval('#b9c5b6', 0, 7, 6, 2.5),
      oval(cream, 0, 8, 5.2, 1.9),
      slab(navy, -11.4, 18, 22.8, 2),
      oval(cream, 0, 16.6, 2.1, 1.5, 7),
      ...[-1, 0, 1].map((i) => oval(cream, 2.6 * i, 13.5 + Math.abs(i), 1, 1.1, 6)),
    ],
  },
  {
    field: '#d1baff',
    cuts: [
      // A whole open eye looking down at the keeper lane's striped steel.
      [
        navy,
        [
          [-11.7, 6],
          [-4, 0],
          [4, 0],
          [11.7, 6],
          [4, 12],
          [-4, 12],
        ],
      ],
      [
        cream,
        [
          [-8.9, 6],
          [-3, 2],
          [3, 2],
          [8.9, 6],
          [3, 10],
          [-3, 10],
        ],
      ],
      oval(navy, 0, 6.7, 3.6, 3.6, 10),
      slab(navy, -11, 13.2, 22, 6.8),
      slab(navy, -8, 19, 2.7, 3),
      slab(navy, 5.3, 19, 2.7, 3),
      ...[-6.4, 0, 6.4].map((x): Shape => [
        gold,
        [
          [x - 3, 18.7],
          [x + 0.4, 18.7],
          [x + 3, 14.5],
          [x - 0.4, 14.5],
        ],
      ]),
    ],
  },
] satisfies { field: string; cuts: Shape[] }[]

function flag(index: number) {
  const { field, cuts } = cloth[index]!
  return svg(
    30,
    30,
    path(field, 'M2 1H28V29L15 24 2 29Z', 1.6) +
      cuts
        .map(([color, points]) =>
          path(color, 'M' + points.map(([x, y]) => [15 + x, 2 + y].join(' ')).join('L') + 'Z'),
        )
        .join(''),
    'lack',
  )
}

export const pennants = { path: flag(0), bowl: flag(1), eye: flag(2) }
