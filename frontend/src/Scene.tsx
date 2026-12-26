/** The opening picture: a small town at dusk, built from the landmarks HomeTrace can search for. */
export default function Scene() {
  return (
    <svg className="scene" viewBox="0 0 720 860" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#551518" />
          <stop offset="0.45" stopColor="#a83a2a" />
          <stop offset="0.8" stopColor="#ee8a3c" />
          <stop offset="1" stopColor="#f9c25c" />
        </linearGradient>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6b655" />
          <stop offset="1" stopColor="#b8482e" />
        </linearGradient>
        <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4d1417" />
          <stop offset="1" stopColor="#2a090c" />
        </linearGradient>
      </defs>

      <rect width="720" height="560" fill="url(#sky)" />
      <circle cx="452" cy="418" r="74" fill="#ffe3a3" />

      {/* Hills, far to near */}
      <path d="M0 440C70 400 120 372 190 384S300 452 372 430 520 356 596 372 690 420 720 414V600H0Z" fill="#c9532f" />
      <path d="M0 486C60 470 96 430 168 424S282 482 356 484 500 442 566 444 676 474 720 462V620H0Z" fill="#9b3529" />

      {/* Fort on the hill */}
      <path d="M92 432V398h12v9h12v-9h12v9h34v-30h10v9h10v-9h10v9h10v-9h10v41c-30-2-78 4-120 14Z" fill="#6c1f21" />
      <path d="M212 377v41l-9-1v-40Z" fill="#d9683a" />

      {/* Dam and lake */}
      <path d="M236 520C330 500 470 498 720 512V640H180Z" fill="url(#water)" />
      <path d="M560 470H720V548L548 540Z" fill="#7b2523" />
      <path d="M560 470H720V478H559Z" fill="#e98444" />
      <path d="M592 478l-4 64M626 478l-2 66M660 478v68M694 478l2 68" stroke="#4d1417" strokeWidth="6" />
      <path d="M404 540h96M424 556h60M388 576h120M430 594h44" stroke="#ffe3a3" strokeWidth="4" strokeLinecap="round" opacity="0.75" />

      {/* Near bank with the town */}
      <path d="M0 540C90 512 170 520 262 548S420 620 560 616 690 594 720 590V860H0Z" fill="url(#ground)" />

      {/* Temple */}
      <path d="M44 540V486h92v54ZM56 486c2-54 16-96 34-116 18 20 32 62 34 116Z" fill="#3a0e11" />
      <path d="M90 370c18 20 32 62 34 116h-13c-1-48-8-90-21-116ZM124 486h12v54h-12Z" fill="#c9532f" />
      <path d="M90 372V338M90 340l22 8-22 8Z" stroke="#3a0e11" strokeWidth="4" fill="#f6c500" />
      <path d="M80 540v-28a10 10 0 0 1 20 0v28Z" fill="#f9c25c" />

      {/* Water tower */}
      <path d="M176 536l8-86M224 540l-8-90M200 538v-88M180 500h40" stroke="#3a0e11" strokeWidth="6" />
      <path d="M166 404h68v38l-14 12h-40l-14-12ZM162 404l38-18 38 18Z" fill="#3a0e11" />
      <path d="M224 404h10v38l-14 12h-6l10-12Z" fill="#c9532f" />

      {/* Chimney and works */}
      <path d="M286 572V524l28-16v16l28-16v16l28-16v76Z" fill="#3a0e11" />
      <path d="M298 520l5-178h16l5 170Z" fill="#3a0e11" />
      <path d="M314 342h5l5 170-7 3Z" fill="#d9683a" />
      <path d="M311 330c-10-30 22-38 14-66s28-40 22-74" fill="none" stroke="#f3b27a" strokeWidth="15" strokeLinecap="round" opacity="0.22" />

      {/* Railway line, running to the horizon */}
      <path d="M548 860C520 760 440 690 330 648 250 618 130 610 0 616v-9c140-6 260 2 345 36 150 60 262 130 330 217Z" fill="#1d0608" />
      <path d="M572 860C532 762 452 696 338 650 256 618 130 608 0 613" fill="none" stroke="#f3a65a" strokeWidth="4" />
      <path d="M652 860C590 776 490 704 352 646 262 610 130 602 0 608" fill="none" stroke="#f3a65a" strokeWidth="4" />
    </svg>
  )
}
