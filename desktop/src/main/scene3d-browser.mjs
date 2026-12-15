// Compiled into a local, self-contained program for the network-isolated painter.
import * as THREE from 'three'

window.THREE = THREE
const customDisposers = new Set()
let activeScene3dDisposer = null

window.registerCutroom3dCleanup = function (fn) {
  if (typeof fn === 'function') customDisposers.add(fn)
  return () => customDisposers.delete(fn)
}

window.disposeCutroom3d = function () {
  if (activeScene3dDisposer) {
    try {
      activeScene3dDisposer()
    } catch {
      // Ignore partial teardown errors on lost WebGL contexts.
    }
    activeScene3dDisposer = null
  }
  for (const fn of [...customDisposers]) {
    try {
      fn()
    } catch {
      // Ignore partial teardown errors on lost WebGL contexts.
    }
  }
  customDisposers.clear()
}

function geometry(g) {
  switch (g.kind) {
    case 'box':
      return new THREE.BoxGeometry(...g.size)
    case 'cylinder':
      return new THREE.CylinderGeometry(
        g.top,
        g.bottom,
        g.height,
        64,
        1,
        g.open,
      )
    case 'sphere':
      return new THREE.SphereGeometry(g.radius, 32, 24)
    case 'lathe':
      return new THREE.LatheGeometry(
        g.profile.map((p) => new THREE.Vector2(...p)),
        48,
      )
    case 'extrude':
      return new THREE.ExtrudeGeometry(
        new THREE.Shape(g.outline.map((p) => new THREE.Vector2(...p))),
        { depth: g.depth, bevelEnabled: false },
      )
    case 'lowpoly-mesh': {
      const mesh = new THREE.BufferGeometry()
      mesh.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(g.vertices.flat(), 3),
      )
      mesh.setIndex(g.indices)
      if (g.uv)
        mesh.setAttribute(
          'uv',
          new THREE.Float32BufferAttribute(g.uv.flat(), 2),
        )
      mesh.computeVertexNormals()
      return mesh
    }
  }
}

