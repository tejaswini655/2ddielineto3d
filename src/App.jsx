import React, { useState, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Center, Grid } from '@react-three/drei';
import * as THREE from 'three';

const MailerDielinePanel = ({ width, height, canvasRef, bounds, children, pivotOffset = [0, 0, 0] }) => {
  const [panelTex, setPanelTex] = useState(null);

  useEffect(() => {
    if (!canvasRef.current || !bounds) return;
    const sourceCanvas = canvasRef.current;
    const cropCanvas = document.createElement('canvas');
    const ctx = cropCanvas.getContext('2d');
    const x = bounds.x * sourceCanvas.width;
    const y = bounds.y * sourceCanvas.height;
    const w = bounds.w * sourceCanvas.width;
    const h = bounds.h * sourceCanvas.height;
    cropCanvas.width = Math.max(1, w);
    cropCanvas.height = Math.max(1, h);
    ctx.drawImage(sourceCanvas, x, y, w, h, 0, 0, w, h);
    const texture = new THREE.CanvasTexture(cropCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    setPanelTex(texture);
    return () => texture.dispose();
  }, [canvasRef, bounds]);

  return (
    <group>
      <mesh castShadow receiveShadow position={pivotOffset}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={panelTex} transparent={true} alphaTest={0.5} side={THREE.DoubleSide} />
      </mesh>
      {children}
    </group>
  );
};

const VideoMailerBoxEngine = ({ progress, canvasRef, boundsMap }) => {
  if (!boundsMap) return null;
  const boxW = 2.0;
  const boxH = 1.21;
  const wallD = 0.23;
  const rad90 = Math.PI / 2;

  // Animation timelines
  const tFrontBack = Math.min(1, Math.max(0, progress * 1.3)); 
  const tSides     = Math.min(1, Math.max(0, (progress - 0.48) * 3.2));
  const tRollIn    = Math.min(1, Math.max(0, (progress - 0.68) * 4.0));
  const tLidClose  = Math.min(1, Math.max(0, (progress - 0.80) * 5.0));
  const tTabTuck   = Math.min(1, Math.max(0, (progress - 0.93) * 14.2));

  return (
    <group rotation={[-rad90, 0, 0]}>
      <MailerDielinePanel width={boxW} height={boxH} canvasRef={canvasRef} bounds={boundsMap.base}>
        
        {/* Left/Right Walls: Use negative/positive signs to ensure they fold UP */}
        <group position={[-boxW / 2, 0, 0]} rotation={[0, tSides * rad90, 0]}>
          <MailerDielinePanel width={wallD} height={boxH} canvasRef={canvasRef} bounds={boundsMap.left} pivotOffset={[-wallD / 2, 0, 0]} />
        </group>

        <group position={[boxW / 2, 0, 0]} rotation={[0, -tSides * rad90, 0]}>
          <MailerDielinePanel width={wallD} height={boxH} canvasRef={canvasRef} bounds={boundsMap.right} pivotOffset={[wallD / 2, 0, 0]} />
        </group>

        {/* Back Wall/Lid */}
        <group position={[0, boxH / 2, 0]} rotation={[tFrontBack * rad90, 0, 0]}>
          <MailerDielinePanel width={boxW} height={wallD} canvasRef={canvasRef} bounds={boundsMap.back} pivotOffset={[0, wallD / 2, 0]}>
            <group position={[0, wallD, 0]} rotation={[tLidClose * rad90, 0, 0]}>
              <MailerDielinePanel width={boxW} height={boxH} canvasRef={canvasRef} bounds={boundsMap.lid} pivotOffset={[0, boxH / 2, 0]}>
                <group position={[0, boxH, 0]} rotation={[tTabTuck * rad90, 0, 0]}>
                  <MailerDielinePanel width={boxW * 0.4} height={wallD * 0.45} canvasRef={canvasRef} bounds={boundsMap.tuckTab} pivotOffset={[0, (wallD * 0.45) / 2, 0]} />
                </group>
              </MailerDielinePanel>
            </group>
          </MailerDielinePanel>
        </group>

        {/* Front Wall */}
        <group position={[0, -boxH / 2, 0]} rotation={[-tFrontBack * rad90, 0, 0]}>
          <MailerDielinePanel width={boxW} height={wallD} canvasRef={canvasRef} bounds={boundsMap.frontOuter} pivotOffset={[0, -wallD / 2, 0]}>
            <group position={[0, -wallD, 0]} rotation={[tRollIn * Math.PI, 0, 0]}>
              <MailerDielinePanel width={boxW} height={wallD} canvasRef={canvasRef} bounds={boundsMap.frontInner} pivotOffset={[0, -wallD / 2, 0]} />
            </group>
          </MailerDielinePanel>
        </group>

      </MailerDielinePanel>
    </group>
  );
};

export default function App() {
  const [progress, setProgress] = useState(0);
  const [boundsMap, setBoundsMap] = useState(null);
  const canvasRef = useRef(null);

  const handleDielineUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        c.getContext('2d').drawImage(img, 0, 0);
        canvasRef.current = c;
        setBoundsMap({
          base: { x: 0.274, y: 0.364, w: 0.452, h: 0.273 },
          left: { x: 0.000, y: 0.364, w: 0.274, h: 0.273 },
          right: { x: 0.726, y: 0.364, w: 0.274, h: 0.273 },
          back: { x: 0.274, y: 0.313, w: 0.452, h: 0.051 },
          lid: { x: 0.274, y: 0.039, w: 0.452, h: 0.274 },
          tuckTab: { x: 0.410, y: 0.000, w: 0.180, h: 0.039 },
          frontOuter: { x: 0.274, y: 0.637, w: 0.452, h: 0.051 },
          frontInner: { x: 0.274, y: 0.688, w: 0.452, h: 0.112 }
        });
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#f1f5f9' }}>
      <input type="file" onChange={handleDielineUpload} style={{ position: 'absolute', top: 20, left: 20, zIndex: 10 }} />
      <input type="range" min="0" max="1" step="0.001" value={progress} onChange={(e) => setProgress(parseFloat(e.target.value))} style={{ position: 'absolute', bottom: 20, left: 20, zIndex: 10, width: 200 }} />
      <Canvas camera={{ position: [0, 4, 6], fov: 45 }} shadows>
        <ambientLight intensity={1} />
        <directionalLight position={[5, 10, 5]} intensity={1} castShadow />
        <Center>
          {boundsMap && <VideoMailerBoxEngine progress={progress} canvasRef={canvasRef} boundsMap={boundsMap} />}
        </Center>
        <OrbitControls makeDefault />
      </Canvas>
    </div>
  );
}