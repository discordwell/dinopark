/**
 * How wide each letter of the bar's two types is, in thousandths of the type's size, read from public/type (Barlow 500 and 700, Nunito Sans at 500 and 700): so that a test can say without a
 * page whether a line fits the bar (newsFits.test.ts). A letter that is not here counts as a whole em.
 */
const LETTERS = ' !$%&\'()+,-./0123456789:;?ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz’“”…−é'
const table = (numbers: string): ReadonlyMap<string, number> => { const all = numbers.split(' ').map(Number); return new Map([...LETTERS].map((c, i) => [c, all[i]!])) }

const WIDTHS = {
  A: {
    news: table('200 295 495 808 619 141 272 272 468 227 360 238 395 507 309 480 471 505 471 472 431 478 463 291 260 438 533 540 530 544 515 487 535 560 240 507 541 488 623 587 542 522 516 533 507 507 559 529 762 526 514 476 471 492 470 492 478 326 483 487 233 227 467 213 742 487 490 497 497 341 437 322 485 445 659 449 432 408 155 294 294 735 468 477'),
    alarm: table('200 311 508 795 654 169 329 329 462 238 370 247 444 511 319 499 487 544 488 488 451 490 482 319 274 479 577 545 536 547 511 490 540 554 246 518 558 499 631 590 547 531 527 543 520 526 554 555 783 553 546 485 487 505 486 505 492 342 498 497 237 235 491 227 755 497 503 508 508 354 457 335 496 478 698 488 464 416 196 358 358 780 462 490'),
  },
  B: {
    news: table('260 233 600 933 701 226 326 326 600 233 427 233 290 600 600 600 600 600 600 600 600 600 600 233 233 447 733 679 674 747 586 551 729 764 262 331 634 548 858 741 771 637 771 673 618 607 731 694 1104 655 601 593 533 587 465 587 534 340 590 572 237 241 508 301 861 572 560 587 587 365 483 358 565 518 844 530 517 466 233 405 405 700 600 534'),
    alarm: table('270 248 600 945 726 242 358 358 600 248 434 248 313 600 600 600 600 600 600 600 600 600 600 248 248 459 744 688 679 762 597 562 736 773 281 355 664 562 868 748 785 652 785 686 631 621 738 713 1113 672 618 605 547 600 472 600 542 364 604 585 255 259 536 319 877 585 576 600 600 392 488 384 579 527 853 546 526 474 248 443 443 745 600 542'),
  },
} as const

/** Pixels of a text in a look's type at its size (look's `size` for the news, `large` for the alarm). */
export const wideIn = (look: 'A' | 'B', what: 'news' | 'alarm', px: number) => (text: string): number => {
  let sum = 0
  for (const c of text) sum += WIDTHS[look][what].get(c) ?? 1000
  return (sum * px) / 1000
}