window.installCutroom3d = async function (
  model,
  assets,
  width,
  height,
  pixelWidth,
  pixelHeight,
) {
  const graph = new THREE.Scene()
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  })
  renderer.setSize(pixelWidth, pixelHeight, false)
  renderer.setClearColor(0, 0)
  const layer = document.createElement('div')
  layer.style.cssText = 'position:absolute;inset:0;pointer-events:none'
  // A 2D composited canvas keeps the frame visible when device-metrics
  // emulation scales the authored page; the WebGL canvas stays offscreen so
  // no per-frame PNG encode/decode is needed.
  const hud = document.createElement('canvas')
  hud.width = pixelWidth
  hud.height = pixelHeight
  hud.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
  layer.append(hud)
  const stage = document.getElementById('stage')
  stage.before(layer)
  const ctx = hud.getContext('2d')
  const textures = new Map()
  const loadedTextures = []
  window.__cutroom3dContextLost = false
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    window.__cutroom3dContextLost = true
  })
  async function texture(key) {
    if (!textures.has(key)) {
      const src = assets[key]
      if (
        typeof src !== 'string' ||
        !/^data:image\/(png|jpeg|webp);base64,/i.test(src)
      )
        throw new Error('3D 贴图加载失败 ' + key)
      textures.set(
        key,
        new THREE.TextureLoader().loadAsync(src).then((map) => {
          map.colorSpace = THREE.SRGBColorSpace
          loadedTextures.push(map)
          return map
        }),
      )
    }
    return textures.get(key)
  }
  for (const light of model.lights) {
    let lamp
    if (light.kind === 'hemisphere')
      lamp = new THREE.HemisphereLight(
        light.color,
        light.groundColor,
        light.intensity,
      )
    else if (light.kind === 'ambient')
      lamp = new THREE.AmbientLight(light.color, light.intensity)
    else {
      lamp = new THREE.DirectionalLight(light.color, light.intensity)
      lamp.position.fromArray(light.position)
    }
    graph.add(lamp)
  }
  const nodes = new Map()
  const arrows = []
  for (const part of model.parts) {
    const g = part.geometry
    let node
    if (!g || g.kind === 'arrow2d') node = new THREE.Group()
    else {
      const m = part.material ?? {}
      const opacity = m.opacity ?? 1
      const material = new THREE.MeshStandardMaterial({
        color: m.color ?? '#ffffff',
        metalness: m.metalness ?? 0,
        roughness: m.roughness ?? 0.55,
        opacity,
        transparent: opacity < 1,
        depthWrite: opacity >= 1,
        side: THREE.DoubleSide,
        map: m.textureAssetKey ? await texture(m.textureAssetKey) : null,
      })
      node = new THREE.Mesh(geometry(g), material)
    }
    nodes.set(part.id, node)
    node.name = part.id
    if (g?.kind === 'arrow2d') arrows.push({ node, part })
  }
  for (const p of model.parts)
    (p.parentId ? nodes.get(p.parentId) : graph).add(nodes.get(p.id))
  const aspect = width / height
  const camera =
    model.camera.kind === 'perspective'
      ? new THREE.PerspectiveCamera(40, aspect, 0.01, 100000)
      : new THREE.OrthographicCamera(-aspect, aspect, 1, -1, 0.01, 100000)
  const target = new THREE.Vector3()
  const point = new THREE.Vector3()
  function dispose() {
    for (const node of nodes.values()) {
      node.traverse((object) => {
        object.geometry?.dispose?.()
        const materials = Array.isArray(object.material)
          ? object.material
          : object.material
            ? [object.material]
            : []
        for (const material of materials) {
          material.map?.dispose?.()
          material.dispose?.()
        }
      })
    }
    for (const map of loadedTextures) map.dispose?.()
    loadedTextures.length = 0
    textures.clear()
    for (const lamp of Array.from(graph.children)) {
      if (lamp.isLight) lamp.dispose?.()
    }
    for (const [id] of nodes) nodes.delete(id)
    arrows.length = 0
    renderer.dispose()
    renderer.forceContextLoss()
    layer.remove()
    window.drawCutroom3d = undefined
  }
  activeScene3dDisposer = dispose
  window.drawCutroom3d = async (sample, show) => {
    if (window.__cutroom3dContextLost || renderer.getContext().isContextLost())
      throw new Error('webgl_context_lost')
    layer.hidden = !show
    if (!show) return
    stage.style.background = 'transparent'
    for (const p of sample.parts) {
      const node = nodes.get(p.id)
      node.position.fromArray(p.position)
      node.rotation.set(...p.rotation.map(THREE.MathUtils.degToRad))
      node.scale.fromArray(p.scale)
      node.visible = p.visible
    }
    const c = sample.camera
    camera.position.fromArray(c.position)
    target.fromArray(c.lookAt)
    camera.lookAt(target)
    if (camera.isPerspectiveCamera) camera.fov = c.fov
    else {
      const halfHeight =
        camera.position.distanceTo(target) *
        Math.tan(THREE.MathUtils.degToRad(c.fov / 2))
      camera.top = halfHeight
      camera.bottom = -halfHeight
      camera.left = -aspect * halfHeight
      camera.right = aspect * halfHeight
    }
    camera.updateProjectionMatrix()
    renderer.render(graph, camera)
    if (renderer.getContext().isContextLost())
      throw new Error('webgl_context_lost')
    ctx.clearRect(0, 0, pixelWidth, pixelHeight)
    ctx.globalAlpha = 1
    ctx.drawImage(renderer.domElement, 0, 0, pixelWidth, pixelHeight)
    for (const { part, node } of arrows) {
      let visible = true
      node.traverseAncestors((parent) => {
        if (!parent.visible) visible = false
      })
      if (!node.visible || !visible) continue
      node.getWorldPosition(point).project(camera)
      if (point.z < -1 || point.z > 1) continue
      const size = (part.geometry.size * pixelHeight) / 1080
      const x = ((point.x + 1) * pixelWidth) / 2,
        y = ((1 - point.y) * pixelHeight) / 2
      ctx.strokeStyle = part.material?.color ?? '#ffffff'
      ctx.globalAlpha = part.material?.opacity ?? 1
      ctx.lineWidth = Math.max(1, size / 8)
      ctx.lineCap = 'round'
      ctx.beginPath()
      for (let i = 0; i < 3; i++) {
        const at = x + (i * 1.6 + 0.4) * size
        ctx.moveTo(at, y)
        ctx.lineTo(at + size, y)
        ctx.lineTo(at + size * 0.6, y - size * 0.35)
        ctx.moveTo(at + size, y)
        ctx.lineTo(at + size * 0.6, y + size * 0.35)
      }
      ctx.stroke()
    }
  }
}
