/**
 * Ultimate Premium Interactive Service Coverage Map
 * SS BUILDERS MVS
 *
 * - The WebGL scene is built lazily (idle time on desktop, near the viewport
 *   on phones) and only renders while the map is actually on screen.
 * - Page scrolling is never trapped: wheel-zoom needs Ctrl/⌘ (or a trackpad
 *   pinch); on touch screens vertical swipes scroll the page, sideways drags
 *   rotate and two fingers zoom.
 * - Without WebGL, or if a CDN script fails, a static map image and the city
 *   details panel still work.
 */

document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('coverage-map-container');
  const canvas = document.getElementById('map-3d-canvas');
  const uiLayer = document.getElementById('map-ui-layer');

  if (!container || !canvas || !uiLayer) return;

  const IS_TOUCH = window.matchMedia('(pointer: coarse)').matches;
  const IS_MOBILE = window.innerWidth <= 768 || (IS_TOUCH && window.innerWidth <= 1024);
  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IS_MAC = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || '');

  // --- City Data ---
  const cities = [
      { id: 'chennai', name: 'Chennai', x: 60, z: -15, isHQ: false, services: 'Premium Residential, Commercial', distance: '120 km', time: '2h 30m', price: '2000' },
      { id: 'walajah', name: 'Walajah', x: 22, z: -6, isHQ: false, services: 'Residential, Renovation', distance: '30 km', time: '45m', price: '1650' },
      { id: 'ranipet', name: 'Ranipet', x: 12, z: 10, isHQ: false, services: 'Residential, Commercial', distance: '15 km', time: '20m', price: '1650' },
      { id: 'melvisharam', name: 'Melvisharam (HQ)', x: 0, z: 0, isHQ: true, services: 'All Services (Headquarters)', distance: '0 km', time: '0m', price: '1550' },
      { id: 'arcot', name: 'Arcot', x: -2, z: -12, isHQ: false, services: 'Residential, Architecture', distance: '2 km', time: '5m', price: '1650' },
      { id: 'vellore', name: 'Vellore', x: -16, z: 8, isHQ: false, services: 'Premium Residential, Commercial', distance: '20 km', time: '30m', price: '1750' },
      { id: 'ambur', name: 'Ambur', x: -35, z: -5, isHQ: false, services: 'Residential, Turnkey', distance: '55 km', time: '1h 10m', price: '1750' },
      { id: 'vaniyambadi', name: 'Vaniyambadi', x: -48, z: 12, isHQ: false, services: 'Residential, Architecture', distance: '75 km', time: '1h 30m', price: '1750' },
      { id: 'bengaluru', name: 'Bengaluru', x: -70, z: -8, isHQ: false, services: 'Luxury Villas, Commercial', distance: '210 km', time: '4h 0m', price: '2100' },
    ];


  const panel = document.getElementById('map-info-panel');
  const cityTags = Array.from(document.querySelectorAll('.coverage__city-tag'));

  // Swapped for the camera-flying versions once the 3D scene is running
  let selectCity = showCityInfo;
  let clearCity = hideCityInfo;

  function showCityInfo(city) {
    if (!panel) return;
    const set = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    set('map-info-badge', city.isHQ ? 'HQ' : 'Service Region');
    set('map-info-city', city.name);
    set('map-info-subtitle', city.isHQ ? 'Corporate Headquarters' : 'Service Region');
    set('map-info-distance', city.distance);
    set('map-info-time', city.time);
    set('map-info-services', city.services);
    set('map-info-price', '₹' + Number(city.price).toLocaleString('en-IN') + '/sq.ft.');
    panel.classList.add('visible');
    cityTags.forEach(tag => {
      const on = tag.getAttribute('data-city-link') === city.id;
      tag.classList.toggle('is-active', on);
      tag.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function hideCityInfo() {
    if (panel) panel.classList.remove('visible');
    cityTags.forEach(tag => {
      tag.classList.remove('is-active');
      tag.setAttribute('aria-pressed', 'false');
    });
  }

  if (panel) {
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'Selected city details');
    panel.setAttribute('aria-live', 'polite');
  }

  const closeBtn = document.getElementById('map-info-close');
  if (closeBtn) {
    closeBtn.setAttribute('aria-label', 'Close city details');
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      clearCity();
    });
  }

  // Escape closes the city details
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel && panel.classList.contains('visible')) clearCity();
  });

  // Sidebar city tags → focus the city (mouse and keyboard)
  cityTags.forEach(tag => {
    const city = cities.find(c => c.id === tag.getAttribute('data-city-link'));
    if (!city) return;
    tag.setAttribute('role', 'button');
    tag.setAttribute('tabindex', '0');
    tag.setAttribute('aria-pressed', 'false');
    tag.setAttribute('aria-controls', 'map-info-panel');
    tag.style.cursor = 'pointer';
    const activate = (e) => {
      e.preventDefault();
      selectCity(city);
      if (window.SSB && typeof window.SSB.scrollTo === 'function') {
        window.SSB.scrollTo(container, { center: true });
      } else {
        container.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'center' });
      }
    };
    tag.addEventListener('click', activate);
    tag.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') activate(e);
    });
  });

  function webglAvailable() {
    try {
      const probe = document.createElement('canvas');
      return !!(window.WebGLRenderingContext &&
        (probe.getContext('webgl2') || probe.getContext('webgl') || probe.getContext('experimental-webgl')));
    } catch (e) {
      return false;
    }
  }

  // Static map when 3D is unavailable
  function showFallback() {
    if (container.classList.contains('coverage__map-container--static')) return;
    container.classList.add('coverage__map-container--static');
    canvas.style.display = 'none';
    uiLayer.style.display = 'none';
    const img = document.createElement('img');
    img.src = 'images/coverage-3d-map.webp';
    img.alt = 'Map of the SS BUILDERS MVS service area, from Chennai to Bengaluru';
    img.className = 'coverage__map-fallback';
    img.loading = 'lazy';
    img.decoding = 'async';
    container.insertBefore(img, container.firstChild);
  }

  const can3D = typeof THREE !== 'undefined' && THREE.OrbitControls &&
    typeof gsap !== 'undefined' && webglAvailable();
  if (!can3D) {
    showFallback();
    return;
  }

  let started = false;
  function start() {
    if (started) return;
    started = true;
    try {
      initMap3D();
    } catch (err) {
      console.error('Coverage map could not start:', err);
      selectCity = showCityInfo;
      clearCity = hideCityInfo;
      showFallback();
    }
  }

  // Build the scene shortly before the visitor reaches it…
  const nearObserver = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      nearObserver.disconnect();
      start();
    }
  }, { rootMargin: IS_MOBILE ? '200px 0px' : '700px 0px' });
  nearObserver.observe(container);

  // …or, on desktop, in idle time after the page has loaded
  if (!IS_MOBILE) {
    const whenIdle = window.requestIdleCallback
      ? (cb) => window.requestIdleCallback(cb, { timeout: 3000 })
      : (cb) => setTimeout(cb, 1500);
    const schedule = () => whenIdle(start);
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
  }

  function initMap3D() {

  let scene, camera, renderer, controls;
  const markers = [];
  const birds = [];
  const radarRings = [];
  const routeParticles = [];
  const routeCurves = [];
  let activeCity = null;
  let inView = false;       // render only while the map is on screen
  let introPlayed = false;  // camera fly-in runs the first time it is seen

  // Initial Camera Config
  const INIT_CAMERA_POS = { x: 0, y: 60, z: 70 };
  const INIT_TARGET = { x: -5, y: 0, z: 5 };
  
  const tempV = new THREE.Vector3();
  const ONE = new THREE.Vector3(1, 1, 1);
  const clock = new THREE.Clock();
  const FLY_DURATION = REDUCED_MOTION ? 0.01 : 2.5;


  // Store route segments and the full path for animation
  let fullRoutePath = null; // CatmullRom through all cities
  const routeSegmentLines = []; // individual glowing segment lines
  const energyParticles = []; // flowing energy orbs
  const trailMeshes = []; // fading trail segments

  init3D();
  createHTMLMarkers();
  initGestures();
  watchVisibility();
  selectCity = focusCity;
  clearCity = resetMap;
  requestAnimationFrame(animate);

  function init3D() {
    // Scene - Clean Sunrise Theme
    scene = new THREE.Scene();
    scene.background = new THREE.Color('#FFDFD3'); // Soft sunrise peach/orange
    // Fog removed for a clean look as requested

    // Camera
    camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 120, 100); // Start high for cinematic drop

    // Renderer
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !IS_MOBILE, alpha: true, powerPreference: IS_MOBILE ? 'low-power' : 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(IS_MOBILE ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !IS_MOBILE;
    if (!IS_MOBILE) renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Controls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2.5; 
    controls.minDistance = 20;
    controls.maxDistance = 140;
    controls.target.set(INIT_TARGET.x, INIT_TARGET.y, INIT_TARGET.z);
    controls.enableKeys = false;
    // OrbitControls sets touch-action:none, which traps one-finger page
    // scrolling on phones. pan-y lets vertical swipes scroll the page while
    // sideways drags still rotate and two fingers still zoom.
    if (IS_TOUCH) renderer.domElement.style.touchAction = 'pan-y';
    
    // Lighting - Sunrise Setup
    const ambientLight = new THREE.AmbientLight(0xFFE4E1, 0.65); // Warm ambient
    scene.add(ambientLight);
    
    // Main directional light (Sun at a low angle)
    const sunLight = new THREE.DirectionalLight(0xFFB347, 1.4); // Golden orange sunlight
    sunLight.position.set(60, 25, -50); // Low angle for sunrise effect
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.camera.left = -80;
    sunLight.shadow.camera.right = 80;
    sunLight.shadow.camera.top = 80;
    sunLight.shadow.camera.bottom = -80;
    scene.add(sunLight);

    // Subtle edge rim light (warm)
    const rimLight = new THREE.DirectionalLight(0xFFDAB9, 0.4); 
    rimLight.position.set(-60, 25, 60);
    scene.add(rimLight);

    createRealisticDiorama();
    createPhysicalRoute();
    createRadar();
    createBridges();
    if (!IS_MOBILE) createBirds(); // Skip animated birds on mobile

    // The camera fly-in plays the first time the map comes into view
    // (see watchVisibility), so visitors actually see it.

    window.addEventListener('resize', onWindowResize);
    if ('ResizeObserver' in window) new ResizeObserver(onWindowResize).observe(container);
  }

  function playIntro() {
    introPlayed = true;
    if (REDUCED_MOTION) {
      camera.position.set(INIT_CAMERA_POS.x, INIT_CAMERA_POS.y, INIT_CAMERA_POS.z);
      return;
    }
    gsap.to(camera.position, {
      x: INIT_CAMERA_POS.x,
      y: INIT_CAMERA_POS.y,
      z: INIT_CAMERA_POS.z,
      duration: 3.5,
      ease: "power3.out"
    });
  }

  function watchVisibility() {
    const io = new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      if (inView && !introPlayed) playIntro();
    }, { rootMargin: '80px 0px' });
    io.observe(container);
  }

  // Wheel, touch and click-away behaviour
  function initGestures() {
    const hint = document.createElement('div');
    hint.className = 'map-hint';
    hint.setAttribute('aria-hidden', 'true');
    container.appendChild(hint);
    let hintTimer = null;
    const showHint = (text) => {
      hint.textContent = text;
      hint.classList.add('is-visible');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => hint.classList.remove('is-visible'), 1500);
    };

    // A plain wheel scrolls the page; Ctrl/⌘ + wheel (or a trackpad pinch,
    // which browsers report with ctrlKey) zooms the map. Runs in the capture
    // phase, before OrbitControls' own wheel listener on the canvas.
    container.addEventListener('wheel', (e) => {
      if (e.target !== renderer.domElement) return;
      const wantsZoom = e.ctrlKey || e.metaKey;
      controls.enableZoom = wantsZoom;
      setTimeout(() => { controls.enableZoom = true; }, 0);
      if (!wantsZoom) showHint(IS_MAC ? 'Use ⌘ + scroll to zoom the map' : 'Use Ctrl + scroll to zoom the map');
    }, { capture: true, passive: true });

    let touchHintShown = false;
    let downX = 0;
    let downY = 0;
    renderer.domElement.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
      if (e.pointerType === 'touch' && !touchHintShown) {
        touchHintShown = true;
        showHint('Drag sideways to rotate · pinch to zoom');
      }
    });
    // Click (not drag) on empty map closes the open city
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (activeCity && Math.hypot(e.clientX - downX, e.clientY - downY) < 6) resetMap();
    });
  }

  function createRealisticDiorama() {
    // Topographical terrain using flat shading for a crisp architectural model look
    const geo = new THREE.PlaneGeometry(140, 100, 70, 50);
    geo.rotateX(-Math.PI / 2);
    
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      
      // Organic noise for natural hills and valleys
      let vy = Math.sin(vx * 0.08 + vz * 0.05) * 2.5 
             + Math.sin(vx * 0.15 - vz * 0.1) * 1.5 
             + Math.sin(vx * 0.3 + vz * 0.2) * 0.4;
             
      // Carve a natural river diagonally across the map
      const riverDist = Math.abs(vx - vz * 1.2 + Math.sin(vz * 0.1) * 15);
      if (riverDist < 6) {
        // Deepen to create a riverbed, creating a gorge
        vy -= (6 - riverDist) * 0.8;
      }
             
      // Flatten out slightly near the center/cities
      const distFromCenter = Math.sqrt(vx*vx + vz*vz);
      if (distFromCenter < 20 && riverDist > 6) {
        vy *= 0.5; 
      }
             
      pos.setY(i, vy - 1); 
    }
    geo.computeVertexNormals();

    // Mountain Terrain Material - Lush Green
    const baseMat = new THREE.MeshPhysicalMaterial({
      color: 0x6AB04C, // Vibrant, lush grassy green
      roughness: 0.9,
      metalness: 0.05,
      clearcoat: 0.0,
      flatShading: true // Faceted low-poly look
    });
    const terrain = new THREE.Mesh(geo, baseMat);
    terrain.receiveShadow = true;
    terrain.castShadow = true;
    scene.add(terrain);

    // River / Water Layer
    const waterGeo = new THREE.PlaneGeometry(140, 100);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x4A69BD, // Clean river blue
      transparent: true,
      opacity: 0.85,
      roughness: 0.1,
      metalness: 0.5,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = -2.2; 
    waterMesh.receiveShadow = true;
    scene.add(waterMesh);

    // Solid base - Earthy Dirt
    const boxGeo = new THREE.BoxGeometry(140, 10, 100);
    const boxMat = new THREE.MeshStandardMaterial({
      color: 0x6D4C41, // Brown dirt base
      roughness: 1.0,
    });
    const boxMesh = new THREE.Mesh(boxGeo, boxMat);
    boxMesh.position.y = -6;
    boxMesh.receiveShadow = true;
    scene.add(boxMesh);
  }

  function createPhysicalRoute() {
    // Build ordered city positions
    const orderedCities = [
      'chennai', 'walajah', 'ranipet', 'melvisharam', 'arcot',
      'vellore', 'ambur', 'vaniyambadi', 'bengaluru'
    ].map(id => cities.find(c => c.id === id)).filter(Boolean);
    if (orderedCities.length < 2) return;

    const routePoints = orderedCities.map(c => new THREE.Vector3(c.x, 0.8, c.z));

    // === 1. Base route line (dim, always visible) ===
    // Use CatmullRomCurve3 for a smooth organic path through all cities
    fullRoutePath = new THREE.CatmullRomCurve3(routePoints, false, 'catmullrom', 0.3);
    const basePoints = fullRoutePath.getPoints(200);
    const baseGeo = new THREE.BufferGeometry().setFromPoints(basePoints);
    const baseMat = new THREE.LineBasicMaterial({
      color: 0xF58F7C,
      transparent: true,
      opacity: 0.12
    });
    const baseLine = new THREE.Line(baseGeo, baseMat);
    scene.add(baseLine);

    // === 2. Segment arc lines between consecutive cities ===
    for (let i = 0; i < orderedCities.length - 1; i++) {
      const startPos = new THREE.Vector3(orderedCities[i].x, 0.8, orderedCities[i].z);
      const endPos = new THREE.Vector3(orderedCities[i + 1].x, 0.8, orderedCities[i + 1].z);

      // Subtle arc between consecutive cities
      const midPoint = new THREE.Vector3().lerpVectors(startPos, endPos, 0.5);
      midPoint.y += startPos.distanceTo(endPos) * 0.1;

      const segCurve = new THREE.QuadraticBezierCurve3(startPos, midPoint, endPos);
      routeCurves.push(segCurve);

      const segPoints = segCurve.getPoints(40);
      const segGeo = new THREE.BufferGeometry().setFromPoints(segPoints);
      const segMat = new THREE.LineBasicMaterial({
        color: 0xF58F7C,
        transparent: true,
        opacity: 0.25
      });
      const segLine = new THREE.Line(segGeo, segMat);
      scene.add(segLine);
      routeSegmentLines.push({ line: segLine, mat: segMat });
    }

    // === 3. Glowing energy orbs that flow through the full path ===
    const ENERGY_COUNT = IS_MOBILE ? 2 : 5; // Fewer energy orbs on mobile
    for (let i = 0; i < ENERGY_COUNT; i++) {
      // Main energy orb (bright core)
      const coreGeo = new THREE.SphereGeometry(0.35, 12, 12);
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xFFFFFF,
        transparent: true,
        opacity: 0.95
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      scene.add(core);

      // Outer glow halo
      const glowGeo = new THREE.SphereGeometry(0.8, 12, 12);
      const glowMat = new THREE.MeshBasicMaterial({
        color: 0xF58F7C,
        transparent: true,
        opacity: 0.3
      });
      const glow = new THREE.Mesh(glowGeo, glowMat);
      scene.add(glow);

      // Point light that travels with the orb
      const orbLight = new THREE.PointLight(0xF58F7C, 1.5, 8);
      scene.add(orbLight);

      // Trail particles (small spheres that fade behind the orb)
      const trail = [];
      const TRAIL_LENGTH = IS_MOBILE ? 4 : 12;
      for (let t = 0; t < TRAIL_LENGTH; t++) {
        const trailGeo = new THREE.SphereGeometry(0.15 - t * (0.15 / TRAIL_LENGTH), 6, 6);
        const trailMat = new THREE.MeshBasicMaterial({
          color: 0xF58F7C,
          transparent: true,
          opacity: 0
        });
        const trailMesh = new THREE.Mesh(trailGeo, trailMat);
        scene.add(trailMesh);
        trail.push({ mesh: trailMesh, mat: trailMat });
      }

      energyParticles.push({
        core: core,
        coreMat: coreMat,
        glow: glow,
        glowMat: glowMat,
        light: orbLight,
        trail: trail,
        progress: i / ENERGY_COUNT, // Evenly spaced along the route
        speed: 0.0015 + Math.random() * 0.0005, // Slight speed variation
        trailPositions: [] // history of positions for the trail
      });
    }

    // === 4. City node glow rings (pulse when energy arrives) ===
    orderedCities.forEach((city, idx) => {
      const ringGeo = new THREE.RingGeometry(0.8, 1.0, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: city.isHQ ? 0xD4AF37 : 0xF58F7C,
        transparent: true,
        opacity: 0.15,
        side: THREE.DoubleSide
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(city.x, 0.85, city.z);
      ring.rotation.x = -Math.PI / 2;
      scene.add(ring);

      // Store with the city's normalized position on the path
      ring.userData = {
        baseOpacity: 0.15,
        pathPosition: idx / (orderedCities.length - 1),
        mat: ringMat
      };
      trailMeshes.push(ring);
    });
  }

  function createRadar() {
    const hq = cities.find(c => c.isHQ);
    if (!hq) return;
    
    // Create concentric rings that pulse
    for(let i=0; i<3; i++) {
      const ringGeo = new THREE.RingGeometry(0.5, 0.6, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xF58F7C, // Electric blue/coral accent
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(hq.x, 0.9, hq.z);
      ring.rotation.x = -Math.PI / 2;
      scene.add(ring);
      
      radarRings.push({
        mesh: ring,
        progress: i / 3 // Staggered start
      });
    }
  }

  function createBridges() {
    const bridgeMat = new THREE.MeshStandardMaterial({
      color: 0x555555,
      metalness: 0.3,
      roughness: 0.8
    });
    
    // Create a realistic physical bridge over the river
    const bridgeGeo = new THREE.BoxGeometry(6, 0.4, 2.5);
    const bridge = new THREE.Mesh(bridgeGeo, bridgeMat);
    
    // Position it where the route crosses the carved river
    bridge.position.set(-2, -1.5, -4);
    bridge.rotation.y = -Math.PI / 4; 
    bridge.castShadow = true;
    scene.add(bridge);
    
    // Add small support pillars into the water
    const pillarGeo = new THREE.CylinderGeometry(0.3, 0.3, 3);
    const p1 = new THREE.Mesh(pillarGeo, bridgeMat);
    p1.position.set(-2, -1.5, 0);
    bridge.add(p1);
    const p2 = new THREE.Mesh(pillarGeo, bridgeMat);
    p2.position.set(2, -1.5, 0);
    bridge.add(p2);
  }

  function createBirds() {
    const birdGeo = new THREE.BufferGeometry();
    // V-shape for realistic birds in the distance
    const vertices = new Float32Array([
        -0.4, 0, -0.4,
         0,   0,  0.4,
         0.4, 0, -0.4,
         0, -0.15, 0.1
    ]);
    const indices = [
        0, 1, 3,
        1, 2, 3,
        0, 3, 2 
    ];
    birdGeo.setIndex(indices);
    birdGeo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    birdGeo.computeVertexNormals();

    const birdMat = new THREE.MeshStandardMaterial({
        color: 0x111111,
        roughness: 0.8
    });

    // Flock of birds
    for(let i=0; i<15; i++) {
        const bird = new THREE.Mesh(birdGeo, birdMat);
        bird.position.set(
            (Math.random() - 0.5) * 80,
            12 + Math.random() * 8, // Fly high above terrain
            (Math.random() - 0.5) * 80
        );
        bird.castShadow = true;
        
        bird.userData = {
            speed: 0.05 + Math.random() * 0.05,
            radius: 15 + Math.random() * 30,
            angle: Math.random() * Math.PI * 2,
            yOffset: bird.position.y
        };
        
        scene.add(bird);
        birds.push(bird);
    }
  }

  function createHTMLMarkers() {
    cities.forEach(city => {
      const isHQ = city.isHQ;
      let labelHeight = 1.5;
      
      if (isHQ) {
        // Custom Architectural Model for SS Builders HQ
        const hqGroup = new THREE.Group();
        
        const matGold = new THREE.MeshStandardMaterial({ color: 0xD4AF37, metalness: 0.8, roughness: 0.2 });
        const matGlass = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.9, roughness: 0.1 });
        
        // Base Foundation
        const base = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 3), matGold);
        base.position.y = 0.5;
        base.castShadow = true; base.receiveShadow = true;
        hqGroup.add(base);
        
        // Middle Glass Tower
        const mid = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 2), matGlass);
        mid.position.y = 2.5;
        mid.castShadow = true; mid.receiveShadow = true;
        hqGroup.add(mid);
        
        // Top Crown
        const top = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.5, 2.5), matGold);
        top.position.y = 4.25;
        top.castShadow = true; top.receiveShadow = true;
        hqGroup.add(top);
        
        // Construction Spire/Crane detail on top
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2), matGold);
        spire.position.set(0.5, 5.5, 0.5);
        spire.castShadow = true;
        hqGroup.add(spire);
        
        const craneArm = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 0.1), matGold);
        craneArm.position.set(1.5, 6.4, 0.5);
        craneArm.castShadow = true;
        hqGroup.add(craneArm);

        hqGroup.position.set(city.x, 0, city.z);
        scene.add(hqGroup);
        
        // HQ Illumination
        const glow = new THREE.PointLight(0xD4AF37, 2, 20);
        glow.position.set(city.x, 8, city.z);
        scene.add(glow);
        
        labelHeight = 7.5; // Place HTML label above the crane
      } else {
        // Standard City Marker
        const height = 1.5;
        const bldgGeo = new THREE.BoxGeometry(1, height, 1);
        const bldgMat = new THREE.MeshStandardMaterial({ 
          color: 0x888888,
          metalness: 0.4,
          roughness: 0.5,
        });
        const bldgMesh = new THREE.Mesh(bldgGeo, bldgMat);
        bldgMesh.position.set(city.x, height/2, city.z);
        bldgMesh.castShadow = true;
        bldgMesh.receiveShadow = true;
        scene.add(bldgMesh);
        
        const glow = new THREE.PointLight(0xffffff, 0.5, 12);
        glow.position.set(city.x, height + 2, city.z);
        scene.add(glow);
        
        labelHeight = height + 1.5;
      }

      // HTML Overlay Marker
      const marker = document.createElement('div');
      marker.className = `city-marker ${city.isHQ ? 'city-marker--hq' : ''}`;
      marker.dataset.id = city.id;
      marker.setAttribute('role', 'button');
      marker.setAttribute('tabindex', '0');
      marker.setAttribute('aria-label', city.name + ' — view service details');

      // Keep UI clean, pointing down to the physical building
      let html = `
        <div class="city-marker__dot" style="margin-bottom: 5px;"></div>
        <div class="city-marker__label">${city.name}</div>
      `;
      if (city.isHQ) {
        html += `<div class="city-marker__hq-badge">HQ</div>`;
      }

      marker.innerHTML = html;
      
      marker.addEventListener('click', (e) => {
        e.stopPropagation();
        focusCity(city);
      });
      marker.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          focusCity(city);
        }
      });

      const grow = () => {
        if (!activeCity) gsap.to(marker, { scale: 1.15, duration: 0.3, ease: "back.out(1.5)" });
      };
      const shrink = () => gsap.to(marker, { scale: 1, duration: 0.3, ease: "power2.out" });
      marker.addEventListener('mouseenter', grow);
      marker.addEventListener('mouseleave', shrink);
      marker.addEventListener('focus', grow);
      marker.addEventListener('blur', shrink);

      uiLayer.appendChild(marker);
      
      // Position the HTML label slightly above the 3D building
      markers.push({ element: marker, pos3D: new THREE.Vector3(city.x, labelHeight, city.z), cityData: city });
    });
  }

  function createInfoPanel() {
    // Removed because the panel is statically generated in index.html now
  }

  function focusCity(city) {
    if (activeCity === city.id) return;
    activeCity = city.id;

    markers.forEach(m => {
      if (m.cityData.id === city.id) {
        m.element.classList.add('active');
        m.element.classList.remove('blurred');
      } else {
        m.element.classList.remove('active');
        m.element.classList.add('blurred');
      }
    });

    const targetPos = new THREE.Vector3(city.x, 0, city.z);
    const offset = new THREE.Vector3(-12, 15, 15); 
    const newCamPos = targetPos.clone().add(offset);

    introPlayed = true; // a city tap overrides the intro fly-in
    gsap.killTweensOf(camera.position);
    gsap.to(camera.position, {
      x: newCamPos.x,
      y: newCamPos.y,
      z: newCamPos.z,
      duration: FLY_DURATION,
      ease: "power4.inOut"
    });

    gsap.to(controls.target, {
      x: targetPos.x,
      y: targetPos.y,
      z: targetPos.z,
      duration: FLY_DURATION,
      ease: "power4.inOut"
    });

    showCityInfo(city);
  }

  function resetMap() {
    activeCity = null;

    markers.forEach(m => {
      m.element.classList.remove('active', 'blurred');
    });

    hideCityInfo();

    gsap.killTweensOf(camera.position);
    gsap.to(camera.position, {
      x: INIT_CAMERA_POS.x,
      y: INIT_CAMERA_POS.y,
      z: INIT_CAMERA_POS.z,
      duration: FLY_DURATION,
      ease: "power4.inOut"
    });

    gsap.to(controls.target, {
      x: INIT_TARGET.x,
      y: INIT_TARGET.y,
      z: INIT_TARGET.z,
      duration: FLY_DURATION,
      ease: "power4.inOut"
    });
  }

  let resizeQueued = false;
  let lastW = 0;
  let lastH = 0;
  function onWindowResize() {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(() => {
      resizeQueued = false;
      if (!camera || !renderer) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h || (w === lastW && h === lastH)) return;
      lastW = w;
      lastH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
  }

  function animate() {
    requestAnimationFrame(animate);
    // Nothing to draw while the map is off screen or the tab is hidden
    if (!inView || document.hidden) return;

    const elapsedTime = clock.getElapsedTime();
    
    controls.update();

    // Animate Birds
    birds.forEach(bird => {
        bird.userData.angle += bird.userData.speed * 0.02;
        bird.position.x = Math.cos(bird.userData.angle) * bird.userData.radius;
        bird.position.z = Math.sin(bird.userData.angle) * bird.userData.radius;
        bird.position.y = bird.userData.yOffset + Math.sin(bird.userData.angle * 4 + bird.position.x) * 1.5;
        bird.rotation.y = -bird.userData.angle; 
        
        // Wing flapping illusion
        bird.rotation.z = Math.sin(elapsedTime * 15 + bird.userData.angle) * 0.3; 
    });

    // Animate Energy Flow along sequential route
    if (fullRoutePath) {
      energyParticles.forEach(ep => {
        // Advance along the full path
        ep.progress += ep.speed;
        if (ep.progress > 1) ep.progress -= 1; // Loop continuously

        // Get position on the smooth curve
        const pos = fullRoutePath.getPoint(ep.progress, ep.pos || (ep.pos = new THREE.Vector3()));

        // Update core orb position
        ep.core.position.copy(pos);
        ep.glow.position.copy(pos);
        ep.light.position.copy(pos);
        ep.light.position.y += 1;

        // Pulsing glow effect
        const pulse = 0.3 + Math.sin(elapsedTime * 6 + ep.progress * 20) * 0.15;
        ep.glowMat.opacity = pulse;
        ep.coreMat.opacity = 0.7 + Math.sin(elapsedTime * 8) * 0.3;

        // Scale glow with pulse
        const glowScale = 1 + Math.sin(elapsedTime * 4 + ep.progress * 10) * 0.3;
        ep.glow.scale.set(glowScale, glowScale, glowScale);

        // Record position history for trail
        // (vectors are recycled instead of allocating a new one every frame)
        const slot = ep.trailPositions.length >= ep.trail.length
          ? ep.trailPositions.pop()
          : new THREE.Vector3();
        ep.trailPositions.unshift(slot.copy(pos));

        // Update trail particles
        ep.trail.forEach((t, idx) => {
          if (idx < ep.trailPositions.length) {
            t.mesh.position.copy(ep.trailPositions[idx]);
            t.mat.opacity = (1 - idx / ep.trail.length) * 0.5;
            const trailScale = 1 - idx / ep.trail.length;
            t.mesh.scale.set(trailScale, trailScale, trailScale);
          }
        });

        // Pulse city rings when energy passes nearby
        trailMeshes.forEach(ring => {
          const dist = Math.abs(ep.progress - ring.userData.pathPosition);
          if (dist < 0.05) {
            const intensity = 1 - (dist / 0.05);
            ring.userData.mat.opacity = ring.userData.baseOpacity + intensity * 0.6;
            const ringScale = 1 + intensity * 0.5;
            ring.scale.set(ringScale, ringScale, ringScale);
          } else {
            // Smoothly return to base
            ring.userData.mat.opacity += (ring.userData.baseOpacity - ring.userData.mat.opacity) * 0.05;
            ring.scale.lerp(ONE, 0.05);
          }
        });
      });

      // Animate segment lines with a wave glow
      routeSegmentLines.forEach((seg, idx) => {
        const wave = Math.sin(elapsedTime * 2 - idx * 0.5) * 0.5 + 0.5;
        seg.mat.opacity = 0.15 + wave * 0.2;
      });
    }

    // Animate Radar Rings
    radarRings.forEach(rr => {
      rr.progress += 0.01;
      if(rr.progress > 1) rr.progress = 0;
      
      const scale = 1 + rr.progress * 8; // Max size
      rr.mesh.scale.set(scale, scale, scale);
      
      // Fade out as it expands
      rr.mesh.material.opacity = (1 - rr.progress) * 0.8;
    });

    const widthHalf = container.clientWidth / 2;
    const heightHalf = container.clientHeight / 2;

    markers.forEach(m => {
      tempV.copy(m.pos3D);
      tempV.project(camera);

      if (tempV.z > 1) {
        m.element.style.display = 'none';
        return;
      }
      
      m.element.style.display = 'flex';

      const x = (tempV.x * widthHalf) + widthHalf;
      const y = -(tempV.y * heightHalf) + heightHalf;

      m.element.style.left = `${x}px`;
      m.element.style.top = `${y}px`;
    });

    renderer.render(scene, camera);
  }

  } // End of initMap3D function
});