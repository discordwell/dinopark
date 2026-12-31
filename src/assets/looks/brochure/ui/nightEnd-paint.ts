// The drawing is five units to a pixel. Give the edges to the silhouettes and
// keep the transitions in the air and water in broad, translucent steps.
export const black = '#05080e', tar = '#0b131c', tin = '#223542'
export const p = (ink: string, d: string, alpha = 1) =>
  `<path fill="${ink}"${alpha < 1 ? ` opacity="${alpha}"` : ''} d="${d}"/>`
export const at = (x: number, y: number, drawing: string, w = 1, h = w) =>
  `<g transform="translate(${x} ${y}) scale(${w} ${h})">${drawing}</g>`

// Work in the same flat inks in the browser and in the contact prints.
// The last few, smallest ellipses warm the centre of each light.
export function glow(ink: string, x: number, y: number, rx: number, ry: number, opacity: number, steps = 8) {
  let out = ''
  for (let i = steps; i > 0; i--) {
    const t = (i + 1) / (steps + 1)
    const a = Math.round(opacity * (1.55 - t) * 1000) / 1000
    out += `<ellipse cx="${x}" cy="${y}" rx="${Math.round(rx*t)}" ry="${Math.round(ry*t)}" fill="${ink}" opacity="${a}"/>`
  }
  return out
}

export const sky = p(black, 'M0 0H1600V1000H0Z') +
  glow('#56869b', 936, 567, 1000, 550, .066, 18) +
  p('#7994a3', 'M252 211L565 198 742 226 669 231 878 258 641 247ZM1139 335L1369 282 1433 292 1599 252V298L1352 337Z', .08)

// Three depths of water, a raking edge and a broken vertical reflection.
export function streetLight(x: number, y: number) {
  return at(x, y,
    glow('#e19850', 0, 0, 564, 131, .12, 10) +
    glow('#ffd788', -27, 0, 328, 58, .135) +
    glow('#f2934f', 5, 116, 132, 223, .075) +
    p('#fad387', 'M-283-11H-166L-138-5H-229ZM-98-51H20L-2-42H-118ZM55-30H179L135-22H67ZM67 33H274L217 43H155ZM-140 73H-59L-87 84H-170ZM-71 137H76L34 149H-88ZM-56 225H61L25 235H-44Z', .34) +
    p('#ffda90', 'M-43 27H25L6 41 57 47 39 60H-42L-26 48H-64ZM-29 84H54L8 95 27 103H-49L-41 93H-65ZM-36 116H18L44 125H-12ZM-36 163L11 159 24 172H-56ZM39 191H77V199H25ZM-81 281H-9L-32 290H-98Z', .5) +
    p('#fff1bc', 'M-52 40H-7V51H-60ZM13 55H42L33 63H7ZM-34 80H-12V89H-40ZM-30 137H12L-4 146H-45Z', .8) +
    p(tar, 'M-340 27L-216 19-167 30-227 36ZM116 10H218L186 19H101ZM-213 119L-89 113-69 122-140 135H-246ZM55 111L230 118 274 133 80 125ZM-36 186H56L9 197H-77Z', .54))
}

// Back of his head above a turned-up collar. The town and the pen share
// this viewpoint. Only the right-hand seam of the coat is in the light. The coat is the one
// whose sleeves he has seen all night (JACKET in ownhands/rig.ts), blue-black, not red.
export const back =
  p(black, 'M475 1008L490 732Q494 661 526 645L579 614 563 577 585 562 600 563 599 546Q584 543 583 517L576 512 584 505 578 484 586 463 578 468 601 444 593 440 631 429 622 422 656 428 673 423 673 432Q698 437 708 455L722 461 712 470 719 492 711 490 708 519 714 526 706 534 701 552 685 563 688 574 709 569 719 603 714 617 767 644Q797 654 804 708L842 1008Z') +
  p('#131820', 'M579 484L600 451 630 442 618 456 666 442 641 463 612 467 595 488 597 510 587 501ZM594 538L613 548 635 541 625 570 603 565Z') +
  p('#17242b', 'M607 571L647 581 684 608 690 645 741 656 762 707 720 688 735 771 718 880 683 955 668 754 603 686 649 703 624 628 591 604Z') +
  p('#0d161b', 'M500 794L515 681 529 653 585 623 568 579 608 565 644 580 667 604 674 677 701 702 682 699 716 743 720 838 683 787 713 889 692 1005H521L540 948 559 785 546 730 520 759Z') +
  p('#1b2a32', 'M606 609L633 602 687 637 727 670 707 722 677 670 594 653 566 655ZM754 664L784 665 816 842 831 931 793 875 761 834 742 740Z') +
  p('#4b4c49', 'M655 588L701 577 716 607 710 619 770 647 788 673 755 659 742 689 733 673 686 645 670 618 700 626 686 603ZM751 690L772 666 791 682 804 732 787 718 791 792 769 755 786 816 756 789Z') +
  p('#a88257', 'M681 580L711 568 721 603 710 621 701 593ZM721 618L779 648 794 668 756 651ZM784 681L797 674 808 725 799 731ZM801 772L812 782 821 844 810 821Z') +
  p('#a75a36', 'M699 450L719 462 711 472 720 492 708 489 703 517 715 527 705 536 699 552 685 560 693 536 684 517 693 522 698 482 673 454ZM660 507L671 499 679 511 669 539 659 535 668 517Z') +
  p('#ffbf69', 'M679 432L708 448 720 465 706 459 692 445ZM706 496L713 489 710 514 702 520ZM712 616L760 636 777 652 739 637ZM782 654L795 667 799 688 786 674Z') +
  p('#080d12', 'M512 703L585 674 637 681 566 693 552 709ZM678 727L702 733 728 764 734 719 748 690 745 761 763 843 732 814 749 888 722 867Z')
