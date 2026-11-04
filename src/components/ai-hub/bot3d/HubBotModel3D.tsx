"use client";

/* eslint-disable react-hooks/immutability -- three.js objects are mutated in place every frame by design. */

import { useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Tripo model, optimized with glTF-Transform (meshopt + WebP, ~1.3 MB). One mesh, 1 unit tall, faces +z. */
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

function Model({ animate }: { animate: boolean }) {
  const { scene } = useGLTF(MODEL_URL, false, true);
  const group = useRef<THREE.Group>(null);

  useEffect(() => {
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
  }, [scene]);

  useFrame(({ clock }) => {
    if (!animate || !group.current) return;
    const t = clock.elapsedTime;
    group.current.position.y = Math.sin(t * 1.6) * 0.03;
    group.current.rotation.y = Math.sin(t * 0.5) * 0.3;
  });

  return (
    <group ref={group}>
      <primitive object={scene} scale={2.1} />
    </group>
  );
}

/** The KoreaFarsi AI Hub robot from its sculpted GLB. Transparent background; size it with the wrapper. */
export function HubBotModel3D({ className }: { className?: string }) {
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
          <Model animate={!reduceMotion} />
        </Suspense>
      </Canvas>
    </div>
  );
}

useGLTF.preload(MODEL_URL, false, true);
