document.addEventListener('DOMContentLoaded', () => {

    // ----- CUSTOM SPACE CURSOR -----
    const cursorDot = document.querySelector('.cursor-dot');
    const cursorRing = document.querySelector('.cursor-ring');
    const cursorParticlesContainer = document.getElementById('cursor-particles');
    
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = window.innerWidth / 2;
    let ringY = window.innerHeight / 2;

    // Smooth Cursor Animation Loop
    const renderCursor = () => {
        // Dot follows instantly
        if (cursorDot) {
            cursorDot.style.transform = `translate(${mouseX}px, ${mouseY}px)`;
        }
        
        // Ring follows with easing (lerp)
        ringX += (mouseX - ringX) * 0.15;
        ringY += (mouseY - ringY) * 0.15;
        if (cursorRing) {
            cursorRing.style.transform = `translate(${ringX}px, ${ringY}px)`;
        }

        requestAnimationFrame(renderCursor);
    };
    requestAnimationFrame(renderCursor);

    // Track Mouse
    window.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;

        // Create trailing particle on movement
        if (Math.random() > 0.5) { // Control particle density
            createCursorParticle(mouseX, mouseY);
        }
    });

    // Particle Generator
    const createCursorParticle = (x, y) => {
        if (!cursorParticlesContainer) return;

        const particle = document.createElement('div');
        particle.classList.add('cursor-particle');
        
        // Randomize slight offset from center
        const offsetX = (Math.random() - 0.5) * 20;
        const offsetY = (Math.random() - 0.5) * 20;
        
        particle.style.left = `${x + offsetX}px`;
        particle.style.top = `${y + offsetY}px`;

        cursorParticlesContainer.appendChild(particle);

        // Remove particle from DOM after animation completes
        setTimeout(() => {
            particle.remove();
        }, 800);
    };

    // Hover Effects
    const interactiveElements = document.querySelectorAll('a, button, .btn, .skill-card, .project-card, .glass-bubble');
    interactiveElements.forEach(el => {
        el.addEventListener('mouseenter', () => {
            document.body.classList.add('cursor-hover');
        });
        el.addEventListener('mouseleave', () => {
            document.body.classList.remove('cursor-hover');
        });
    });

    // Remove loader smoothly
    setTimeout(() => {
        const loader = document.getElementById('loader');
        if(loader) {
            loader.style.opacity = '0';
            setTimeout(() => loader.remove(), 1000);
        }
    }, 1500);
    
    // Scroll Reveals
    const reveals = document.querySelectorAll('.reveal');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, { threshold: 0.1 });
    reveals.forEach(r => observer.observe(r));
    
    // Three.js Setup
    const canvas = document.getElementById('galaxy');
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05050f, 0.04);
    
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 4, 12);
    camera.lookAt(0, 0, 0);
    
    const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    // Milky Way Galaxy Parameters
    const parameters = {
        count: 20000, 
        size: 0.035,   // Made slightly larger for better illumination
        radius: 28,   
        branches: 5,
        spin: 1.2,
        randomness: 0.8,
        randomnessPower: 3,
        insideColor: '#ffffff',
        outsideColor: '#7ba7ff' // Brighter neon blue instead of dim blue
    };
    
    let geometry = null;
    let material = null;
    let points = null;
    const originalPositions = [];
    
    const generateGalaxy = () => {
        if (points !== null) {
            geometry.dispose();
            material.dispose();
            scene.remove(points);
            originalPositions.length = 0;
        }
    
        geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(parameters.count * 3);
        const colors = new Float32Array(parameters.count * 3);
    
        const colorInside = new THREE.Color(parameters.insideColor);
        const colorOutside = new THREE.Color(parameters.outsideColor);
        const colorPurple = new THREE.Color('#9b59b6');
    
        for (let i = 0; i < parameters.count; i++) {
            const i3 = i * 3;
            const radius = Math.random() * parameters.radius;
            const spinAngle = radius * parameters.spin;
            const branchAngle = ((i % parameters.branches) / parameters.branches) * Math.PI * 2;
            
            const randomX = Math.pow(Math.random(), parameters.randomnessPower) * (Math.random() < 0.5 ? 1 : -1);
            const randomY = Math.pow(Math.random(), parameters.randomnessPower) * (Math.random() < 0.5 ? 1 : -1);
            const randomZ = Math.pow(Math.random(), parameters.randomnessPower) * (Math.random() < 0.5 ? 1 : -1);
    
            const x = Math.cos(branchAngle + spinAngle) * radius + randomX;
            const y = randomY * (2 - (radius / parameters.radius)); // Flatter core, thicker edges
            const z = Math.sin(branchAngle + spinAngle) * radius + randomZ;
    
            positions[i3] = x;
            positions[i3 + 1] = y;
            positions[i3 + 2] = z;
    
            originalPositions.push({ x, y, z });
    
            const mixedColor = colorInside.clone().lerp(colorOutside, radius / parameters.radius);
            if (Math.random() > 0.6) mixedColor.lerp(colorPurple, 0.4); // Add purple nebula variance
    
            colors[i3] = mixedColor.r;
            colors[i3 + 1] = mixedColor.g;
            colors[i3 + 2] = mixedColor.b;
        }
    
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    
        material = new THREE.PointsMaterial({
            size: parameters.size,
            sizeAttenuation: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            vertexColors: true,
            transparent: true,
            opacity: 1 // Max opacity for vibrant stars
        });
    
        points = new THREE.Points(geometry, material);
        points.rotation.x = Math.PI * 0.15; // Initial tilt
        points.rotation.z = Math.PI * 0.1;
        scene.add(points);
    };
    
    generateGalaxy();

    // --- ADDING ACTUAL MILKY WAY BACKGROUND ---
    // Creating a large sphere environment map with a realistic Milky Way / Nebulous space texture
    const textureLoader = new THREE.TextureLoader();
    const spaceTexture = textureLoader.load('https://images.unsplash.com/photo-1462331940025-496dfbfc7564?q=80&w=2000&auto=format&fit=crop'); 
    
    const envGeometry = new THREE.SphereGeometry(60, 64, 64);
    const envMaterial = new THREE.MeshBasicMaterial({
        map: spaceTexture,
        side: THREE.BackSide, // Render on the inside of the sphere
        transparent: true,
        opacity: 0.4, // Subtle majestic background blend
        depthWrite: false
    });
    
    const spaceEnvironment = new THREE.Mesh(envGeometry, envMaterial);
    scene.add(spaceEnvironment);
    // ------------------------------------------
    
    // Mouse Interaction for Gravity
    const mouse = new THREE.Vector2(-2, -2);
    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const targetVector = new THREE.Vector3();
    
    window.addEventListener('mousemove', (event) => {
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    });
    
    // Shooting Stars (Motion blur style using trailing lines)
    class ShootingStar {
        constructor() {
            this.group = new THREE.Group();
            this.active = false;
            
            const geo = new THREE.BufferGeometry();
            const positions = new Float32Array(6); // 2 vertices
            geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            
            const mat = new THREE.LineBasicMaterial({ 
                color: 0xffffff,
                transparent: true,
                opacity: 0,
                blending: THREE.AdditiveBlending
            });
            
            this.line = new THREE.Line(geo, mat);
            this.group.add(this.line);
            scene.add(this.group);
            
            this.reset();
        }
        
        reset() {
            this.active = false;
            this.startX = (Math.random() - 0.5) * 60;
            this.startY = Math.random() * 30 + 10;
            this.startZ = (Math.random() - 0.5) * 30 - 10;
            
            this.speed = Math.random() * 0.8 + 0.4;
            this.length = Math.random() * 8 + 4;
            this.progress = 0;
            
            this.line.material.opacity = 0;
            
            setTimeout(() => { this.active = true; }, Math.random() * 8000);
        }
        
        update() {
            if (!this.active) return;
            
            this.progress += this.speed;
            const currentX = this.startX - this.progress;
            const currentY = this.startY - (this.progress * 0.8);
            
            const pos = this.line.geometry.attributes.position.array;
            
            // Head (leading tip)
            pos[0] = currentX;
            pos[1] = currentY;
            pos[2] = this.startZ;
            
            // Tail (trailing edge)
            pos[3] = currentX + this.length;
            pos[4] = currentY + (this.length * 0.8);
            pos[5] = this.startZ;
            
            this.line.geometry.attributes.position.needsUpdate = true;
            
            // Smooth fade in and out curve
            let op = 1.0;
            if (this.progress < 5) op = this.progress / 5;
            else if (this.progress > 40) op = Math.max(0, 1 - ((this.progress - 40) / 10));
            
            this.line.material.opacity = op * (Math.random() * 0.4 + 0.6); // Flicker slightly
            
            if (this.progress > 50) {
                this.reset();
            }
        }
    }
    
    // Init shooting stars pool
    const shootingStars = Array.from({ length: 6 }, () => new ShootingStar());
    
    // Scroll handling for Space Journey
    let scrollY = window.scrollY;
    let targetCameraZ = 12;
    let targetCameraY = 4;
    let targetRotationX = Math.PI * 0.15;
    
    window.addEventListener('scroll', () => {
        scrollY = window.scrollY;
        // Calculate max scrollable height (document height - viewport height)
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const scrollProgress = Math.min(1, Math.max(0, scrollY / maxScroll));
        
        // Travelling deeper into the galaxy
        targetCameraZ = 12 - (scrollProgress * 9);
        targetCameraY = 4 - (scrollProgress * 3);
        
        // Change tilt dynamically
        targetRotationX = Math.PI * 0.15 + (scrollProgress * Math.PI * 0.25);
    });
    
    // Animation Loop
    const clock = new THREE.Clock();
    
    const tick = () => {
        const elapsedTime = clock.getElapsedTime();
    
        if (points) {
            // Natural cinematic slow rotation
            points.rotation.y = elapsedTime * 0.015;
            points.rotation.x += (targetRotationX - points.rotation.x) * 0.05;
            
            // Gravity effect calculations
            raycaster.setFromCamera(mouse, camera);
            raycaster.ray.intersectPlane(plane, targetVector);
            
            const positions = points.geometry.attributes.position.array;
            const inverseMatrix = new THREE.Matrix4().copy(points.matrixWorld).invert();
            const localTarget = targetVector.clone().applyMatrix4(inverseMatrix);
            
            for(let i = 0; i < parameters.count; i++) {
                const i3 = i * 3;
                const orig = originalPositions[i];
                
                const px = positions[i3];
                const py = positions[i3+1];
                const pz = positions[i3+2];
                
                // Gravity attraction logic only when mouse is active in view
                const dx = localTarget.x - orig.x;
                const dy = localTarget.y - orig.y;
                const dz = localTarget.z - orig.z;
                const distSq = dx*dx + dy*dy + dz*dz;
                
                if (distSq < 20 && mouse.x > -1.5) {
                    const force = 0.8 / (distSq + 1); // Inverse square approximation
                    positions[i3] += (orig.x + dx * force - px) * 0.1;
                    positions[i3+1] += (orig.y + dy * force - py) * 0.1;
                    positions[i3+2] += (orig.z + dz * force - pz) * 0.1;
                } else {
                    // Elastic return to original mapping
                    positions[i3] += (orig.x - px) * 0.03;
                    positions[i3+1] += (orig.y - py) * 0.03;
                    positions[i3+2] += (orig.z - pz) * 0.03;
                }
            }
            points.geometry.attributes.position.needsUpdate = true;
        }
    
        shootingStars.forEach(star => star.update());
    
        // Slowly rotate the actual milky way environmental texture as well
        if (spaceEnvironment) {
            spaceEnvironment.rotation.y = elapsedTime * 0.002;
            spaceEnvironment.rotation.x = elapsedTime * 0.001;
        }

        // Smooth camera movement interpolation
        camera.position.z += (targetCameraZ - camera.position.z) * 0.05;
        camera.position.y += (targetCameraY - camera.position.y) * 0.05;
        camera.lookAt(0, 0, 0); // Always look at core
    
        renderer.render(scene, camera);
        window.requestAnimationFrame(tick);
    };
    
    tick();
    
    // Resize Listener
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    });
    
});
