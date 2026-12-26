import type { ApparatusComponentId, PreviewMode } from '@/types/simulation'

interface SedimentationTankGraphicProps {
  mode: PreviewMode
  selectedComponent?: ApparatusComponentId
  onSelectComponent?: (id: ApparatusComponentId) => void
  dimensions?: {
    lengthM: number
    widthM: number
    depthM: number
    flowRateM3H: number
  }
  theme?: 'dark' | 'light'
}

function fmtDim(val: number, decimals = 2): string {
  return Number.isFinite(val) ? val.toFixed(decimals) : '—'
}

/**
 * High-precision engineering illustration & schematic of the continuous rectangular
 * sedimentation tank. Renders three authentic technical modes:
 * - 'concept': 2.5D transparent glass-and-steel apparatus cutaway
 * - 'schematic': Orthographic engineering elevation with live configuration dimensions
 * - 'labelled': Annotated component diagram synchronized with the inspector
 */
export function SedimentationTankGraphic({
  mode,
  selectedComponent,
  onSelectComponent,
  dimensions = { lengthM: 4, widthM: 2, depthM: 1.5, flowRateM3H: 24 },
  theme = 'dark',
}: SedimentationTankGraphicProps) {
  const isDark = theme === 'dark'
  const linePrimary = isDark ? '#DCE5EC' : '#17242A'
  const lineMuted = isDark ? '#70808C' : '#6A777D'
  const steelStroke = '#8999A5'
  const steelFill = isDark ? '#2C343D' : '#CFD8DE'
  const steelDark = isDark ? '#1D2329' : '#9AA7B0'
  const waterFill = isDark ? 'rgba(40, 117, 139, 0.34)' : 'rgba(40, 117, 139, 0.24)'
  const waterSurface = '#3A94AD'
  const sedimentColor = '#A3824D'
  const highlightStroke = '#4FA6B5'
  const highlightFill = isDark ? 'rgba(79, 166, 181, 0.16)' : 'rgba(23, 77, 86, 0.12)'
  const labelBg = isDark ? '#171B20' : '#FFFFFF'
  const labelBorder = isDark ? '#39424A' : '#B9C4BF'

  const isSelected = (id: ApparatusComponentId) => selectedComponent === id

  const handleSelect = (id: ApparatusComponentId) => {
    onSelectComponent?.(id)
  }

  const interactiveProps = (id: ApparatusComponentId, label: string) =>
    onSelectComponent
      ? {
          role: 'button' as const,
          tabIndex: 0,
          'aria-label': `Inspect ${label}`,
          style: { cursor: 'pointer' },
          onClick: () => handleSelect(id),
          onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              handleSelect(id)
            }
          },
        }
      : {}

  if (mode === 'concept') {
    return (
      <svg
        viewBox="0 0 920 520"
        width="100%"
        height="100%"
        role="img"
        aria-label="SettleLab rectangular sedimentation tank apparatus concept render showing transparent walls, steel supports, inlet baffle, blue-green water, settling particles, overflow weir, and sludge hopper"
      >
        <defs>
          <linearGradient id="slWaterGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B93AD" stopOpacity="0.42" />
            <stop offset="65%" stopColor="#28758B" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#1A4F5E" stopOpacity="0.48" />
          </linearGradient>
          <linearGradient id="slGlassRim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#DCE8EE" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#8999A5" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="slSludgeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A3824D" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#6D532B" stopOpacity="0.95" />
          </linearGradient>
          <marker
            id="slFlowArrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 1 2 L 8 5 L 1 8 z" fill="#4FA6B5" />
          </marker>
        </defs>

        {/* Ground datum & floor shadow */}
        <line x1="70" y1="452" x2="850" y2="452" stroke={lineMuted} strokeWidth="1" strokeDasharray="6 4" opacity="0.45" />

        {/* Structural Steel Support Frame (Rear Legs & Crossbeams) */}
        <g stroke={steelStroke} strokeWidth="1.5" fill={steelDark}>
          <rect x="206" y="294" width="12" height="158" />
          <rect x="734" y="246" width="12" height="162" />
          <line x1="212" y1="365" x2="740" y2="320" strokeDasharray="4 4" opacity="0.55" />
        </g>

        {/* Back Glass Wall (2.5D Isometric Top/Back Edge) */}
        <polygon
          points="155,148 225,104 755,104 685,148"
          fill="none"
          stroke={steelStroke}
          strokeWidth="1.25"
          opacity="0.75"
        />
        <polygon
          points="225,104 755,104 755,264 685,308 155,308 155,148"
          fill={isDark ? 'rgba(137, 153, 165, 0.04)' : 'rgba(23, 36, 42, 0.03)'}
          stroke={steelStroke}
          strokeWidth="1.1"
          opacity="0.65"
        />
        {/* Back water surface plane */}
        <polygon
          points="155,176 225,132 755,132 685,176"
          fill="rgba(58, 148, 173, 0.28)"
          stroke={waterSurface}
          strokeWidth="1.25"
        />

        {/* Pyramidal Sludge Collection Hopper (3D Isometric Cutaway) */}
        <g {...interactiveProps('sludge-hopper', 'Sludge Hopper')}>
          <polygon
            points="155,308 685,308 492,388 348,388"
            fill={isSelected('sludge-hopper') ? highlightFill : isDark ? '#1B2229' : '#D9E0E3'}
            stroke={isSelected('sludge-hopper') ? highlightStroke : steelStroke}
            strokeWidth={isSelected('sludge-hopper') ? '2.2' : '1.6'}
          />
          <polygon
            points="685,308 755,264 548,354 492,388"
            fill={isDark ? '#151A20' : '#C3CDD2'}
            stroke={isSelected('sludge-hopper') ? highlightStroke : steelStroke}
            strokeWidth="1.4"
          />
          {/* Accumulated sediment bed inside hopper */}
          <polygon
            points="275,356 565,356 492,388 348,388"
            fill="url(#slSludgeGrad)"
            stroke={sedimentColor}
            strokeWidth="1"
          />
        </g>

        {/* Sludge Discharge Outlet Pipe & Valve */}
        <g {...interactiveProps('sludge-discharge', 'Sludge Discharge Outlet')}>
          <rect
            x="404"
            y="388"
            width="32"
            height="48"
            fill={steelFill}
            stroke={isSelected('sludge-discharge') ? highlightStroke : steelStroke}
            strokeWidth={isSelected('sludge-discharge') ? '2.2' : '1.5'}
          />
          {/* Flange */}
          <rect x="396" y="405" width="48" height="7" rx="1" fill={steelDark} stroke={steelStroke} strokeWidth="1.2" />
          {/* Valve wheel */}
          <line x1="436" y1="422" x2="464" y2="422" stroke={sedimentColor} strokeWidth="3" />
          <line x1="464" y1="410" x2="464" y2="434" stroke={sedimentColor} strokeWidth="3.5" strokeLinecap="round" />
          {/* Horizontal drain stub */}
          <path d="M 404 436 H 496 V 450 H 390" fill="none" stroke={steelStroke} strokeWidth="1.4" />
        </g>

        {/* Settling Zone Water Volume (Front Face) */}
        <g {...interactiveProps('settling-zone', 'Settling Zone')}>
          <rect
            x="155"
            y="176"
            width="530"
            height="132"
            fill={isSelected('settling-zone') ? highlightFill : 'url(#slWaterGrad)'}
            stroke={isSelected('settling-zone') ? highlightStroke : 'none'}
            strokeWidth="1.8"
          />
          {/* Water side perspective */}
          <polygon
            points="685,176 755,132 755,264 685,308"
            fill="rgba(26, 79, 94, 0.34)"
          />
          {/* Streamlines & Stokes settling trajectories */}
          <g opacity="0.88">
            <path d="M 226 202 C 330 202, 460 204, 648 192" fill="none" stroke="#5EB6CC" strokeWidth="1.25" strokeDasharray="6 4" markerEnd="url(#slFlowArrow)" />
            <path d="M 226 238 C 340 238, 470 234, 648 214" fill="none" stroke="#5EB6CC" strokeWidth="1.15" strokeDasharray="6 4" markerEnd="url(#slFlowArrow)" />
            {/* Settling particle trajectories */}
            <path d="M 235 198 L 365 304" fill="none" stroke={sedimentColor} strokeWidth="1.2" strokeDasharray="3 3" opacity="0.85" />
            <path d="M 275 218 L 435 306" fill="none" stroke={sedimentColor} strokeWidth="1.2" strokeDasharray="3 3" opacity="0.75" />
            <path d="M 320 194 L 512 306" fill="none" stroke={sedimentColor} strokeWidth="1.1" strokeDasharray="3 3" opacity="0.7" />
          </g>
          {/* Suspended solid particles */}
          <g fill={sedimentColor}>
            {[
              [232, 198, 2.8], [248, 224, 2.4], [268, 206, 2.6], [288, 248, 2.8],
              [310, 228, 2.3], [328, 272, 2.9], [344, 202, 2.2], [362, 260, 2.7],
              [385, 286, 3.0], [398, 232, 2.2], [422, 275, 2.6], [448, 294, 2.9],
              [470, 242, 2.1], [492, 284, 2.5], [516, 296, 2.7], [545, 255, 1.9],
              [575, 280, 2.1], [610, 222, 1.6], [642, 200, 1.5],
            ].map(([cx, cy, r], idx) => (
              <circle key={idx} cx={cx} cy={cy} r={r} opacity={0.85} />
            ))}
          </g>
        </g>

        {/* Inlet Pipe, Valve & Distribution Baffle */}
        <g {...interactiveProps('inlet-baffle', 'Inlet and Distribution Baffle')}>
          {/* Feed pipe */}
          <rect
            x="56"
            y="188"
            width="102"
            height="24"
            fill={steelFill}
            stroke={isSelected('inlet-baffle') ? highlightStroke : steelStroke}
            strokeWidth={isSelected('inlet-baffle') ? '2.2' : '1.5'}
          />
          <rect x="74" y="192" width="84" height="16" fill="rgba(40, 117, 139, 0.52)" />
          {/* Inlet Flange & Flowmeter Dial */}
          <rect x="132" y="180" width="8" height="40" rx="1" fill={steelDark} stroke={steelStroke} strokeWidth="1.2" />
          <line x1="98" y1="188" x2="98" y2="168" stroke={steelStroke} strokeWidth="2" />
          <circle cx="98" cy="158" r="11" fill={isDark ? '#1A2026' : '#FFFFFF'} stroke={steelStroke} strokeWidth="1.5" />
          <line x1="98" y1="158" x2="104" y2="152" stroke="#4FA6B5" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M 38 200 H 72" stroke="#4FA6B5" strokeWidth="1.75" markerEnd="url(#slFlowArrow)" />
          {/* Distribution baffle inside tank */}
          <rect
            x="206"
            y="164"
            width="8"
            height="112"
            fill={isSelected('inlet-baffle') ? highlightStroke : steelFill}
            stroke={isSelected('inlet-baffle') ? highlightStroke : steelStroke}
            strokeWidth="1.3"
          />
          {/* Baffle slots */}
          {[184, 204, 224, 244].map((y) => (
            <rect key={y} x="207" y={y} width="6" height="9" fill={waterSurface} opacity="0.7" />
          ))}
        </g>

        {/* Effluent Overflow Weir & Clarified Outlet */}
        <g {...interactiveProps('outlet-weir', 'Effluent Outlet Weir')}>
          {/* Sharp-crested weir plate */}
          <polygon
            points="652,175 659,175 659,308 652,308"
            fill={isSelected('outlet-weir') ? highlightStroke : steelFill}
            stroke={isSelected('outlet-weir') ? highlightStroke : steelStroke}
            strokeWidth="1.4"
          />
          {/* Overflow water sheet */}
          <path
            d="M 652 175 C 664 175, 672 184, 672 204 V 230 H 685"
            fill="none"
            stroke="#5EB6CC"
            strokeWidth="3"
            opacity="0.85"
          />
          {/* Clarified outlet pipe */}
          <rect
            x="685"
            y="206"
            width="126"
            height="22"
            fill={steelFill}
            stroke={isSelected('outlet-weir') ? highlightStroke : steelStroke}
            strokeWidth={isSelected('outlet-weir') ? '2.2' : '1.5'}
          />
          <rect x="685" y="210" width="110" height="14" fill="rgba(58, 148, 173, 0.45)" />
          <rect x="742" y="199" width="8" height="36" rx="1" fill={steelDark} stroke={steelStroke} strokeWidth="1.2" />
          <path d="M 790 217 H 842" stroke="#5EB6CC" strokeWidth="1.75" markerEnd="url(#slFlowArrow)" />
        </g>

        {/* Front Transparent Tank Wall Rim & Structural Steel Support Legs */}
        <rect
          x="155"
          y="148"
          width="530"
          height="160"
          fill="url(#slGlassRim)"
          fillOpacity="0.1"
          stroke={linePrimary}
          strokeWidth="1.8"
          pointerEvents="none"
        />
        <line x1="155" y1="148" x2="225" y2="104" stroke={linePrimary} strokeWidth="1.5" pointerEvents="none" />
        <line x1="685" y1="148" x2="755" y2="104" stroke={linePrimary} strokeWidth="1.5" pointerEvents="none" />
        <line x1="685" y1="308" x2="755" y2="264" stroke={linePrimary} strokeWidth="1.5" pointerEvents="none" />
        <line x1="755" y1="104" x2="755" y2="264" stroke={linePrimary} strokeWidth="1.5" pointerEvents="none" />

        {/* Front Structural Steel Legs & Footplates */}
        <g stroke={steelStroke} strokeWidth="1.5" fill={steelFill}>
          <rect x="148" y="308" width="14" height="140" />
          <rect x="140" y="446" width="30" height="6" rx="1" fill={steelDark} />
          <rect x="678" y="308" width="14" height="140" />
          <rect x="670" y="446" width="30" height="6" rx="1" fill={steelDark} />
          {/* Steel collar rim */}
          <rect x="150" y="144" width="540" height="5" fill={steelDark} />
        </g>

        {/* Subtle Engineering Callouts */}
        <g fontFamily="var(--font-mono)" fontSize="11" fill={lineMuted}>
          <text x="36" y="172">FEED INLET (Q)</text>
          <text x="720" y="186">CLARIFIED EFFLUENT</text>
          <text x="515" y="428">SLUDGE DISCHARGE</text>
        </g>
      </svg>
    )
  }

  // Orthographic Engineering Schematic & Labelled Component View share an exact CAD elevation coordinate grid
  const showLabels = mode === 'labelled'

  return (
    <svg
      viewBox="0 0 920 520"
      width="100%"
      height="100%"
      role="img"
      aria-label={
        showLabels
          ? 'Labelled component view of the continuous rectangular sedimentation tank'
          : 'Orthographic engineering schematic of the continuous rectangular sedimentation tank'
      }
    >
      <defs>
        <marker
          id="slDimArrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 1 2 L 9 5 L 1 8 z" fill={lineMuted} />
        </marker>
        <marker
          id="slVecArrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 1 2 L 9 5 L 1 8 z" fill="#4FA6B5" />
        </marker>
        <marker
          id="slSettleArrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 1 2 L 9 5 L 1 8 z" fill={sedimentColor} />
        </marker>
      </defs>

      {/* Centerline / Datum */}
      <line x1="64" y1="452" x2="856" y2="452" stroke={lineMuted} strokeWidth="1" strokeDasharray="8 4 2 4" opacity="0.55" />

      {/* Structural Steel Support Columns */}
      <g stroke={steelStroke} strokeWidth="1.5" fill="none">
        <rect x="172" y="310" width="14" height="142" fill={steelDark} />
        <rect x="164" y="446" width="30" height="6" fill={steelFill} />
        <rect x="694" y="310" width="14" height="142" fill={steelDark} />
        <rect x="686" y="446" width="30" height="6" fill={steelFill} />
      </g>

      {/* Settling Zone (Rectangular Elevation) */}
      <g {...interactiveProps('settling-zone', 'Settling Zone')}>
        <rect
          x="180"
          y="156"
          width="520"
          height="154"
          fill={isSelected('settling-zone') ? highlightFill : waterFill}
          stroke={isSelected('settling-zone') ? highlightStroke : 'none'}
          strokeWidth="2"
        />
        {/* Water Surface */}
        <line x1="180" y1="156" x2="668" y2="156" stroke={waterSurface} strokeWidth="2.2" />
        <path d="M 412 148 L 420 156 L 428 148 Z" fill="none" stroke={waterSurface} strokeWidth="1.2" />

        {/* Horizontal Velocity & Ideal Settling Trajectory Vectors */}
        <line x1="250" y1="186" x2="338" y2="186" stroke="#4FA6B5" strokeWidth="1.4" markerEnd="url(#slVecArrow)" />
        <line x1="250" y1="186" x2="250" y2="238" stroke={sedimentColor} strokeWidth="1.4" markerEnd="url(#slSettleArrow)" />
        <line x1="250" y1="186" x2="496" y2="306" stroke={sedimentColor} strokeWidth="1.4" strokeDasharray="5 4" markerEnd="url(#slSettleArrow)" />

        <text x="292" y="178" fontFamily="var(--font-mono)" fontSize="11" fill="#4FA6B5">
          v_x
        </text>
        <text x="256" y="226" fontFamily="var(--font-mono)" fontSize="11" fill={sedimentColor}>
          v_s
        </text>
        <text x="366" y="236" fontFamily="var(--font-mono)" fontSize="11" fill={lineMuted}>
          SETTLING TRAJECTORY (η = min(1, v_s / v_0))
        </text>
      </g>

      {/* Tank Outer Walls */}
      <path
        d="M 180 124 V 310 M 700 124 V 310"
        stroke={linePrimary}
        strokeWidth="2.2"
        fill="none"
        pointerEvents="none"
      />

      {/* Inlet Pipe & Flow Distribution Baffle */}
      <g {...interactiveProps('inlet-baffle', 'Inlet and Distribution Baffle')}>
        <rect
          x="74"
          y="168"
          width="106"
          height="24"
          fill={isSelected('inlet-baffle') ? highlightFill : steelFill}
          stroke={isSelected('inlet-baffle') ? highlightStroke : linePrimary}
          strokeWidth={isSelected('inlet-baffle') ? '2.2' : '1.5'}
        />
        <line x1="146" y1="160" x2="146" y2="200" stroke={linePrimary} strokeWidth="2" />
        <path d="M 48 180 H 112" stroke="#4FA6B5" strokeWidth="1.8" markerEnd="url(#slVecArrow)" />
        {/* Baffle plate */}
        <rect
          x="222"
          y="142"
          width="9"
          height="124"
          fill={isSelected('inlet-baffle') ? highlightStroke : steelFill}
          stroke={isSelected('inlet-baffle') ? highlightStroke : linePrimary}
          strokeWidth="1.4"
        />
        {[164, 190, 216, 242].map((y) => (
          <line key={y} x1="222" y1={y} x2="231" y2={y} stroke={waterSurface} strokeWidth="4" />
        ))}
      </g>

      {/* Effluent Outlet Weir & Launder */}
      <g {...interactiveProps('outlet-weir', 'Effluent Outlet Weir')}>
        <rect
          x="664"
          y="156"
          width="8"
          height="154"
          fill={isSelected('outlet-weir') ? highlightStroke : steelFill}
          stroke={isSelected('outlet-weir') ? highlightStroke : linePrimary}
          strokeWidth={isSelected('outlet-weir') ? '2.2' : '1.4'}
        />
        <rect
          x="700"
          y="196"
          width="112"
          height="22"
          fill={isSelected('outlet-weir') ? highlightFill : steelFill}
          stroke={isSelected('outlet-weir') ? highlightStroke : linePrimary}
          strokeWidth={isSelected('outlet-weir') ? '2.2' : '1.5'}
        />
        <path d="M 762 207 H 834" stroke="#4FA6B5" strokeWidth="1.8" markerEnd="url(#slVecArrow)" />
      </g>

      {/* Sludge Hopper */}
      <g {...interactiveProps('sludge-hopper', 'Sludge Hopper')}>
        <polygon
          points="180,310 700,310 478,392 402,392"
          fill={isSelected('sludge-hopper') ? highlightFill : isDark ? '#1B2229' : '#E3E8EA'}
          stroke={isSelected('sludge-hopper') ? highlightStroke : linePrimary}
          strokeWidth={isSelected('sludge-hopper') ? '2.2' : '1.8'}
        />
        <polygon
          points="324,363 556,363 478,392 402,392"
          fill={sedimentColor}
          fillOpacity="0.68"
          stroke={sedimentColor}
          strokeWidth="1"
        />
      </g>

      {/* Sludge Discharge Outlet */}
      <g {...interactiveProps('sludge-discharge', 'Sludge Discharge Outlet')}>
        <rect
          x="426"
          y="392"
          width="28"
          height="46"
          fill={isSelected('sludge-discharge') ? highlightFill : steelFill}
          stroke={isSelected('sludge-discharge') ? highlightStroke : linePrimary}
          strokeWidth={isSelected('sludge-discharge') ? '2.2' : '1.5'}
        />
        <line x1="418" y1="412" x2="462" y2="412" stroke={linePrimary} strokeWidth="2.4" />
        {/* Valve symbol */}
        <polygon points="462,406 476,412 462,418" fill={sedimentColor} />
      </g>

      {/* Engineering Dimension Lines */}
      <g stroke={lineMuted} strokeWidth="1" fontFamily="var(--font-mono)" fontSize="11.5" fill={linePrimary}>
        {/* Length L */}
        <line x1="180" y1="86" x2="180" y2="118" />
        <line x1="700" y1="86" x2="700" y2="118" />
        <line x1="186" y1="96" x2="694" y2="96" markerStart="url(#slDimArrow)" markerEnd="url(#slDimArrow)" />
        <rect x="372" y="84" width="136" height="22" fill={labelBg} stroke={labelBorder} rx="2" />
        <text x="440" y="99" textAnchor="middle">
          L = {fmtDim(dimensions.lengthM)} m
        </text>

        {/* Liquid Depth H */}
        <line x1="710" y1="156" x2="758" y2="156" />
        <line x1="710" y1="310" x2="758" y2="310" />
        <line x1="746" y1="162" x2="746" y2="304" markerStart="url(#slDimArrow)" markerEnd="url(#slDimArrow)" />
        <rect x="756" y="224" width="106" height="22" fill={labelBg} stroke={labelBorder} rx="2" />
        <text x="809" y="239" textAnchor="middle">
          H = {fmtDim(dimensions.depthM)} m
        </text>

        {/* Feed Q & Width W Titleblock Strip */}
        <rect x="180" y="468" width="520" height="30" fill={labelBg} stroke={labelBorder} rx="2" />
        <text x="440" y="487" textAnchor="middle" fontSize="11">
          CONFIGURED GEOMETRY: L = {fmtDim(dimensions.lengthM)} m · W = {fmtDim(dimensions.widthM)} m · H ={' '}
          {fmtDim(dimensions.depthM)} m · Q = {fmtDim(dimensions.flowRateM3H, 1)} m³/h
        </text>
      </g>

      {/* Component Leader Lines & Numbered Callouts for Labelled View */}
      {showLabels && (
        <g fontFamily="var(--font-mono)" fontSize="11">
          {[
            {
              id: 'inlet-baffle' as const,
              code: '01',
              title: 'INLET & DISTRIBUTION BAFFLE',
              ax: 226,
              ay: 146,
              bx: 118,
              by: 118,
              anchor: 'end' as const,
            },
            {
              id: 'settling-zone' as const,
              code: '02',
              title: 'SETTLING ZONE (L × W × H)',
              ax: 440,
              ay: 170,
              bx: 440,
              by: 130,
              anchor: 'middle' as const,
            },
            {
              id: 'outlet-weir' as const,
              code: '03',
              title: 'EFFLUENT OVERFLOW WEIR',
              ax: 668,
              ay: 164,
              bx: 742,
              by: 120,
              anchor: 'start' as const,
            },
            {
              id: 'sludge-hopper' as const,
              code: '04',
              title: 'SLUDGE COLLECTION HOPPER',
              ax: 310,
              ay: 356,
              bx: 214,
              by: 392,
              anchor: 'end' as const,
            },
            {
              id: 'sludge-discharge' as const,
              code: '05',
              title: 'SLUDGE DISCHARGE OUTLET',
              ax: 454,
              ay: 418,
              bx: 540,
              by: 422,
              anchor: 'start' as const,
            },
          ].map((tag) => {
            const active = isSelected(tag.id)
            return (
              <g
                key={tag.id}
                {...interactiveProps(tag.id, tag.title)}
              >
                <polyline
                  points={`${tag.ax},${tag.ay} ${tag.bx},${tag.by}`}
                  fill="none"
                  stroke={active ? highlightStroke : lineMuted}
                  strokeWidth={active ? '1.8' : '1.1'}
                />
                <circle cx={tag.ax} cy={tag.ay} r="3.5" fill={active ? highlightStroke : linePrimary} />
                <text
                  x={tag.bx + (tag.anchor === 'start' ? 6 : tag.anchor === 'end' ? -6 : 0)}
                  y={tag.by - 4}
                  textAnchor={tag.anchor}
                  fill={active ? highlightStroke : linePrimary}
                  fontWeight={active ? 600 : 500}
                >
                  [{tag.code}] {tag.title}
                </text>
              </g>
            )
          })}
        </g>
      )}
    </svg>
  )
}
