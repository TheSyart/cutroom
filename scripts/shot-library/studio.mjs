// The white model contains no project media. All distances use the same world units as paths.mjs.
import * as T from '../../desktop/node_modules/three/build/three.module.js'
import { RoundedBoxGeometry } from '../../desktop/node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { pose, radius, target, track } from './paths.mjs'
const pi = Math.PI
export function studio(canvas, id) {
  const scene = new T.Scene()
  const cam = new T.PerspectiveCamera(
    35,
    canvas.width / canvas.height,
    0.04,
    125,
  )
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
  })
  renderer.setSize(canvas.width, canvas.height, false)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const road = id === 'CAM10' || id === 'CAM11',
    tunnel = id === 'CAM13' || id === 'CAM14'
  scene.background = new T.Color(0xd6dadd)
  scene.fog = new T.FogExp2(0xdee1e1, road ? 0.026 : tunnel ? 0.031 : 0.022)
  const mats = new Map()
  function finish(color) {
    if (color.isMaterial) return color
    if (!mats.has(color))
      mats.set(
        color,
        new T.MeshStandardMaterial({
          color,
          roughness: 0.74,
          metalness: 0.015,
        }),
      )
    return mats.get(color)
  }
  const milk = 0xf4f3ee,
    stone = 0xd6d7d4,
    porcelain = 0xffffff,
    gray = 0xa6aaaa
  const satin = new T.MeshStandardMaterial({
    color: 0xfaf9f4,
    roughness: 0.33,
    metalness: 0.08,
  })
  const mesh = (g, m, x, y, z, group = scene) => {
    const node = new T.Mesh(g, finish(m))
    node.castShadow = node.receiveShadow = true
    node.position.set(x, y, z)
    group.add(node)
    return node
  }
  const box = (x, y, z, w, h, d, col = milk, bevel = 0, group = scene) => {
    const geo = bevel
      ? new RoundedBoxGeometry(w, h, d, 2, bevel)
      : new T.BoxGeometry(w, h, d)
    return mesh(geo, col, x, y, z, group)
  }
  function cylinder(x, y, z, r, h, col = milk, group = scene) {
    return mesh(new T.CylinderGeometry(r, r, h, 64), col, x, y, z, group)
  }
  function orb(x, y, z, r) {
    return mesh(new T.SphereGeometry(r, 80, 56), satin, x, y, z)
  }
  function contact(x, y, z, w, d, opacity = 0.36, group = scene) {
    const pad = document.createElement('canvas')
    pad.width = pad.height = 128
    const p = pad.getContext('2d')
    const g = p.createRadialGradient(64, 64, 4, 64, 64, 64)
    g.addColorStop(0, '#20252a')
    g.addColorStop(0.45, '#22293191')
    g.addColorStop(1, '#27282b00')
    p.fillStyle = g
    p.fillRect(0, 0, 128, 128)
    const m = new T.MeshBasicMaterial({
      map: new T.CanvasTexture(pad),
      depthWrite: false,
      transparent: true,
      opacity,
    })
    const pad3 = mesh(new T.PlaneGeometry(w, d), m, x, y, z, group)
    pad3.castShadow = pad3.receiveShadow = false
    pad3.rotation.x = -pi / 2
  }
  const sky = new T.HemisphereLight(0xf5f8ff, 0xdce1e2, 1.3)
  const sun = new T.DirectionalLight(0xfff8e9, 1.72)
  const bounce = new T.DirectionalLight(0xe4ecff, 0.46)
  sun.position.set(-8, 12, 6)
  bounce.position.set(4, 5, -9)
  sun.castShadow = true
  const area = road ? 26 : tunnel ? 18 : 12
  Object.assign(sun.shadow.camera, {
    left: -area,
    right: area,
    top: area,
    bottom: -area,
    near: 0.5,
    far: 65,
  })
  sun.shadow.bias = -0.00022
  sun.shadow.normalBias = 0.014
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 3.5
  scene.add(sun, sun.target, bounce, sky)
  const floor = box(0, -0.15, 0, 96, 0.3, 96, 0xe4e4e0)
  floor.castShadow = false
  function column(x, z, r, h) {
    cylinder(x, h / 2, z, r, h)
    contact(x, 0.004, z, 3.9 * r, 3.9 * r)
    cylinder(x, 0.075, z, r + 0.041, 0.15, stone)
    cylinder(x, 0.156, z, r + 0.026, 0.021, gray)
    cylinder(x, h - 0.05, z, r + 0.015, 0.1, porcelain)
  }
  function plinth(x, z, r, h) {
    cylinder(x, h * 0.5, z, r, h, stone)
    contact(x, 0.008, z, r * 3.2, r * 3.2)
    cylinder(x, h - 0.018, z, r + 0.044, 0.116, milk)
    cylinder(x, h - 0.089, z, r + 0.003, 0.031, gray)
  }
  function wall(x, z, count) {
    for (let j = 0; j < count; j++)
      box(x + j * 0.67, 3.6, z, 0.31, 7.2, 0.6, stone, 0.012)
  }
  let vehicle = null
  if (road) {
    const strip = (w, off, y, col) => {
      const vertices = [],
        indices = []
      for (let i = 0; i <= 156; i++) {
        let a = track(-33 + i * 0.46)
        for (let dx of [off - w / 2, off + w / 2])
          vertices.push(
            a.x + dx * Math.cos(a.angle),
            y,
            a.z - dx * Math.sin(a.angle),
          )
        if (i) {
          const k = 2 * i
          indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
        }
      }
      const geom = new T.BufferGeometry()
      geom.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
      geom.setIndex(indices)
      geom.computeVertexNormals()
      const path = mesh(geom, col, 0, 0, 0)
      path.castShadow = false
    }
    strip(8.6, 0, 0.012, 0xbabec0)
    for (const s of [-1, 1]) strip(0.11, s * 3.81, 0.023, porcelain)
    for (let i = -32; i < 39; i += 3.6) {
      const a = track(i)
      const set = (off, h, w, d, y, m) => {
        const b = box(
          a.x + off * Math.cos(a.angle),
          y,
          a.z - off * Math.sin(a.angle),
          w,
          h,
          d,
          m,
        )
        b.rotation.y = a.angle
      }
      for (const s of [-1, 1]) {
        set(4.38 * s, 0.19, 0.22, 3.68, 0.095, milk)
        set(2 * s, 0.012, 0.09, 1.73, 0.023, milk)
        set(5.7 * s, 3.74, 0.22, 0.44, 1.87, milk)
        set(5.7 * s, 0.31, 0.231, 0.451, 1.12, gray)
      }
    }
    for (let k = -7; k < 9; k++) {
      const t = track(k * 4.6)
      for (const n of [9, -10]) {
        const size = 3.6 + 1.43 * Math.cos(k * 0.93),
          x = t.x + n * Math.cos(t.angle),
          z = t.z - n * Math.sin(t.angle)
        box(x, size / 2, z, 3.24, size, 3.25, stone, 0.08).rotation.y = t.angle
      }
    }
    vehicle = new T.Group()
    scene.add(vehicle)
    car(vehicle, box, mesh, cylinder, contact)
  } else if (tunnel) {
    for (let j = 0; j < 10; j++) {
      const z = 5 - j * 3.4
      for (const side of [-1, 1]) {
        box(3 * side, 2.46, z, 0.6, 4.92, 0.64, milk, 0.035)
        contact(3 * side, 0.005, z, 1.9, 2.25)
        box(3.86 * side, 0.37, z, 0.72, 0.74, 3.4, stone, 0.02)
        for (let m = 0; m < 3; m++)
          box(
            (5.22 + 0.91 * m) * side,
            0.6 + m * 0.53,
            z,
            0.86,
            1.2 + m * 1.06,
            3.4,
            stone,
          )
      }
      if (id === 'CAM13' || j >= 3)
        box(0, 5.1, z, 6.6, 0.5, 0.64, porcelain, 0.028)
    }
    for (const s of [-1, 1]) box(2.56 * s, 0.012, -7, 0.024, 0.023, 52, gray)
    for (let z = -25; z < 12; z += 1.7)
      box(0, 0.005, z, 6, 0.01, 0.017, 0xc3c7c7).castShadow = false
    plinth(0, -17, 1.3, 0.96)
    orb(0, 2, -17, 1.04)
    contact(0, 0.999, -17, 1.97, 1.97)
  } else {
    // Repeating geometry gives an unambiguous foreground, subject plane and background.
    for (let i = -9; i <= 9; i++) {
      const a = box(i * 2, 0.004, -0.3, 0.013, 0.008, 28, 0xd1d3d1)
      a.castShadow = false
      const b = box(0, 0.003, i * 2, 40, 0.006, 0.013, 0xd1d3d1)
      b.castShadow = false
    }
    wall(-9, -7.2, 12)
    wall(3.3, -7.4, 11)
    box(0, 3.9, -8, 38, 7.8, 0.33, 0xedece9)
    box(-8.1, 3.6, -0.2, 0.46, 7.2, 16, 0xe8e7e2)
    for (let j = 0; j < 9; j++)
      box(
        1.42 + j * 0.5,
        (j + 1) * 0.174,
        -4.2,
        0.5,
        (j + 1) * 0.348,
        4.2,
        milk,
        0.012,
      )
    for (let j = 0; j < 6; j++)
      box(
        id === 'CAM08' ? -7.45 : -5.6,
        3.4,
        5 - j * 1.56,
        0.47,
        6.8,
        0.42,
        stone,
        0.02,
      )
    column(-3.65, -2.66, 0.62, 5.26)
    column(-2.23, -4.67, 0.38, 5.58)
    column(4.6, -0.81, 0.46, 4.65)
    if (id !== 'CAM08') {
      column(-3.66, 3.46, 0.48, 3.76)
      column(3.88, 3.1, 0.39, 2.95)
    }
    if (id === 'CAM12') column(-2.72, 3.9, 1.16, 5.4)
    if (id === 'CAM07') box(1, 0.42, 3.42, 4.9, 0.84, 0.62, stone, 0.04)
    // Fixed distance behind the subject makes the counter-zoom particularly easy to see.
    for (const x of [-1.22, 1.22]) column(x, -5.69, 0.28, 4.08)
    box(0, 4.12, -5.69, 3.05, 0.23, 0.63, milk, 0.024)
    plinth(0, 0, 1.14, 0.828)
    orb(...target, radius)
    contact(0, 0.87, 0, 1.67, 1.67, 0.49)
    plinth(-3.6, 0.48, 0.57, 0.47)
    cylinder(-3.6, 1.21, 0.48, 0.33, 1.44, porcelain)
    box(3.83, 0.49, 0.3, 0.98, 0.98, 0.98, porcelain, 0.046).rotation.y = 0.41
    contact(3.83, 0.004, 0.3, 2.11, 2.11)
  }
  return (progress) => {
    const { eye, at, fov, car: a } = pose(id, progress)
    cam.position.fromArray(eye)
    cam.fov = fov
    cam.lookAt(...at)
    cam.updateProjectionMatrix()
    if (a) {
      vehicle.position.set(a.x, 0.015, a.z)
      vehicle.rotation.y = a.angle
      for (const n of vehicle.children)
        if (n.name === 'wheel') n.rotation.x = (-22 * progress) / 0.368
    }
    renderer.render(scene, cam)
  }
}

