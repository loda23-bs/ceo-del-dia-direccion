// 16 personajes originales: animales con atuendo de ejecutivo, dibujados en SVG.
// Cada avatar es un string SVG (sirve para <img> y para dibujarlo en canvas).

export interface AvatarDef { id: string; nombre: string; svg: string }

const traje = (saco: string, corbata: string, tipo: 'corbata' | 'moño' | 'ninguna' = 'corbata', camisa = '#ffffff') => `
  <path d="M22 200 Q26 150 100 142 Q174 150 178 200 Z" fill="${saco}"/>
  <path d="M78 146 L100 190 L122 146 Q100 140 78 146 Z" fill="${camisa}"/>
  <path d="M78 146 L92 176 L84 150 Z M122 146 L108 176 L116 150 Z" fill="rgba(0,0,0,.18)"/>
  ${tipo === 'corbata' ? `<path d="M94 150 L106 150 L109 160 L104 163 L110 192 L100 200 L90 192 L96 163 L91 160 Z" fill="${corbata}"/>` : ''}
  ${tipo === 'moño' ? `<path d="M100 156 L82 146 L82 166 Z M100 156 L118 146 L118 166 Z" fill="${corbata}"/><circle cx="100" cy="156" r="5" fill="${corbata}"/>` : ''}`

const ojos = (y = 92, sep = 18, r = 9, pupila = 4.5, color = '#1f1235') => `
  <circle cx="${100 - sep}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${100 + sep}" cy="${y}" r="${r}" fill="#fff"/>
  <circle cx="${100 - sep + 1.5}" cy="${y + 1}" r="${pupila}" fill="${color}"/><circle cx="${100 + sep + 1.5}" cy="${y + 1}" r="${pupila}" fill="${color}"/>
  <circle cx="${100 - sep + 3}" cy="${y - 1.5}" r="1.6" fill="#fff"/><circle cx="${100 + sep + 3}" cy="${y - 1.5}" r="1.6" fill="#fff"/>`

const lentes = (y = 92, sep = 18, r = 13, color = '#111827') => `
  <circle cx="${100 - sep}" cy="${y}" r="${r}" fill="rgba(255,255,255,.15)" stroke="${color}" stroke-width="4"/>
  <circle cx="${100 + sep}" cy="${y}" r="${r}" fill="rgba(255,255,255,.15)" stroke="${color}" stroke-width="4"/>
  <path d="M${100 - sep + r} ${y} Q100 ${y - 6} ${100 + sep - r} ${y}" stroke="${color}" stroke-width="4" fill="none"/>`

const sonrisa = (y = 120, w = 12, color = '#1f1235') => `<path d="M${100 - w} ${y} Q100 ${y + 10} ${100 + w} ${y}" stroke="${color}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`

