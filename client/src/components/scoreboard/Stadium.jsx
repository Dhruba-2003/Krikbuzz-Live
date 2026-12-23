import React from 'react'
const list = (n, f) => Array.from({ length: n }, (_, k) => f(k))
export default React.memo(function Stadium() {
  return (
    <svg className="stadium" viewBox="0 0 850 300" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#102952" />
          <stop offset=".58" stopColor="#3984aa" />
          <stop offset=".8" stopColor="#fbaca0" />
        </linearGradient>
        <radialGradient id="flare">
          <stop stopColor="white" />
          <stop offset=".18" stopColor="#dcfbff" stopOpacity=".9" />
          <stop offset=".52" stopColor="#85d8ff" stopOpacity=".25" />
          <stop offset="1" stopColor="#76e5ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="shade">
          <stop stopColor="#09273b" />
          <stop offset=".32" stopColor="#09273b" stopOpacity=".97" />
          <stop offset=".75" stopColor="#09273b" stopOpacity=".05" />
        </linearGradient>
        <g id="tower">
          <path d="M-6 0L-14 206H14L6 0Z" fill="#1e405a" />
          {list(13, (k) => (
            <path key={k} d={'M-7 ' + k * 14 + 'l15 14h-15l15 -14'} stroke="#6796ad" fill="none" />
          ))}
          <rect x="-46" y="-18" width="92" height="36" fill="#7697af" />
          <circle r="130" fill="url(#flare)" />
          {list(48, (k) => (
            <circle key={k} cx={(k % 12) * 7.5 - 41} cy={Math.floor(k / 12) * 8 - 12} r="3.1" fill="white" />
          ))}
        </g>
        <pattern id="crowd" width="103" height="19" patternUnits="userSpaceOnUse">
          <rect width="103" height="19" fill="#142d4a" />
          {list(145, (k) => (
            <circle
              key={k}
              cx={(k * 37.58) % 103}
              cy={(k * k * 2.13) % 19}
              r={k % 4 === 1 ? 1 : 0.62}
              fill={['#6d97bf', '#cee5ec', '#fcc980', '#326da4', '#d45a42', '#6891cc'][k % 6]}
            />
          ))}
        </pattern>
      </defs>
      <path fill="url(#sky)" d="M0 0H850V300H0Z" />
      {list(52, (k) => (
        <rect
          key={k}
          x={280 + 12 * k}
          width="11"
          y={175 + Math.sin(k * 71) * 19}
          height="57"
          fill="#254669"
          opacity=".6"
        />
      ))}
      <use href="#tower" transform="translate(506 121) scale(.52) rotate(-6)" />
      <use href="#tower" transform="translate(758 64) rotate(9)" />
      <path fill="url(#crowd)" d="M0 125Q515 278 850 140V300H0Z" />
      {list(3, (k) => (
        <g key={k} transform={'translate(0 ' + k * 26 + ')'}>
          <path d="M0 125Q515 278 850 140" stroke="#113155" strokeWidth="10" fill="none" />
          <path
            d="M0 122Q515 275 850 137"
            stroke={k === 2 ? '#43ccd6' : '#bddff5'}
            strokeWidth="2.5"
            fill="none"
          />
        </g>
      ))}
      <path d="M355 161Q625 214 850 100L850 123Q620 220 355 161" fill="#0c2442" />
      {list(24, (k) => (
        <path
          key={k}
          d={'M' + (410 + k * 20) + ' ' + (179 - (k - 6) ** 2 * 0.264) + 'v25'}
          stroke="#102c4d"
          strokeWidth="2"
        />
      ))}
      <ellipse cx="530" cy="316" rx="416" ry="59" fill="#34805d" stroke="#a1cfcd" strokeWidth="2" />
      {list(9, (k) => (
        <ellipse
          key={k}
          cx="530"
          cy="316"
          rx={400 - k * 34}
          ry={54 - k * 5}
          fill="none"
          stroke="#7ac069"
          strokeOpacity=".38"
          strokeWidth="4"
        />
      ))}
      <path fill="url(#shade)" d="M0 0H850V300H0Z" />
    </svg>
  )
})
