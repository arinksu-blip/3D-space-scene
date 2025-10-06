import { Injectable, NgZone, signal } from '@angular/core';

declare const THREE: any;

@Injectable({ providedIn: 'root' })
export class SceneService {
    public loading = signal<boolean>(true);
    public loadingMessage = signal<string>('Initializing Universe...');
    public crashed = signal<boolean>(false);

    private scene!: any;
    private camera!: any;
    private renderer!: any;
    private spaceship!: any;
    private planets: any[] = [];
    private asteroids!: any; // InstancedMesh
    private skybox!: any;
    private skyboxMaterial!: any;
    private baseSkyColor = new THREE.Color(0x030318);
    private animationFrameId!: number;

    private keyState: { [key: string]: boolean } = {};
    private mouse = { x: 0, y: 0 };
    private targetShipRotation = { x: 0, y: 0 };

    private readonly logKeyDown = (e: KeyboardEvent) => console.log('Key pressed:', e.code);


    constructor(private ngZone: NgZone) {}

    public init(canvas: HTMLCanvasElement): void {
        this.loadingMessage.set('Creating Scene...');
        this.scene = new THREE.Scene();

        this.loadingMessage.set('Configuring Camera...');
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2500);
        this.camera.position.z = 50;
        this.camera.position.y = 10;