const marco = (bg: string, contenido: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><clipPath id="c"><circle cx="100" cy="100" r="100"/></clipPath></defs><g clip-path="url(#c)"><rect width="200" height="200" fill="${bg}"/><circle cx="100" cy="230" r="150" fill="rgba(255,255,255,.12)"/>${contenido}</g></svg>`

export const AVATARES: AvatarDef[] = [
  {
    id: 'tiburon', nombre: 'Tiburón con corbata',
    svg: marco('#38bdf8', `
      <path d="M100 18 L120 52 L84 52 Z" fill="#475569"/>
      <ellipse cx="100" cy="95" rx="56" ry="50" fill="#64748b"/>
      <ellipse cx="100" cy="118" rx="40" ry="24" fill="#e2e8f0"/>
      ${ojos(84, 22, 8, 4.5)}
      <path d="M72 112 L80 120 L88 112 L96 120 L104 112 L112 120 L120 112 L128 120" stroke="#1e293b" stroke-width="3" fill="#fff" stroke-linejoin="round"/>
      <path d="M48 100 l-8 -4 M48 108 l-9 0 M152 100 l8 -4 M152 108 l9 0" stroke="#334155" stroke-width="3"/>
      ${traje('#1e293b', '#dc2626')}`),
  },
  {
    id: 'buho', nombre: 'Búho con lentes',
    svg: marco('#a78bfa', `
      <path d="M58 52 L66 22 L82 48 Z M142 52 L134 22 L118 48 Z" fill="#7c4a1e"/>
      <ellipse cx="100" cy="96" rx="52" ry="52" fill="#92562a"/>
      <ellipse cx="100" cy="112" rx="34" ry="30" fill="#f5deb3"/>
      <circle cx="80" cy="90" r="17" fill="#fbbf24"/><circle cx="120" cy="90" r="17" fill="#fbbf24"/>
      ${ojos(90, 20, 11, 6)}
      ${lentes(90, 20, 15)}
      <path d="M94 106 L106 106 L100 120 Z" fill="#f59e0b"/>
      ${traje('#4c1d95', '#facc15')}`),
  },
  {
    id: 'leon', nombre: 'León con traje',
    svg: marco('#fb923c', `
      <g fill="#b45309">${Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2
        return `<circle cx="${100 + Math.cos(a) * 52}" cy="${92 + Math.sin(a) * 50}" r="22"/>`
      }).join('')}</g>
      <circle cx="68" cy="56" r="11" fill="#f59e0b"/><circle cx="132" cy="56" r="11" fill="#f59e0b"/>
      <circle cx="100" cy="94" r="44" fill="#fbbf24"/>
      ${ojos(86, 16, 8, 4.5)}
      <ellipse cx="100" cy="114" rx="20" ry="14" fill="#fde68a"/>
      <path d="M92 106 L108 106 L100 114 Z" fill="#7c2d12"/>
      ${sonrisa(120, 9, '#7c2d12')}
      ${traje('#111827', '#7c3aed')}`),
  },
  {
    id: 'zorro', nombre: 'Zorro con portafolio',
    svg: marco('#34d399', `
      <path d="M54 70 L58 22 L90 52 Z M146 70 L142 22 L110 52 Z" fill="#ea580c"/>
      <path d="M60 60 L62 34 L80 52 Z M140 60 L138 34 L120 52 Z" fill="#fed7aa"/>
      <path d="M50 80 Q100 30 150 80 Q150 120 100 140 Q50 120 50 80 Z" fill="#f97316"/>
      <path d="M62 98 Q100 92 138 98 Q128 128 100 140 Q72 128 62 98 Z" fill="#fff7ed"/>
      ${ojos(86, 20, 7.5, 4)}
      <circle cx="100" cy="122" r="6" fill="#1f1235"/>
      ${traje('#0f766e', '#f59e0b')}
      <rect x="126" y="166" width="46" height="32" rx="5" fill="#78350f"/><rect x="140" y="159" width="18" height="9" rx="3" fill="none" stroke="#78350f" stroke-width="4"/>
      <rect x="126" y="178" width="46" height="4" fill="#fbbf24"/>`),
  },
  {
    id: 'panda', nombre: 'Panda con laptop',
    svg: marco('#f472b6', `
      <circle cx="58" cy="54" r="18" fill="#111827"/><circle cx="142" cy="54" r="18" fill="#111827"/>
      <circle cx="100" cy="94" r="50" fill="#f8fafc"/>
      <ellipse cx="80" cy="90" rx="14" ry="17" fill="#111827" transform="rotate(-20 80 90)"/>
      <ellipse cx="120" cy="90" rx="14" ry="17" fill="#111827" transform="rotate(20 120 90)"/>
      <circle cx="81" cy="90" r="5" fill="#fff"/><circle cx="119" cy="90" r="5" fill="#fff"/>
      <ellipse cx="100" cy="112" rx="8" ry="5" fill="#111827"/>
      ${sonrisa(122, 8)}
      ${traje('#334155', '#22c55e')}
      <path d="M56 170 L144 170 L156 196 L44 196 Z" fill="#cbd5e1"/><rect x="62" y="150" width="76" height="22" rx="3" fill="#94a3b8"/>
      <circle cx="100" cy="161" r="4" fill="#e2e8f0"/>`),
  },
  {
    id: 'aguila', nombre: 'Águila directora',
    svg: marco('#60a5fa', `
      <path d="M52 92 Q48 40 100 36 Q152 40 148 92 Q140 136 100 140 Q60 136 52 92 Z" fill="#f8fafc"/>
      <path d="M60 80 Q100 60 140 80" stroke="#cbd5e1" stroke-width="6" fill="none"/>
      ${ojos(88, 20, 8, 4.5, '#78350f')}
      <path d="M78 78 L94 84 M122 78 L106 84" stroke="#1f2937" stroke-width="4" stroke-linecap="round"/>
      <path d="M86 102 Q100 94 114 102 Q114 120 100 132 Q104 118 86 108 Z" fill="#f59e0b"/>
      ${traje('#78350f', '#1d4ed8')}`),
  },
  {
    id: 'oso', nombre: 'Oso con chaleco',
    svg: marco('#fbbf24', `
      <circle cx="58" cy="52" r="18" fill="#78350f"/><circle cx="142" cy="52" r="18" fill="#78350f"/>
      <circle cx="58" cy="52" r="9" fill="#d6a77a"/><circle cx="142" cy="52" r="9" fill="#d6a77a"/>
      <circle cx="100" cy="94" r="50" fill="#92400e"/>
      ${ojos(86, 18, 7.5, 4.5)}
      <ellipse cx="100" cy="116" rx="24" ry="18" fill="#d6a77a"/>
      <ellipse cx="100" cy="108" rx="9" ry="6" fill="#1f1235"/>
      ${sonrisa(120, 8)}
      ${traje('#1f2937', '#be123c', 'corbata', '#e5e7eb')}
      <path d="M60 200 L66 158 L84 150 L100 196 L116 150 L134 158 L140 200 Z" fill="#7f1d1d"/>
      <circle cx="100" cy="176" r="2.5" fill="#fde68a"/><circle cx="100" cy="188" r="2.5" fill="#fde68a"/>`),
  },
  {
    id: 'conejo', nombre: 'Conejo con moño',
    svg: marco('#c084fc', `
      <ellipse cx="78" cy="34" rx="13" ry="38" fill="#f1f5f9" transform="rotate(-10 78 34)"/>
      <ellipse cx="122" cy="34" rx="13" ry="38" fill="#f1f5f9" transform="rotate(10 122 34)"/>
      <ellipse cx="78" cy="36" rx="6" ry="28" fill="#fbcfe8" transform="rotate(-10 78 36)"/>
      <ellipse cx="122" cy="36" rx="6" ry="28" fill="#fbcfe8" transform="rotate(10 122 36)"/>
      <circle cx="100" cy="100" r="46" fill="#f8fafc"/>
      ${ojos(94, 17, 8, 4.5)}
      <circle cx="74" cy="114" r="7" fill="#fbcfe8"/><circle cx="126" cy="114" r="7" fill="#fbcfe8"/>
      <path d="M94 110 L106 110 L100 117 Z" fill="#ec4899"/>
      <rect x="95" y="120" width="10" height="9" rx="2" fill="#fff" stroke="#cbd5e1"/>
      ${traje('#581c87', '#f43f5e', 'moño')}`),
  },
  {
    id: 'pinguino', nombre: 'Pingüino de esmoquin',
    svg: marco('#22d3ee', `
      <ellipse cx="100" cy="94" rx="52" ry="54" fill="#111827"/>
      <path d="M66 96 Q66 66 92 70 Q100 76 108 70 Q134 66 134 96 Q134 136 100 140 Q66 136 66 96 Z" fill="#f8fafc"/>
      ${ojos(92, 15, 7, 4)}
      <path d="M88 106 L112 106 L100 122 Z" fill="#f59e0b"/>
      ${traje('#0b0b12', '#111827', 'moño')}
      <circle cx="100" cy="176" r="3" fill="#111827"/><circle cx="100" cy="188" r="3" fill="#111827"/>`),
  },
  {
    id: 'tortuga', nombre: 'Tortuga con gafete',
    svg: marco('#a3e635', `
      <ellipse cx="100" cy="98" rx="46" ry="50" fill="#4ade80"/>
      <ellipse cx="100" cy="74" rx="30" ry="14" fill="#22c55e"/>
      ${ojos(92, 18, 9, 5)}
      <circle cx="74" cy="112" r="6" fill="#86efac"/><circle cx="126" cy="112" r="6" fill="#86efac"/>
      ${sonrisa(118, 14, '#14532d')}
      ${traje('#365314', '#0ea5e9')}
      <rect x="128" y="164" width="30" height="22" rx="3" fill="#fff"/><rect x="132" y="168" width="10" height="10" fill="#0ea5e9"/>
      <rect x="144" y="169" width="11" height="3" fill="#94a3b8"/><rect x="144" y="175" width="9" height="3" fill="#94a3b8"/>
      <path d="M143 164 L128 146" stroke="#0ea5e9" stroke-width="3"/>`),
  },
  {
    id: 'gato', nombre: 'Gato con diadema telefónica',
    svg: marco('#f87171', `
      <path d="M54 76 L58 28 L92 52 Z M146 76 L142 28 L108 52 Z" fill="#6b7280"/>
      <path d="M62 64 L64 40 L82 54 Z M138 64 L136 40 L118 54 Z" fill="#fda4af"/>
      <circle cx="100" cy="96" r="48" fill="#9ca3af"/>
      ${ojos(90, 19, 9, 3, '#15803d')}
      <path d="M95 106 L105 106 L100 112 Z" fill="#f472b6"/>
      <path d="M100 112 Q94 120 88 116 M100 112 Q106 120 112 116" stroke="#374151" stroke-width="2.5" fill="none"/>
      <path d="M60 108 L36 104 M60 114 L36 116 M140 108 L164 104 M140 114 L164 116" stroke="#374151" stroke-width="2"/>
      <path d="M54 92 Q54 40 100 40 Q146 40 146 92" stroke="#111827" stroke-width="6" fill="none"/>
      <rect x="44" y="84" width="14" height="22" rx="5" fill="#111827"/><rect x="142" y="84" width="14" height="22" rx="5" fill="#111827"/>
      <path d="M50 106 Q56 128 82 126" stroke="#111827" stroke-width="3" fill="none"/><circle cx="84" cy="126" r="4" fill="#111827"/>
      ${traje('#1e3a8a', '#f59e0b')}`),
  },
  {
    id: 'perro', nombre: 'Perro con café',
    svg: marco('#fcd34d', `
      <ellipse cx="54" cy="90" rx="16" ry="34" fill="#78350f" transform="rotate(15 54 90)"/>
      <ellipse cx="146" cy="90" rx="16" ry="34" fill="#78350f" transform="rotate(-15 146 90)"/>
      <circle cx="100" cy="92" r="46" fill="#d97706"/>
      <circle cx="82" cy="86" r="14" fill="#fde68a"/>
      ${ojos(86, 18, 7.5, 4.5)}
      <ellipse cx="100" cy="116" rx="22" ry="16" fill="#fde68a"/>
      <ellipse cx="100" cy="106" rx="9" ry="6" fill="#1f1235"/>
      <path d="M96 124 Q100 136 104 124 Z" fill="#f43f5e"/>
      ${traje('#334155', '#0ea5e9')}
      <rect x="132" y="160" width="26" height="32" rx="4" fill="#fff"/><path d="M158 168 Q170 172 158 182" stroke="#fff" stroke-width="5" fill="none"/>
      <rect x="132" y="168" width="26" height="8" fill="#16a34a"/>
      <path d="M140 152 Q144 146 140 140 M150 152 Q154 146 150 140" stroke="rgba(255,255,255,.8)" stroke-width="2.5" fill="none"/>`),
  },
  {
    id: 'elefante', nombre: 'Elefante analista',
    svg: marco('#818cf8', `
      <ellipse cx="50" cy="90" rx="30" ry="38" fill="#94a3b8"/><ellipse cx="150" cy="90" rx="30" ry="38" fill="#94a3b8"/>
      <ellipse cx="50" cy="90" rx="18" ry="26" fill="#f9a8d4"/><ellipse cx="150" cy="90" rx="18" ry="26" fill="#f9a8d4"/>
      <circle cx="100" cy="88" r="44" fill="#a8b3c4"/>
      ${ojos(82, 18, 7, 4)}
      ${lentes(82, 18, 12, '#1e293b')}
      <path d="M90 100 Q88 130 96 150 Q104 156 110 148 Q104 128 110 100 Z" fill="#a8b3c4"/>
      ${traje('#0f172a', '#e11d48')}`),
  },
  {
    id: 'mono', nombre: 'Mono con tableta',
    svg: marco('#2dd4bf', `
      <circle cx="52" cy="94" r="18" fill="#7c2d12"/><circle cx="148" cy="94" r="18" fill="#7c2d12"/>
      <circle cx="52" cy="94" r="10" fill="#fed7aa"/><circle cx="148" cy="94" r="10" fill="#fed7aa"/>
      <circle cx="100" cy="90" r="46" fill="#9a3412"/>
      <path d="M66 96 Q66 64 86 68 Q100 76 114 68 Q134 64 134 96 Q134 132 100 134 Q66 132 66 96 Z" fill="#fed7aa"/>
      ${ojos(88, 14, 7, 4)}
      <circle cx="95" cy="106" r="2.5" fill="#7c2d12"/><circle cx="105" cy="106" r="2.5" fill="#7c2d12"/>
      ${sonrisa(116, 12, '#7c2d12')}
      ${traje('#075985', '#facc15')}
      <rect x="40" y="152" width="44" height="40" rx="6" fill="#1f2937" transform="rotate(-10 62 172)"/>
      <rect x="45" y="157" width="34" height="28" rx="3" fill="#38bdf8" transform="rotate(-10 62 172)"/>
      <path d="M50 178 L58 170 L64 174 L74 162" stroke="#fff" stroke-width="2.5" fill="none" transform="rotate(-10 62 172)"/>`),
  },
  {
    id: 'koala', nombre: 'Koala de moño',
    svg: marco('#4ade80', `
      <circle cx="54" cy="66" r="26" fill="#9ca3af"/><circle cx="146" cy="66" r="26" fill="#9ca3af"/>
      <circle cx="54" cy="66" r="15" fill="#f1f5f9"/><circle cx="146" cy="66" r="15" fill="#f1f5f9"/>
      <circle cx="100" cy="96" r="46" fill="#a1a1aa"/>
      ${ojos(90, 20, 7, 4)}
      <ellipse cx="100" cy="108" rx="13" ry="17" fill="#27272a"/>
      ${sonrisa(130, 8)}
      ${traje('#3f3f46', '#06b6d4', 'moño')}`),
  },
  {
    id: 'jirafa', nombre: 'Jirafa de corbata',
    svg: marco('#f9a8d4', `
      <path d="M82 46 L80 22 M118 46 L120 22" stroke="#b45309" stroke-width="6" stroke-linecap="round"/>
      <circle cx="80" cy="20" r="7" fill="#7c2d12"/><circle cx="120" cy="20" r="7" fill="#7c2d12"/>
      <ellipse cx="62" cy="62" rx="14" ry="8" fill="#fbbf24" transform="rotate(-25 62 62)"/>
      <ellipse cx="138" cy="62" rx="14" ry="8" fill="#fbbf24" transform="rotate(25 138 62)"/>
      <ellipse cx="100" cy="86" rx="40" ry="48" fill="#fbbf24"/>
      <circle cx="74" cy="60" r="7" fill="#c2410c"/><circle cx="126" cy="66" r="6" fill="#c2410c"/><circle cx="118" cy="46" r="5" fill="#c2410c"/>
      <circle cx="70" cy="104" r="5" fill="#c2410c"/><circle cx="132" cy="100" r="6" fill="#c2410c"/>
      ${ojos(78, 16, 7, 4)}
      <ellipse cx="100" cy="112" rx="24" ry="18" fill="#fde68a"/>
      <circle cx="92" cy="108" r="3" fill="#7c2d12"/><circle cx="108" cy="108" r="3" fill="#7c2d12"/>
      ${sonrisa(120, 9, '#7c2d12')}
      <rect x="86" y="128" width="28" height="20" fill="#fbbf24"/>
      ${traje('#065f46', '#f43f5e')}`),
  },
]

export const avatarPorId = (id: string | null | undefined) => AVATARES.find((a) => a.id === id) ?? AVATARES[0]
export const avatarUrl = (id: string | null | undefined) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatarPorId(id).svg)