function car(group, box, mesh, cylinder, contact) {
  const pearl = 0xf7f6f0,
    graphite = 0x727980,
    glass = 0x969da4,
    alloy = 0xd6dbdb
  const tile = (x, y, z, w, h, d, col, r = 0.025, g = group) =>
    box(x, y, z, w, h, d, col, r, g)
  // Front points down -Z. The cabin narrows at the roof to show its orientation.
  tile(0, 0.57, 0, 1.82, 0.59, 4.04, pearl, 0.19)
  tile(0, 0.8, -1.31, 1.74, 0.28, 1.27, pearl, 0.125).rotation.x = -0.065
  tile(0, 0.825, 1.43, 1.76, 0.35, 1.04, pearl, 0.09)
  tile(0, 0.345, 0, 1.87, 0.105, 3.82, alloy, 0.042)
  const sections = [
    [-1.05, 0.825, 0.829],
    [-0.42, 1.34, 0.682],
    [-0.26, 1.405, 0.67],
    [0.78, 1.405, 0.66],
    [1.41, 0.96, 0.79],
  ]
  function quad(v, color) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3))
    geo.setIndex([0, 1, 2, 0, 2, 3])
    geo.computeVertexNormals()
    mesh(
      geo,
      new T.MeshStandardMaterial({
        color,
        side: T.DoubleSide,
        roughness: 0.42,
      }),
      0,
      0,
      0,
      group,
    )
  }
  sections.slice(1).forEach(([z, y, w], k) => {
    const [z0, y0, w0] = sections[k]
    quad(
      [
        [-w0, y0, z0],
        [w0, y0, z0],
        [w, y, z],
        [-w, y, z],
      ],
      k === 2 ? pearl : glass,
    )
    for (const s of [-1, 1])
      quad(
        [
          [s * w0, y0, z0],
          [s * w, y, z],
          [s * 0.825, 0.845, z],
          [s * 0.825, 0.845, z0],
        ],
        glass,
      )
  })
  tile(0, 1.405, 0.23, 1.405, 0.098, 1.14, pearl, 0.045)
  for (const side of [-1, 1]) {
    for (const b of [
      [-1.045, 0.839, 0.83, -0.335, 1.41, 0.664],
      [0.779, 1.4, 0.66, 1.4, 0.935, 0.825],
      [0.39, 0.84, 0.83, 0.435, 1.4, 0.66],
    ]) {
      const start = new T.Vector3(side * b[2], b[1], b[0]),
        end = new T.Vector3(side * b[5], b[4], b[3]),
        vec = end.clone().sub(start),
        mid = start.addScaledVector(vec, 0.5)
      const rib = cylinder(...mid.toArray(), 0.043, vec.length, pearl, group)
      rib.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vec.normalize())
    }
    tile(side * 0.899, 0.995, -0.66, 0.255, 0.136, 0.166, pearl, 0.05)
    tile(side * 0.911, 0.762, 0.2, 0.023, 0.056, 0.269, graphite, 0.015)
    tile(side * 0.644, 0.68, -1.992, 0.397, 0.123, 0.061, graphite)
    tile(side * 0.644, 0.685, -2.023, 0.296, 0.065, 0.023, pearl, 0.015)
    tile(side * 0.724, 0.46, -2.001, 0.153, 0.075, 0.043, graphite)
    tile(side * 0.794, 0.462, 2.006, 0.091, 0.062, 0.025, graphite)
    tile(side * 0.58, 0.672, 2.009, 0.557, 0.103, 0.048, graphite)
    for (const z of [-1.3, 1.31]) {
      const g = new T.Group()
      g.position.set(0.843 * side, 0.368, z)
      g.name = 'wheel'
      group.add(g)
      const circle = (r, d, x, col) =>
        (mesh(
          new T.CylinderGeometry(r, r, d, 40),
          col,
          side * x,
          0,
          0,
          g,
        ).rotation.z = Math.PI / 2)
      circle(0.368, 0.22, 0, graphite)
      circle(0.267, 0.038, 0.11, pearl)
      circle(0.195, 0.04, 0.12, alloy)
      for (let k = 0; k < 4; k++)
        tile(
          side * 0.145,
          0,
          0,
          0.022,
          0.42,
          0.033,
          pearl,
          0.008,
          g,
        ).rotation.x = (k * pi) / 4
      circle(0.067, 0.048, 0.145, graphite)
      contact(0.843 * side, 0.019, z, 0.66, 1.08, 0.5, group)
    }
  }
  tile(0, 0.505, -2.018, 1.025, 0.119, 0.025, graphite, 0.016)
  tile(0, 0.478, -2.037, 1.02, 0.018, 0.008, alloy, 0.003)
  tile(0, 0.689, -2.026, 0.095, 0.097, 0.019, alloy, 0.011)
  tile(0, 0.357, -1.96, 1.65, 0.049, 0.17, alloy, 0.019)
  tile(0, 0.348, 1.96, 1.65, 0.049, 0.17, graphite, 0.019)
  tile(0, 0.459, 2.028, 0.419, 0.122, 0.025, alloy, 0.01)
  tile(0, 0.94, 1.83, 1.78, 0.1, 0.24, pearl, 0.035)
  contact(0, 0.01, 0, 3.3, 6, 0.64, group)
}
