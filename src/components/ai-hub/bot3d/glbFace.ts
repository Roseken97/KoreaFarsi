import * as THREE from "three";

/**
 * Visor of the sculpted GLB in its own model space (feet at y = 0, 1 unit tall, facing +z),
 * measured from an orthographic front render. The face canvas is projected onto it along z.
 */
export const GLB_VISOR = { x0: -0.199, x1: 0.208, y0: 0.572, y1: 0.806, radius: 0.075, zMin: 0.06 } as const;

/** Blank-screen base colour for the GLB, so the projected face is the only face drawn. */
export const GLB_BLANK_BASECOLOR_URL = "/models/hub-bot-blank.webp";

/**
 * Patches a GLB material so a face canvas (glowing features on transparency) is drawn on the visor.
 * `modelRoot` is the loaded glTF scene; its world matrix maps shader positions back to model space.
 */
export function attachFaceScreen(material: THREE.MeshStandardMaterial, face: THREE.Texture, modelRoot: THREE.Object3D) {
  const uniforms = {
    uFace: { value: face },
    uWorldToModel: { value: new THREE.Matrix4() },
    uGlow: { value: 1.4 },
  };
  const update = () => {
    modelRoot.updateWorldMatrix(true, false);
    uniforms.uWorldToModel.value.copy(modelRoot.matrixWorld).invert();
  };
  update();

  const v = GLB_VISOR;
  const f = (n: number) => n.toFixed(4);
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform mat4 uWorldToModel;\nvarying vec3 vModelPos;")
      .replace(
        "#include <worldpos_vertex>",
        "#include <worldpos_vertex>\nvModelPos = (uWorldToModel * modelMatrix * vec4(transformed, 1.0)).xyz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform sampler2D uFace;
uniform float uGlow;
varying vec3 vModelPos;
vec4 faceSample() {
  vec2 p = vModelPos.xy;
  vec2 lo = vec2(${f(v.x0)}, ${f(v.y0)});
  vec2 hi = vec2(${f(v.x1)}, ${f(v.y1)});
  vec2 c = clamp(p, lo + ${f(v.radius)}, hi - ${f(v.radius)});
  if (vModelPos.z < ${f(v.zMin)} || length(p - c) > ${f(v.radius)}) return vec4(0.0);
  vec2 uv = vec2((p.x - lo.x) / (hi.x - lo.x), (p.y - lo.y) / (hi.y - lo.y));
  return texture2D(uFace, uv);
}`,
      )
      .replace(
        "#include <map_fragment>",
        "#include <map_fragment>\nvec4 faceTex = faceSample();\ndiffuseColor.rgb = mix(diffuseColor.rgb, faceTex.rgb, faceTex.a);",
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += faceTex.rgb * faceTex.a * uGlow;",
      );
  };
  material.customProgramCacheKey = () => "kf-face-screen";
  material.needsUpdate = true;
  return { uniforms, update };
}
