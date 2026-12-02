'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles, useGLTF } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { slides } from '@/lib/slides';

const MODEL_URL = '/models/lab.glb';
const DURATION = 2.6; // секунд на перелёт между объектами

function Lab() {
  const { scene } = useGLTF(MODEL_URL, '/draco/');
  useMemo(() => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.frustumCulled = false;
      }
    });
  }, [scene]);
  return <primitive object={scene} />;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function Rig({ index }: { index: number }) {
  const { camera, pointer } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const s = useRef({
    t: 1,
    fromP: new THREE.Vector3(),
    fromT: new THREE.Vector3(),
    toP: new THREE.Vector3(),
    toT: new THREE.Vector3(),
    p: new THREE.Vector3(),
    tg: new THREE.Vector3(),
    init: false,
    fromSide: 1,
    toSide: 1,
  });
  const tmp = useMemo(
    () => ({
      dir: new THREE.Vector3(),
      right: new THREE.Vector3(),
      up: new THREE.Vector3(0, 1, 0),
    }),
    []
  );

  useEffect(() => {
    const st = s.current;
    const sl = slides[index];
    st.toP.set(...sl.cam);
    st.toT.set(...sl.target);
    // отладка: ?cam=x,y,z,tx,ty,tz
    const dbg = new URLSearchParams(window.location.search).get('cam');
    if (dbg) {
      const v = dbg.split(',').map(Number);
      st.toP.set(v[0], v[1], v[2]);
      st.toT.set(v[3], v[4], v[5]);
    }
    st.fromSide = st.toSide;
    st.toSide = sl.side;
    if (!st.init) {
      // первый кадр: начинаем издалека, в центре комнаты — и «подлетаем»
      st.fromP.set(0, 900, 380).add(new THREE.Vector3(0, 0, 0));
      st.fromT.set(0, 450, -150);
      st.fromSide = 0;
      st.init = true;
    } else {
      st.fromP.copy(st.p);
      st.fromT.copy(st.tg);
    }
    st.t = 0;
  }, [index]);

  useFrame((state, dt) => {
    const st = s.current;
    st.t = Math.min(1, st.t + dt / DURATION);
    const e = easeInOut(st.t);
    const arc = Math.sin(Math.PI * e);

    st.p.lerpVectors(st.fromP, st.toP, e);
    st.tg.lerpVectors(st.fromT, st.toT, e);

    // дуга: камера поднимается и отъезжает на лету
    const dist = st.fromP.distanceTo(st.toP);
    st.p.y += arc * Math.min(160, dist * 0.18);
    tmp.dir.subVectors(st.p, st.tg).normalize();
    st.p.addScaledVector(tmp.dir, arc * Math.min(140, dist * 0.12));

    // сдвиг «в кадре»: объект уходит в сторону, чтобы не лежать под текстом
    const side = THREE.MathUtils.lerp(st.fromSide, st.toSide, e);
    const look = st.tg.clone();
    tmp.dir.subVectors(st.tg, st.p);
    const d = tmp.dir.length();
    tmp.right.crossVectors(tmp.dir.normalize(), tmp.up).normalize();
    look.addScaledVector(tmp.right, -side * d * 0.2);

    // лёгкая «дышащая» камера + параллакс от мыши
    const t = state.clock.elapsedTime;
    const pos = st.p.clone();
    pos.addScaledVector(tmp.right, pointer.x * 10 + Math.sin(t * 0.4) * 3);
    pos.y += pointer.y * 6 + Math.cos(t * 0.5) * 2;

    cam.position.copy(pos);
    cam.lookAt(look);
    // roll во время перелёта
    cam.rotateZ(Math.sin(Math.PI * e) * 0.035 * (index % 2 ? 1 : -1));

    // эффект скорости: FOV растёт на лету
    const fov = 42 + arc * 14;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    // подвижный свет следует за объектом
    const light = state.scene.getObjectByName('focusLight') as THREE.PointLight | undefined;
    if (light) {
      light.position.copy(st.tg).add(new THREE.Vector3(0, 90, 160));
      light.intensity = 30000 * (0.92 + Math.sin(t * 9) * 0.04 + Math.sin(t * 23) * 0.03);
    }
    const rim = state.scene.getObjectByName('rimLight') as THREE.PointLight | undefined;
    if (rim) rim.position.copy(st.tg).add(new THREE.Vector3(-tmp.right.x * 220, 140, -120));
  });

  return null;
}

export default function Scene({ index }: { index: number }) {
  // ?fx=0 — режим без постобработки (для слабых устройств)
  const fx = typeof window === 'undefined' ? true : new URLSearchParams(window.location.search).get('fx') !== '0';
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ fov: 42, near: 1, far: 6000, position: [0, 900, 380] }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
    >
      <color attach="background" args={['#06070a']} />
      <fog attach="fog" args={['#06070a', 900, 3200]} />

      <ambientLight intensity={0.25} color="#8fa3c7" />
      <hemisphereLight args={['#aab8dd', '#3a2a1c', 0.25]} />
      <pointLight name="focusLight" color="#ffc98a" distance={1400} decay={2} intensity={30000} />
      <pointLight name="rimLight" color="#4cc4ff" distance={1200} decay={2} intensity={14000} />

      <Suspense fallback={null}>
        <Lab />
        <Environment resolution={256} background={false}>
          <Lightformer form="rect" intensity={2.2} color="#ffd9a8" position={[0, 6, 4]} scale={[14, 4, 1]} />
          <Lightformer form="rect" intensity={1.4} color="#5fb8ff" position={[-8, 3, -3]} scale={[6, 6, 1]} />
          <Lightformer form="ring" intensity={1.2} color="#ffffff" position={[6, 2, 6]} scale={4} />
        </Environment>
        {fx && (
        <Sparkles
          count={260}
          scale={[1150, 650, 850]}
          position={[0, 450, -100]}
          size={9}
          speed={0.25}
          opacity={0.7}
          color="#ffdca8"
        />
        )}
      </Suspense>

      <Rig index={index} />

      {fx && (
      <EffectComposer multisampling={0}>
        <Bloom intensity={0.55} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur />
        <Vignette eskil={false} offset={0.25} darkness={0.75} />
      </EffectComposer>
      )}
    </Canvas>
  );
}

useGLTF.preload(MODEL_URL, '/draco/');