        this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);

        this.loadingMessage.set('Expanding Universe...');
        this.createSkybox();

        this.loadingMessage.set('Igniting Stars...');
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
        this.scene.add(ambientLight);
        const pointLight = new THREE.PointLight(0xffffff, 1.5, 2000);
        pointLight.position.set(100, 100, 100);
        this.scene.add(pointLight);

        this.createStars();
        this.loadingMessage.set('Forming Planets...');
        this.createPlanets();
        this.loadingMessage.set('Scattering Asteroids...');
        this.createAsteroids();
        this.loadingMessage.set('Assembling Spaceship...');
        this.createSpaceship();
        
        window.addEventListener('keydown', this.logKeyDown);

        // Wait for a bit to let the user see the messages
        setTimeout(() => this.loading.set(false), 500);
    }

    private createSkybox(): void {
        const skyGeometry = new THREE.BoxGeometry(2000, 2000, 2000);

        this.skyboxMaterial = new THREE.ShaderMaterial({
            uniforms: {
                topColor: { value: this.baseSkyColor.clone() },
                bottomColor: { value: new THREE.Color(0x000000) }
            },
            vertexShader: `
                varying vec3 vWorldPosition;
                void main() {
                    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
                    vWorldPosition = worldPosition.xyz;
                    gl_Position = projectionMatrix * viewMatrix * worldPosition;
                }
            `,
            fragmentShader: `
                uniform vec3 topColor;
                uniform vec3 bottomColor;
                varying vec3 vWorldPosition;
                void main() {
                    float h = normalize(vWorldPosition).y;
                    gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), 0.8), 0.0)), 1.0);
                }
            `,
            side: THREE.BackSide
        });

        this.skybox = new THREE.Mesh(skyGeometry, this.skyboxMaterial);
        this.scene.add(this.skybox);
    }

    private createSpaceship(): void {
        const group = new THREE.Group();

        const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.2 });
        const bodyGeometry = new THREE.ConeGeometry(3, 10, 8);
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.rotation.x = Math.PI / 2;
        group.add(body);

        const cockpitGeometry = new THREE.SphereGeometry(2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
        const cockpitMaterial = new THREE.MeshStandardMaterial({ color: 0x00aaff, emissive: 0x00aaff, emissiveIntensity: 0.6, roughness: 0.1 });
        const cockpit = new THREE.Mesh(cockpitGeometry, cockpitMaterial);
        cockpit.position.y = 2.5;
        group.add(cockpit);

        const wingGeometry = new THREE.BoxGeometry(12, 1, 4);
        const leftWing = new THREE.Mesh(wingGeometry, bodyMaterial);
        leftWing.position.set(-7, -2, 0);
        leftWing.rotation.z = 0.2;
        group.add(leftWing);
        const rightWing = new THREE.Mesh(wingGeometry, bodyMaterial);
        rightWing.position.set(7, -2, 0);
        rightWing.rotation.z = -0.2;
        group.add(rightWing);

        const thrusterGeometry = new THREE.CylinderGeometry(1.5, 1, 3, 8);
        const thrusterMaterial = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 1.0 });
        const thruster = new THREE.Mesh(thrusterGeometry, thrusterMaterial);
        thruster.position.y = -5;
        thruster.rotation.x = Math.PI / 2;
        group.add(thruster);
        
        this.spaceship = group;
        this.scene.add(this.spaceship);
    }

    private createStars(): void {
        const starGeometry = new THREE.BufferGeometry();
        const starVertices = [];
        const starColors = [];
        const starColor = new THREE.Color();
        const starTypes = [
            { color: 0xffffff, probability: 0.7 }, // White
            { color: 0xffd2a1, probability: 0.15 }, // Yellowish
            { color: 0xa1d2ff, probability: 0.15 }  // Bluish
        ];

        for (let i = 0; i < 15000; i++) {
            const x = (Math.random() - 0.5) * 2000;
            const y = (Math.random() - 0.5) * 2000;
            const z = (Math.random() - 0.5) * 2000;
            starVertices.push(x, y, z);

            const rand = Math.random();
            let cumulativeProbability = 0;
            let chosenColor = starTypes[0].color; // Default to white
            for(const type of starTypes) {
                cumulativeProbability += type.probability;
                if (rand < cumulativeProbability) {
                    chosenColor = type.color;
                    break;
                }
            }

            starColor.set(chosenColor);
            starColors.push(starColor.r, starColor.g, starColor.b);
        }
        starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
        starGeometry.setAttribute('color', new THREE.Float32BufferAttribute(starColors, 3));
        
        const starMaterial = new THREE.PointsMaterial({ 
            size: 0.2, 
            transparent: true, 
            opacity: 0.8,
            vertexColors: true 
        });
        const stars = new THREE.Points(starGeometry, starMaterial);
        this.scene.add(stars);
    }

    private createPlanets(): void {
        const planetData = [
            { color: 0xff5733, size: 25, position: new THREE.Vector3(-200, 50, -300) },
            { color: 0x33ff57, size: 40, position: new THREE.Vector3(300, -100, -600) },
            { color: 0x3357ff, size: 15, position: new THREE.Vector3(150, 20, 250) },
            { color: 0xff33a1, size: 18, position: new THREE.Vector3(80, -90, -200), hasRing: true },
            { color: 0x8e44ad, size: 50, position: new THREE.Vector3(500, 150, -800), hasRing: true },
            { color: 0xd35400, size: 22, position: new THREE.Vector3(-400, -80, 100) },
            { color: 0x1abc9c, size: 30, position: new THREE.Vector3(-100, 120, 500) },
            { color: 0xf1c40f, size: 35, position: new THREE.Vector3(250, 200, -450), hasRing: true }, // Golden yellow planet with rings
            { color: 0x95a5a6, size: 12, position: new THREE.Vector3(-300, 150, 300) }, // Rocky grey moon-like planet
        ];

        planetData.forEach(data => {
            const planetGroup = new THREE.Group();
            const geometry = new THREE.SphereGeometry(data.size, 32, 32);
            const material = new THREE.MeshStandardMaterial({ color: data.color, roughness: 0.9 });
            const planet = new THREE.Mesh(geometry, material);
            planetGroup.add(planet);

            if (data.hasRing) {
                const ringGeometry = new THREE.RingGeometry(data.size * 1.3, data.size * 1.8, 64);
                const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xaaaaaa, side: THREE.DoubleSide, transparent: true, opacity: 0.7 });
                const ring = new THREE.Mesh(ringGeometry, ringMaterial);
                ring.rotation.x = Math.PI / 2.5;
                planetGroup.add(ring);
            }

            planetGroup.position.copy(data.position);
            this.planets.push(planetGroup);
            this.scene.add(planetGroup);
        });
    }

    private createAsteroids(): void {
        const asteroidCount = 1000;
        const baseGeometry = new THREE.IcosahedronGeometry(1, 0); 
        const material = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.8 });
        this.asteroids = new THREE.InstancedMesh(baseGeometry, material, asteroidCount);
        
        const dummy = new THREE.Object3D();
        const spawnRadius = 1000;
        const minDistance = 100;

        for (let i = 0; i < asteroidCount; i++) {
            let position;
            do {
                position = new THREE.Vector3(
                    (Math.random() - 0.5) * spawnRadius * 2,
                    (Math.random() - 0.5) * spawnRadius * 2,
                    (Math.random() - 0.5) * spawnRadius * 2
                );
            } while (position.length() < minDistance);

            dummy.position.copy(position);
            dummy.rotation.set(
                Math.random() * Math.PI * 2,
                Math.random() * Math.PI * 2,
                Math.random() * Math.PI * 2
            );
            
            const scale = Math.random() * 8 + 2;
            dummy.scale.set(scale, scale, scale);
            
            dummy.updateMatrix();
            this.asteroids.setMatrixAt(i, dummy.matrix);
        }

        this.asteroids.instanceMatrix.needsUpdate = true;
        this.scene.add(this.asteroids);
    }

    public animate(): void {
        this.ngZone.runOutsideAngular(() => {
            const loop = () => {
                this.updateScene();
                this.renderer.render(this.scene, this.camera);
                this.animationFrameId = requestAnimationFrame(loop);
            };
            loop();
        });
    }

    private updateScene(): void {
        if (this.spaceship && !this.crashed()) {
            // Collision detection
            const shipRadius = 4;
            const matrix = new THREE.Matrix4();
            const astPosition = new THREE.Vector3();
            const astQuaternion = new THREE.Quaternion();
            const astScale = new THREE.Vector3();

            for (let i = 0; i < this.asteroids.count; i++) {
                this.asteroids.getMatrixAt(i, matrix);
                matrix.decompose(astPosition, astQuaternion, astScale);
                
                const asteroidRadius = astScale.x;
                const distance = this.spaceship.position.distanceTo(astPosition);

                if (distance < shipRadius + asteroidRadius) {
                    this.crashed.set(true);
                    break;
                }
            }

            // Ship movement
            const speed = 0.6;
            this.spaceship.rotation.y += (this.targetShipRotation.y - this.spaceship.rotation.y) * 0.05;
            this.spaceship.rotation.x += (this.targetShipRotation.x - this.spaceship.rotation.x) * 0.05;
            const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.spaceship.quaternion);
            const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.spaceship.quaternion);
            if (this.keyState['w']) this.spaceship.position.add(forward.multiplyScalar(speed));
            if (this.keyState['s']) this.spaceship.position.add(forward.multiplyScalar(-speed));
            if (this.keyState['a']) this.spaceship.position.add(right.multiplyScalar(-speed * 0.7));
            if (this.keyState['d']) this.spaceship.position.add(right.multiplyScalar(speed * 0.7));
            if (this.keyState['q']) this.spaceship.position.y -= speed * 0.7;
            if (this.keyState['e']) this.spaceship.position.y += speed * 0.7;
        }

        if (this.spaceship) {
             // Update skybox color based on proximity to planets
            const weightedColor = new THREE.Color(0, 0, 0);
            let totalWeight = 0;

            this.planets.forEach(planetGroup => {
                const planetMesh = planetGroup.children[0];
                const planetColor = planetMesh.material.color;
                const planetSize = planetMesh.geometry.parameters.radius;
                const planetPosition = planetGroup.position;

                const distance = this.spaceship.position.distanceTo(planetPosition);
                const influenceRange = planetSize * 15;

                if (distance < influenceRange) {
                    const weight = Math.pow(1 - (distance / influenceRange), 2);
                    if (weight > 0) {
                        weightedColor.r += planetColor.r * weight;
                        weightedColor.g += planetColor.g * weight;
                        weightedColor.b += planetColor.b * weight;
                        totalWeight += weight;
                    }
                }
            });

            const finalTopColor = this.baseSkyColor.clone();
            if (totalWeight > 0) {
                weightedColor.r /= totalWeight;
                weightedColor.g /= totalWeight;
                weightedColor.b /= totalWeight;

                const influenceFactor = Math.min(totalWeight, 1.0);
                finalTopColor.lerp(weightedColor, influenceFactor);
            }
            
            this.skyboxMaterial.uniforms.topColor.value.lerp(finalTopColor, 0.05);
            this.skybox.position.copy(this.spaceship.position);

            const relativeCameraOffset = new THREE.Vector3(0, 15, 40);
            const cameraOffset = relativeCameraOffset.applyMatrix4(this.spaceship.matrixWorld);
            this.camera.position.lerp(cameraOffset, 0.1);
            this.camera.lookAt(this.spaceship.position);
        }

        this.planets.forEach((planet, i) => {
            planet.rotation.y += 0.0005 * (i + 1);
            if(planet.children.length > 1) {
              planet.children[1].rotation.z += 0.0002 * (i + 1);
            }
        });
    }

    public reset(): void {
        this.crashed.set(false);
        this.spaceship.position.set(0, 0, 0);
        this.spaceship.rotation.set(0, 0, 0);
        this.targetShipRotation.x = 0;
        this.targetShipRotation.y = 0;
    }

    public handleKeyDown(event: KeyboardEvent): void {
        const key = event.key.toLowerCase();
        if (key === 'r' && this.crashed()) {
            this.reset();
        } else {
            this.keyState[key] = true;
        }
    }
    public handleKeyUp(event: KeyboardEvent): void { this.keyState[event.key.toLowerCase()] = false; }

    public handleMouseMove(event: MouseEvent): void {
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        this.targetShipRotation.y = this.mouse.x * Math.PI * 0.2;
        this.targetShipRotation.x = -this.mouse.y * Math.PI * 0.2;
    }
    
    public handleResize(): void {
        const width = window.innerWidth;
        const height = window.innerHeight;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    public destroy(): void {
        cancelAnimationFrame(this.animationFrameId);
        window.removeEventListener('keydown', this.logKeyDown);
    }
}