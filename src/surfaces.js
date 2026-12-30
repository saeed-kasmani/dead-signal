import * as T from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import sky from '../assets/sky.webp'
import aggregate from '../assets/concrete_floor_worn_02_Diffuse.webp'
import aggregateN from '../assets/concrete_floor_worn_02_nor_gl.webp'
import wetness from '../assets/wet.webp'
import cement from '../assets/concrete_wall_009_Diffuse.webp'
import cementN from '../assets/concrete_wall_009_nor_gl.webp'
import plate from '../assets/metal_plate_02_Diffuse.webp'
import plateN from '../assets/metal_plate_02_nor_gl.webp'

const loader = new T.TextureLoader()
function surface(file, x = 1, y = x, linear = false) {
  const map = loader.load(file)
  map.wrapT = map.wrapS = T.RepeatWrapping
  map.repeat.set(x, y)
  if (!linear) map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
const floorN = surface(aggregateN, 8, 8, true),
  patches = surface(wetness, 4, 4, true)
const sheet = surface(plate),
  sheetN = surface(plateN, 1, 1, true)
const skyMap = surface(sky)
skyMap.mapping = T.EquirectangularReflectionMapping
export const floor = new T.MeshStandardMaterial({
  color: 0x607da8,
  map: surface(aggregate, 8),
  normalMap: floorN,
  normalScale: new T.Vector2(0.45, 0.45),
  roughnessMap: patches,
  roughness: 0.69,
  metalness: 0.18,
})
export const wall = new T.MeshStandardMaterial({
  color: 0xa8b4bf,
  map: surface(cement, 6, 1),
  normalMap: surface(cementN, 6, 1, true),
  normalScale: new T.Vector2(1.3, 1.3),
  roughness: 0.78,
})
export const barrier = new T.MeshStandardMaterial({
  color: 0x99a2aa,
  map: surface(aggregate, 1, 0.55),
  normalMap: surface(aggregateN, 1, 0.55, true),
  normalScale: new T.Vector2(0.82, 0.82),
  roughness: 0.69,
})
export function paint(tint, roughness = 0.57, metalness = 0.32) {
  const m = new T.MeshStandardMaterial({
    color: tint,
    map: sheet,
    normalMap: sheetN,
    normalScale: new T.Vector2(0.5, 0.5),
    roughness,
    metalness,
  })
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `float wear=texture2D(map,vMapUv).r;
     float scuff=texture2D(map,vMapUv*vec2(2.5,1.2)+.41).r;
     diffuseColor.rgb *= clamp(0.15 + wear * 5.3,0.25,1.65);
     diffuseColor.rgb+=metalness * vec3(.095,.088,.077) * smoothstep(.21,.48,scuff);
     `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+(.15-wear)*.62,.17,1.);
    `,
      )
  }
  return m
}
export function atmosphere(scene, overlay, campaign) {
  scene.background = skyMap
  scene.environment = overlay.environment = skyMap
  scene.environmentIntensity = 0.35
  overlay.environmentIntensity = 0.69
  scene.backgroundRotation.y = 2.23
  scene.environmentRotation.y = overlay.environmentRotation.y = 2.23
  scene.backgroundIntensity = 0.97
  // Distort the reflected scene only where water collects. The regular
  // concrete beneath still receives shadows and shows through dry spots.
  if (!campaign && !matchMedia('(pointer:coarse)').matches) {
    const water = new Reflector(new T.PlaneGeometry(60, 60), {
      textureWidth: 640,
      textureHeight: 360,
      clipBias: 0.001,
      multisample: 0,
      shader: {
        uniforms: {
          ...Reflector.ReflectorShader.uniforms,
          normalTex: { value: null },
          wetTex: { value: null },
        },
        vertexShader: `
          varying vec4 reflection;
          varying vec2 vUv;
          uniform mat4 textureMatrix;
          void main(){
            reflection=textureMatrix*vec4(position,1.);
            vUv=uv;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`,
        fragmentShader: `
          varying vec4 reflection;
          varying vec2 vUv;
          uniform sampler2D tDiffuse,normalTex,wetTex;
          void main(){
            vec2 N=texture2D(normalTex,vUv*8.).rg-.5;
            float grit=texture2D(wetTex,vUv*4.).r;
            float basin=texture2D(wetTex,vUv*1.57).r;
            float wet=1.-smoothstep(.729,.766,basin*.67+grit*.33);
            vec2 st=reflection.xy/reflection.w+N*vec2(.028,.093);
            vec3 light=texture2D(tDiffuse,st).rgb;
            float fresnel=smoothstep(0.,6.,reflection.w);
            gl_FragColor=vec4(light,(.14+wet*.52)*fresnel);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      },
    })
    water.material.uniforms.normalTex.value = floorN
    water.material.uniforms.wetTex.value = patches
    water.material.transparent = true
    water.material.depthWrite = false
    water.renderOrder = -1
    water.rotation.x = -Math.PI / 2
    water.position.y = 0.004
    scene.add(water)
  }
  const mist = new T.BufferGeometry()
  const drops = []
  for (let i = 0; i < 3100; i++) {
    const x = Math.random() * 60 - 30,
      y = Math.random() * 18,
      z = Math.random() * 60 - 30
    drops.push(x, y, z, x + 0.032, y - 0.29, z + 0.018)
  }
  mist.setAttribute('position', new T.Float32BufferAttribute(drops, 3))
  const rain = new T.LineSegments(
    mist,
    new T.LineBasicMaterial({ color: 0xc3d8ed, transparent: true, opacity: 0.18, depthWrite: false }),
  )
  rain.frustumCulled = false
  scene.add(rain)
  return (dt, motion, eye) => {
    rain.position.set(eye.x, 0, eye.z)
    rain.visible = motion
    if (!motion) return
    const a = mist.attributes.position
    for (let i = 0; i < a.count; i += 2) {
      const height = a.getY(i) - dt * 13
      let x = a.getX(i) + dt * 1.44
      if (height < 0) x = Math.random() * 60 - 30
      const y = height < 0 ? height + 18 : height
      a.setXY(i, x, y)
      a.setXY(i + 1, x + 0.032, y - 0.29)
    }
    a.needsUpdate = true
  }
}
