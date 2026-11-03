"use client";

/* eslint-disable react-hooks/immutability -- three.js objects are mutated in place every frame by design. */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createHubBot, type BotPose } from "./createHubBot";
import type { BotExpression } from "./textures";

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

function Bot({ pose, expression, animate }: { pose: BotPose; expression: BotExpression; animate: boolean }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- expression is applied below without rebuilding
  const bot = useMemo(() => createHubBot({ pose, expression }), [pose]);
  useEffect(() => () => bot.dispose(), [bot]);
  useEffect(() => bot.setExpression(expression), [bot, expression]);

  useFrame(({ clock }) => {
    if (!animate) return;
    const t = clock.elapsedTime;
    bot.group.position.y = Math.sin(t * 1.6) * 0.03;
    bot.group.rotation.y = Math.sin(t * 0.5) * 0.25;
    bot.parts.head.rotation.z = Math.sin(t * 1.1) * 0.04;
    bot.parts.head.rotation.x = Math.sin(t * 0.8) * 0.03;
    bot.parts.earGlow.emissiveIntensity = 1.3 + Math.sin(t * 2.4) * 0.5;
  });

  return <primitive object={bot.group} />;
}

/** The KoreaFarsi AI Hub robot as a live 3D scene. Transparent background; size it with the wrapper. */
export function HubBot3D({
  pose = "idle",
  expression = "happy",
  className,
}: {
  pose?: BotPose;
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
        <Bot pose={pose} expression={expression} animate={!reduceMotion} />
      </Canvas>
    </div>
  );
}
