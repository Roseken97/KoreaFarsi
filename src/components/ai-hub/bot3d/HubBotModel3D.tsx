"use client";

/* eslint-disable react-hooks/immutability -- three.js objects are mutated in place every frame by design. */

import { useGLTF, useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { attachFaceScreen, GLB_BLANK_BASECOLOR_URL } from "./glbFace";
import { createFaceTexture, type BotExpression } from "./textures";

/**
 * Tripo model, retextured to match the character sheet (clean chest print, matte patterned scarf,
 * blank-able visor) and optimized with glTF-Transform (meshopt + WebP, ~1.7 MB).
 * One mesh, 1 unit tall, faces +z. Its embedded texture carries the "happy" face for other viewers.
 */
const MODEL_URL = "/models/hub-bot.glb";

function StudioEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.55;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function Model({ animate, expression }: { animate: boolean; expression: BotExpression }) {
  const { scene: source } = useGLTF(MODEL_URL, false, true);
  const blank = useTexture(GLB_BLANK_BASECOLOR_URL);
  const group = useRef<THREE.Group>(null);

  // per-instance copy so each bot can show its own expression
  const bot = useMemo(() => {
    blank.flipY = false;
    blank.colorSpace = THREE.SRGBColorSpace;
    blank.needsUpdate = true;
    const scene = source.clone(true);
    const face = createFaceTexture(expression, false);
    let screen: ReturnType<typeof attachFaceScreen> | undefined;
    let material: THREE.MeshStandardMaterial | undefined;
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      material = (mesh.material as THREE.MeshStandardMaterial).clone();
      material.map = blank;
      mesh.material = material;
      screen = attachFaceScreen(material, face.texture, scene);
    });
    return { scene, face, screen, material };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- expression is applied below without rebuilding
  }, [source, blank]);

  useEffect(() => bot.face.set(expression), [bot, expression]);
  useEffect(
    () => () => {
      bot.face.texture.dispose();
      bot.material?.dispose();
    },
    [bot],
  );

  useFrame(({ clock }) => {
    if (animate && group.current) {
      const t = clock.elapsedTime;
      group.current.position.y = Math.sin(t * 1.6) * 0.03;
      group.current.rotation.y = Math.sin(t * 0.5) * 0.3;
    }
    bot.screen?.update();
  });

  return (
    <group ref={group}>
      <primitive object={bot.scene} scale={2.1} />
    </group>
  );
}

/** The KoreaFarsi AI Hub robot from its sculpted GLB. Transparent background; size it with the wrapper. */
export function HubBotModel3D({
  expression = "happy",
  className,
}: {
  expression?: BotExpression;
  className?: string;
}) {
  const reduceMotion = useMemo(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );

  return (
    <div className={className} aria-hidden="true">
      <Canvas
        dpr={[1, 2]}
        shadows
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
        camera={{ position: [0, 1.35, 5.4], fov: 30 }}
        onCreated={({ camera }) => camera.lookAt(0, 1.08, 0)}
      >
        <StudioEnvironment />
        <hemisphereLight args={["#e9e0ff", "#4a2a8a", 0.6]} />
        <directionalLight position={[2.5, 4, 4]} intensity={2.2} castShadow shadow-mapSize={[1024, 1024]} />
        <directionalLight position={[-3, 3, -4]} intensity={2.5} color="#b48cff" />
        <directionalLight position={[3, 1, -3]} intensity={1.2} color="#ff9ad8" />
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <circleGeometry args={[2, 48]} />
          <shadowMaterial opacity={0.3} color="#1a0840" />
        </mesh>
        <Suspense fallback={null}>
          <Model animate={!reduceMotion} expression={expression} />
        </Suspense>
      </Canvas>
    </div>
  );
}

useGLTF.preload(MODEL_URL, false, true);
useTexture.preload(GLB_BLANK_BASECOLOR_URL);
