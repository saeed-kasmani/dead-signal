const K = STATE_OFFSETS
export const maps = [
  { name: 'Relay Station', sector: '07', setting: 'Rain  /  Industrial yard' },
  { name: 'Sunfall Ruins', sector: '12', setting: 'Dusk  /  Sandstone ruins' },
  { name: 'Frost Array', sector: '03', setting: 'Snow  /  Alpine base' },
]
export const guns = [
  {
    name: 'AR-30',
    type: 'Assault rifle',
    mode: 'AUTO',
    mag: K.MAG,
    stock: K.STOCK,
    size: 30,
    zoom: 0.32,
    kick: 0.73,
  },
  { name: 'P12', type: 'Pistol', mode: 'SIDEARM', mag: K.SIDE, size: 12, zoom: 0.23, kick: 1.05 },
  {
    name: 'VX-9',
    type: 'Submachine gun',
    mode: 'AUTO',
    mag: K.SMG_MAG,
    stock: K.SMG_AMMO,
    size: 40,
    zoom: 0.25,
    kick: 0.48,
  },
  {
    name: 'H-6',
    type: 'Pump shotgun',
    mode: 'PUMP',
    mag: K.PUMP_MAG,
    stock: K.PUMP_AMMO,
    size: 6,
    zoom: 0.19,
    kick: 1.65,
  },
  {
    name: 'M10',
    type: 'Marksman rifle',
    mode: 'SCOPED',
    mag: K.DMR_MAG,
    stock: K.DMR_AMMO,
    size: 10,
    zoom: 0.71,
    kick: 1.32,
  },
]
