import * as THREE from 'three'
// One renderer per active gallery, shared across 3D cards. Never allocate
// a WebGL context per thumbnail.

function buildStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()
  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color(0x1e222b)
  const panel = (w, h, color, pos, rot) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }),
    )
    m.position.set(...pos)
    m.rotation.set(...rot)
    envScene.add(m)
  }
  // Soft overhead studio softbox + warm key strip + cool rim bounce
  panel(18, 12, 0xfff8ee, [0, 9, 2], [Math.PI / 2, 0, 0])
  panel(12, 8, 0xffe4c4, [-9, 4, 5], [0, Math.PI / 2.4, 0])
  panel(12, 8, 0xb8d8ff, [9, 3, -4], [0, -Math.PI / 2.2, 0])
  panel(16, 10, 0x2c3240, [0, -6, 0], [-Math.PI / 2, 0, 0])
  const target = pmrem.fromScene(envScene, 0.04)
  pmrem.dispose()
  envScene.traverse((n) => {
    n.geometry?.dispose?.()
    n.material?.dispose?.()
  })
  return target
}

export function createGl() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.06
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  let studioEnv
  try {
    studioEnv = buildStudioEnvironment(renderer)
  } catch {
    studioEnv = undefined
  }
  const vector = new THREE.Vector3()
  let state
  function clear() {
    state?.scene.traverse((node) => {
      node.geometry?.dispose()
      const materials = Array.isArray(node.material)
        ? node.material
        : [node.material]
      for (const material of materials) material?.dispose()
    })
    state = undefined
  }
  return {
    frame(id, t, zoom, preview, resolution) {
      return {
        webgl(canvas, setup) {
          const key = id + '@' + zoom
          if (key !== state?.key) {
            clear()
            const built = setup(THREE)
            if (studioEnv && built?.scene && !built.scene.environment) {
              built.scene.environment = studioEnv.texture
            }
            state = { ...built, key }
          }
          const width = preview ? Math.min(3840, resolution || 960) : 480
          if (renderer.domElement.width !== width)
            renderer.setSize(width, Math.round((width * 9) / 16), false)
          state.update(t)
          renderer.render(state.scene, state.camera)
          const ctx = canvas.getContext('2d')
          ctx.drawImage(renderer.domElement, 0, 0, 1920, 1080)
          return {
            project(x, y, z) {
              const v = vector.set(x, y, z).project(state.camera)
              return {
                x: (v.x + 1) * 960,
                y: (1 - v.y) * 540,
                visible: Math.abs(v.z) <= 1,
              }
            },
          }
        },
      }
    },
    dispose() {
      clear()
      studioEnv?.dispose?.()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
