/**
 * cstream (TEAstream) — 3D Interactive Relay Constellation (Three.js)
 * Visualizes single-upload RTMP ingest fanning out to 9+ platforms simultaneously.
 */
(function () {
  const canvas = document.getElementById('webgl-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x070a10, 0.045);

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(2.4, 0.6, 8.2);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  // Scene state controlled by GSAP ScrollTrigger
  const sceneState = {
    camX: 2.2,
    camY: 0.4,
    camZ: 8.4,
    groupX: 2.0,
    groupY: 0.0,
    coreScale: 1.0,
    orbitRadius: 3.1,
    packetSpeed: 1.0,
    shieldOpacity: 0.28
  };
  window.TEAStreamSceneState = sceneState;

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
  scene.add(ambientLight);

  const keyLight = new THREE.PointLight(0x00ffcc, 3.5, 25);
  keyLight.position.set(4, 5, 6);
  scene.add(keyLight);

  const fillLight = new THREE.PointLight(0x38bdf8, 2.8, 25);
  fillLight.position.set(-6, -3, 4);
  scene.add(fillLight);

  // Root constellation group
  const constellation = new THREE.Group();
  constellation.position.set(sceneState.groupX, sceneState.groupY, 0);
  scene.add(constellation);

  // 1. Central TEAstream Zero-CPU Core
  const coreGeo = new THREE.IcosahedronGeometry(0.95, 1);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x0b2a26,
    emissive: 0x00ffcc,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.85,
    flatShading: true
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  constellation.add(coreMesh);

  // Outer Wireframe Geodesic Shell (Security & Passthrough Shield)
  const wireGeo = new THREE.IcosahedronGeometry(1.32, 2);
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    wireframe: true,
    transparent: true,
    opacity: sceneState.shieldOpacity
  });
  const wireMesh = new THREE.Mesh(wireGeo, wireMat);
  constellation.add(wireMesh);

  // Gyroscopic Rings
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(1.85, 0.018, 16, 120),
    new THREE.MeshBasicMaterial({ color: 0x00ffcc, transparent: true, opacity: 0.38 })
  );
  ring1.rotation.x = Math.PI * 0.36;
  constellation.add(ring1);

  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(2.25, 0.014, 16, 120),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28 })
  );
  ring2.rotation.y = Math.PI * 0.32;
  constellation.add(ring2);

  // 2. 9 Platform Satellites + Animated Outbound Data Beams
  const platformColors = [
    0xff0000, // YouTube
    0x53fc18, // Kick
    0x9146ff, // Twitch
    0x00f59b, // Loco
    0xff6b00, // Rooter
    0x8a2be2, // Nimo TV
    0x85c742, // Rumble
    0x1a9fff, // Steam TV
    0xe7e9ea  // X Live
  ];

  const satellites = [];
  const packetGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const satGeo = new THREE.OctahedronGeometry(0.18, 1);

  platformColors.forEach((hex, idx) => {
    const phi = Math.acos(-1 + (2 * (idx + 0.5)) / platformColors.length);
    const theta = Math.sqrt(platformColors.length * Math.PI) * phi;

    const dir = new THREE.Vector3(
      Math.cos(theta) * Math.sin(phi),
      Math.sin(theta) * Math.sin(phi) * 0.85,
      Math.cos(phi)
    ).normalize();

    // Satellite node
    const satMat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.6
    });
    const satMesh = new THREE.Mesh(satGeo, satMat);
    constellation.add(satMesh);

    // Transmission line from core to satellite
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      dir.clone().multiplyScalar(sceneState.orbitRadius)
    ]);
    const lineMat = new THREE.LineBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.32
    });
    const line = new THREE.Line(lineGeo, lineMat);
    constellation.add(line);

    // Traveling data packets along each platform ray
    const packets = [];
    for (let p = 0; p < 2; p++) {
      const pMesh = new THREE.Mesh(
        packetGeo,
        new THREE.MeshBasicMaterial({ color: hex })
      );
      constellation.add(pMesh);
      packets.push({ mesh: pMesh, progress: (idx * 0.13 + p * 0.5) % 1 });
    }

    satellites.push({ dir, satMesh, line, packets, phase: idx * 0.7 });
  });

  // 3. Ambient Background Stream Particle Field
  const starCount = 450;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPositions[i * 3] = (Math.random() - 0.5) * 32;
    starPositions[i * 3 + 1] = (Math.random() - 0.5) * 24;
    starPositions[i * 3 + 2] = (Math.random() - 0.5) * 20 - 4;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0x7dd3fc,
    size: 0.045,
    transparent: true,
    opacity: 0.55
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Subtle Mouse Parallax
  let mouseX = 0;
  let mouseY = 0;
  window.addEventListener('pointermove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  });

  // Render loop
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();

    // Smoothly interpolate constellation position and core scale
    constellation.position.x += (sceneState.groupX - constellation.position.x) * 0.07;
    constellation.position.y += (sceneState.groupY - constellation.position.y) * 0.07;

    camera.position.x += (sceneState.camX + mouseX * 0.45 - camera.position.x) * 0.06;
    camera.position.y += (sceneState.camY - mouseY * 0.35 - camera.position.y) * 0.06;
    camera.position.z += (sceneState.camZ - camera.position.z) * 0.06;
    camera.lookAt(constellation.position.x * 0.45, constellation.position.y * 0.45, 0);

    coreMesh.scale.setScalar(sceneState.coreScale + Math.sin(elapsed * 2.2) * 0.03);
    coreMesh.rotation.y += dt * 0.45;
    coreMesh.rotation.x += dt * 0.2;

    wireMesh.material.opacity = sceneState.shieldOpacity;
    wireMesh.rotation.y -= dt * 0.25;
    wireMesh.rotation.z += dt * 0.15;

    ring1.rotation.z += dt * 0.35;
    ring2.rotation.x -= dt * 0.28;

    constellation.rotation.y = elapsed * 0.12 + mouseX * 0.18;
    constellation.rotation.x = mouseY * 0.12;

    // Update orbital satellite positions and traveling bitstream packets
    satellites.forEach((sat) => {
      const r = sceneState.orbitRadius + Math.sin(elapsed * 1.4 + sat.phase) * 0.12;
      const targetPos = sat.dir.clone().multiplyScalar(r);
      sat.satMesh.position.copy(targetPos);
      sat.satMesh.rotation.y += dt * 1.2;
      sat.satMesh.rotation.x += dt * 0.8;

      const posAttr = sat.line.geometry.attributes.position;
      posAttr.setXYZ(1, targetPos.x, targetPos.y, targetPos.z);
      posAttr.needsUpdate = true;

      sat.packets.forEach((pkt) => {
        pkt.progress = (pkt.progress + dt * 0.55 * sceneState.packetSpeed) % 1;
        pkt.mesh.position.copy(targetPos).multiplyScalar(pkt.progress);
      });
    });

    stars.rotation.y = elapsed * 0.02;
    renderer.render(scene, camera);
  }

  animate();
})();
