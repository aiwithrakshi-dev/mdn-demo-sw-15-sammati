import { Canvas } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';

function DataLanes() {
  const colors = useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    return { primary: css.getPropertyValue('--primary').trim(), seal: css.getPropertyValue('--seal').trim(), line: css.getPropertyValue('--line').trim() };
  }, []);
  const mesh = useMemo(() => {
    const instance = new THREE.InstancedMesh(new THREE.BoxGeometry(.24, .24, .24), new THREE.MeshStandardMaterial({ color: colors.primary, roughness: .94 }), 30);
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < 30; i++) {
      matrix.makeTranslation((i % 10 - 4.5) * .38, .16 + (i % 3) * .04, (Math.floor(i / 10) - 1) * .56);
      instance.setMatrixAt(i, matrix);
    }
    return instance;
  }, [colors]);
  return <group rotation={[0, -.3, 0]}><primitive object={mesh} dispose={null}/><mesh position={[0,.08,0]} rotation={[Math.PI / 2,0,0]}><torusGeometry args={[2.3,.026,8,96]}/><meshStandardMaterial color={colors.seal} roughness={.7}/></mesh><ContactShadows position={[0,-.1,0]} opacity={.24} scale={7} blur={2} far={3} color={colors.line}/></group>;
}

export default function SealScene() {
  return <Canvas dpr={[1,1.5]} frameloop="demand" camera={{position:[3.6,4.4,4.2],fov:40}} aria-hidden="true"><ambientLight intensity={1.2}/><directionalLight position={[4,7,3]} intensity={2}/><DataLanes/></Canvas>;
}
