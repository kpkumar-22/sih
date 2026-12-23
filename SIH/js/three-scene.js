/**
 * ASTITVA: The Lost Heritage - Cultural & Nostalgic 3D Engine
 * 3D Sacred Yantras, Floating Diya Oil Lamps, Sanskrit Relic Coins, and particle dust.
 * Includes graceful 2D fallback if Three.js or WebGL is unsupported.
 */

window.Astitva3D = (function() {
  let scene, camera, renderer;
  let dustMesh, diyaFlamesGroup;
  let activeArtifactGroup, sacredYantraGroup;
  let mouseX = 0, mouseY = 0;
  let targetRotationX = 0, targetRotationY = 0;
  let clock = null;
  let isInitialized = false;

  function initThree() {
    if (isInitialized) return;

    const canvas = document.getElementById("three-bg-canvas");
    if (!canvas || typeof THREE === "undefined") return;

    try {
      clock = new THREE.Clock();

      // 1. Scene
      scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x0C0A09, 0.012);

      // 2. Camera
      camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
      camera.position.z = 16;

      // 3. Renderer
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

      // 4. Cultural Lighting
      const ambientLight = new THREE.AmbientLight(0xffedd5, 0.85);
      scene.add(ambientLight);

      const sunLight = new THREE.DirectionalLight(0xf59e0b, 1.8);
      sunLight.position.set(12, 25, 15);
      scene.add(sunLight);

      const diyaLight = new THREE.PointLight(0xea580c, 3, 40);
      diyaLight.position.set(0, -6, 5);
      scene.add(diyaLight);

      // 5. Sacred Yantra Group
      sacredYantraGroup = new THREE.Group();
      buildSacredYantra(sacredYantraGroup);
      scene.add(sacredYantraGroup);

      // 6. Floating Diyas Group
      diyaFlamesGroup = new THREE.Group();
      buildFloatingDiyas(diyaFlamesGroup);
      scene.add(diyaFlamesGroup);

      // 7. Dust Wisps
      const dustCount = 600;
      const dustGeo = new THREE.BufferGeometry();
      const dustPos = new Float32Array(dustCount * 3);
      const dustColors = new Float32Array(dustCount * 3);

      const saffron = new THREE.Color(0xea580c);
      const gold = new THREE.Color(0xfbcd34);
      const vermilion = new THREE.Color(0x991b1b);

      for (let i = 0; i < dustCount * 3; i += 3) {
        dustPos[i] = (Math.random() - 0.5) * 70;
        dustPos[i + 1] = (Math.random() - 0.5) * 70;
        dustPos[i + 2] = (Math.random() - 0.5) * 70;

        const c = gold.clone().lerp(Math.random() > 0.5 ? saffron : vermilion, Math.random());
        dustColors[i] = c.r;
        dustColors[i + 1] = c.g;
        dustColors[i + 2] = c.b;
      }

      dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
      dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));

      const dustMat = new THREE.PointsMaterial({
        size: 0.22,
        vertexColors: true,
        transparent: true,
        opacity: 0.75
      });

      dustMesh = new THREE.Points(dustGeo, dustMat);
      scene.add(dustMesh);

      // 8. Active Artifact Group
      activeArtifactGroup = new THREE.Group();
      buildHeritageLotusStupa(activeArtifactGroup);
      scene.add(activeArtifactGroup);

      window.addEventListener("resize", onWindowResize);
      document.addEventListener("mousemove", onMouseMove);

      isInitialized = true;
      animate();
    } catch(err) {
      console.warn("ASTITVA 3D WebGL Engine initialization fallback:", err);
      if (canvas) canvas.style.display = "none";
    }
  }

  function buildSacredYantra(group) {
    clearGroup(group);
    try {
      const ringGeo1 = new THREE.TorusGeometry(8.5, 0.08, 16, 120);
      const ringMat1 = new THREE.MeshBasicMaterial({ color: 0xf59e0b, wireframe: true });
      const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
      group.add(ring1);

      const octaGeo = new THREE.OctahedronGeometry(6.5, 1);
      const octaMat = new THREE.MeshBasicMaterial({ color: 0x991b1b, wireframe: true, transparent: true, opacity: 0.4 });
      const octa = new THREE.Mesh(octaGeo, octaMat);
      group.add(octa);

      const ringGeo2 = new THREE.TorusGeometry(4.8, 0.06, 16, 80);
      const ringMat2 = new THREE.MeshBasicMaterial({ color: 0xfcd34d, wireframe: true });
      const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
      group.add(ring2);

      group.position.z = -12;
    } catch(e) {}
  }

  function buildFloatingDiyas(group) {
    clearGroup(group);
    try {
      const diyaCoords = [
        { x: -12, y: -6, z: 2 },
        { x: 12, y: -5, z: 1 },
        { x: -10, y: 7, z: -3 },
        { x: 11, y: 6, z: -2 }
      ];

      diyaCoords.forEach(pos => {
        const diyaGroup = new THREE.Group();

        const bowlGeo = new THREE.CylinderGeometry(0.9, 0.4, 0.5, 16);
        const bowlMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.9, roughness: 0.2 });
        const bowl = new THREE.Mesh(bowlGeo, bowlMat);
        diyaGroup.add(bowl);

        const flameGeo = new THREE.ConeGeometry(0.3, 0.9, 12);
        const flameMat = new THREE.MeshBasicMaterial({ color: 0xff5722 });
        const flame = new THREE.Mesh(flameGeo, flameMat);
        flame.position.y = 0.6;
        diyaGroup.add(flame);

        diyaGroup.position.set(pos.x, pos.y, pos.z);
        group.add(diyaGroup);
      });
    } catch(e) {}
  }

  function buildHeritageLotusStupa(group) {
    clearGroup(group);
    try {
      const baseGeo = new THREE.CylinderGeometry(3.5, 4.2, 0.8, 8);
      const baseMat = new THREE.MeshStandardMaterial({ color: 0x78350f, metalness: 0.7, roughness: 0.3 });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.y = -2;
      group.add(baseMesh);

      const domeGeo = new THREE.SphereGeometry(2.5, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.65);
      const domeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.25 });
      const domeMesh = new THREE.Mesh(domeGeo, domeMat);
      domeMesh.position.y = -1.6;
      group.add(domeMesh);

      const spireGeo = new THREE.ConeGeometry(0.8, 2.5, 8);
      const spireMat = new THREE.MeshStandardMaterial({ color: 0xfcd34d, metalness: 0.9, roughness: 0.1 });
      const spireMesh = new THREE.Mesh(spireGeo, spireMat);
      spireMesh.position.y = 1.8;
      group.add(spireMesh);

      const ringGeo = new THREE.TorusGeometry(4.8, 0.12, 16, 100);
      const ringMat = new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.8 });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = -1.2;
      group.add(ringMesh);
    } catch(e) {}
  }

  function build3DModelForLocation(locId) {
    if (!activeArtifactGroup) return;
    clearGroup(activeArtifactGroup);

    try {
      if (locId === "loc_harappa") {
        const cubeGeo = new THREE.BoxGeometry(2.4, 2.4, 2.4);
        const cubeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.7, roughness: 0.3 });
        const cube = new THREE.Mesh(cubeGeo, cubeMat);
        activeArtifactGroup.add(cube);

        const wireGeo = new THREE.BoxGeometry(3.5, 3.5, 3.5);
        const wireMat = new THREE.MeshBasicMaterial({ color: 0xfcd34d, wireframe: true });
        const wire = new THREE.Mesh(wireGeo, wireMat);
        activeArtifactGroup.add(wire);

      } else if (locId === "loc_nalanda") {
        buildHeritageLotusStupa(activeArtifactGroup);

      } else if (locId === "loc_konark") {
        const torusGeo = new THREE.TorusGeometry(3.2, 0.5, 16, 32);
        const torusMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.8, roughness: 0.2 });
        const sunWheel = new THREE.Mesh(torusGeo, torusMat);
        activeArtifactGroup.add(sunWheel);

        for (let i = 0; i < 8; i++) {
          const spokeGeo = new THREE.CylinderGeometry(0.12, 0.12, 6.4, 8);
          const spokeMat = new THREE.MeshStandardMaterial({ color: 0xfcd34d });
          const spoke = new THREE.Mesh(spokeGeo, spokeMat);
          spoke.rotation.z = (Math.PI / 4) * i;
          activeArtifactGroup.add(spoke);
        }

      } else if (locId === "loc_hampi") {
        const torusGeo = new THREE.TorusGeometry(3, 0.65, 16, 32);
        const torusMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.7, roughness: 0.3 });
        const wheel = new THREE.Mesh(torusGeo, torusMat);
        activeArtifactGroup.add(wheel);

        for (let i = 0; i < 8; i++) {
          const spokeGeo = new THREE.CylinderGeometry(0.12, 0.12, 6, 8);
          const spokeMat = new THREE.MeshStandardMaterial({ color: 0xfcd34d });
          const spoke = new THREE.Mesh(spokeGeo, spokeMat);
          spoke.rotation.z = (Math.PI / 4) * i;
          activeArtifactGroup.add(spoke);
        }
      }
    } catch(e) {}
  }

  function clearGroup(group) {
    if (!group) return;
    while (group.children && group.children.length > 0) {
      const obj = group.children[0];
      if (obj.geometry) obj.geometry.dispose();
      group.remove(obj);
    }
  }

  function onMouseMove(event) {
    mouseX = (event.clientX - window.innerWidth / 2) * 0.0008;
    mouseY = (event.clientY - window.innerHeight / 2) * 0.0008;
  }

  function onWindowResize() {
    if (!camera || !renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  function animate() {
    if (!isInitialized) return;
    requestAnimationFrame(animate);
    const elapsedTime = clock ? clock.getElapsedTime() : 0;

    if (sacredYantraGroup) {
      sacredYantraGroup.rotation.z = elapsedTime * 0.05;
      sacredYantraGroup.rotation.y = Math.sin(elapsedTime * 0.2) * 0.1;
    }

    if (diyaFlamesGroup) {
      diyaFlamesGroup.children.forEach((diya, idx) => {
        const flame = diya.children[1];
        if (flame) {
          flame.scale.y = 1 + Math.sin(elapsedTime * 10 + idx) * 0.15;
          flame.rotation.z = Math.sin(elapsedTime * 8 + idx) * 0.05;
        }
      });
    }

    if (dustMesh) {
      dustMesh.rotation.y = elapsedTime * 0.02;
      dustMesh.rotation.x = Math.sin(elapsedTime * 0.01) * 0.05;
    }

    if (activeArtifactGroup) {
      activeArtifactGroup.rotation.y = elapsedTime * 0.35;
      activeArtifactGroup.rotation.x = Math.sin(elapsedTime * 0.2) * 0.15;

      targetRotationY += (mouseX - targetRotationY) * 0.05;
      targetRotationX += (mouseY - targetRotationX) * 0.05;

      camera.position.x = targetRotationY * 10;
      camera.position.y = -targetRotationX * 10;
      camera.lookAt(scene.position);
    }

    if (renderer && scene && camera) {
      renderer.render(scene, camera);
    }
  }

  return {
    init: function() {
      try {
        initThree();
      } catch(e) {
        console.warn("ASTITVA 3D init exception:", e);
      }
    },
    loadModelForLocation: function(locId) {
      try {
        initThree();
        build3DModelForLocation(locId);
      } catch(e) {
        console.warn("ASTITVA 3D loadModel exception:", e);
      }
    }
  };
})();

window.Asthitva3D = window.Astitva3D;
