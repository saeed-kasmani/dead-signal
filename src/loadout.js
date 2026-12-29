import { guns, maps } from './catalog.js'
import relay from '../assets/map-0.webp'
import ruins from '../assets/map-1.webp'
import frost from '../assets/map-2.webp'
import ar from '../assets/weapon-0.webp'
import pistol from '../assets/weapon-1.webp'
import smg from '../assets/weapon-2.webp'
import pump from '../assets/weapon-3.webp'
import dmr from '../assets/weapon-4.webp'

export function loadout(cfg, save) {
  const $ = (id) => document.getElementById(id)
  if (!guns[cfg.gun]) cfg.gun = 0
  if (!maps[cfg.map]) cfg.map = 0
  function sync() {
    for (const button of document.querySelectorAll('[data-slot]')) {
      button.setAttribute('aria-pressed', cfg[button.dataset.slot] === Number(button.value))
    }
    $('siteName').textContent = maps[cfg.map].name.toUpperCase()
    $('siteNo').textContent = maps[cfg.map].sector
    $('kitName').textContent = guns[cfg.gun].name
    $('chosen').textContent = maps[cfg.map].name + '   /   ' + guns[cfg.gun].name
    document.title = 'Dead Signal — ' + maps[cfg.map].name
  }
  function row(items, pictures, slot) {
    items.forEach((item, i) => {
      const btn = document.createElement('button')
      btn.dataset.slot = slot
      btn.value = i
      btn.type = 'button'
      const img = new Image()
      img.draggable = false
      img.alt = ''
      img.src = pictures[i]
      const name = document.createElement('span'),
        detail = document.createElement('small')
      name.textContent = item.name
      detail.textContent = item.setting ?? item.type
      btn.append(img, name, detail)
      if (slot === 'gun') btn.title = item.name + ' · ' + item.size + ' rounds'
      btn.onclick = () => {
        cfg[slot] = i
        save()
        sync()
      }
      $(slot + 'List').append(btn)
    })
  }
  row(maps, [relay, ruins, frost], 'map')
  row(guns, [ar, pistol, smg, pump, dmr], 'gun')
  sync()
}
