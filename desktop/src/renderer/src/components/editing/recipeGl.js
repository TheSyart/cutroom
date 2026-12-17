import * as THREE from 'three'
// One renderer per active gallery, shared across 3D cards. Never allocate
// a WebGL context per thumbnail.
export function createGl() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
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
            state = { ...setup(THREE), key }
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
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
