// All site content lives here. Edit this file to change text, links or media.

export const PERSON = {
  name: 'Ashwik Manoj Tatineni',
  role: 'Mechatronics & Robotics Engineer',
  email: 'at6287@nyu.edu',
  linkedin: 'https://linkedin.com/in/ashwik-manoj-tatineni',
  github: 'https://github.com/AshwikManojTatineni',
  location: 'Brooklyn, NY',
};

// The lab's bio: who runs it, and what it can build at every layer of a robot.
export const BIO = {
  lede: 'I build across different areas of robotics, from mechanisms and electronics to perception and control, and research AI to turn ideas into solutions that work.',
  paragraphs: [
    'In short: I’m a creative engineer who likes to experiment. When a new paper, model, simulator or tool comes out, I want to try it on a robot, and that usually happens within the week. Robot-learning models, physics simulators, new sensors and AI agents have all ended up on my bench.',
    'Some of those experiments grow into real projects: a wildfire swarm of drones and ground robots, a wrist exoskeleton for rehabilitation, a clinical copilot. The rest teach me something I use in the next build.',
  ],
  stack: [
    { layer: 'Mechanical', can: 'CAD in SolidWorks, machine design, mechanisms, pneumatics, 3D printing and CNC, simulation in ANSYS.' },
    { layer: 'Electrical & embedded', can: 'Microcontrollers, motor drivers, custom sensor arrays, signal conditioning, data acquisition, LabVIEW.' },
    { layer: 'Control', can: 'PID, PD and torque control, adaptive force control, safety limits on every axis, telerobotic architectures.' },
    { layer: 'Perception', can: 'Detection and tracking (YOLOv8, DeepSORT), visual place recognition, stereo depth, camera models, IMU fusion.' },
    { layer: 'Learning & autonomy', can: 'RL in Isaac Lab (PPO, MAPPO), imitation learning (ACT), VLA policies, multi-robot planning and coordination.' },
    { layer: 'Software & product', can: 'Python and C++, ROS 2, simulation pipelines, web apps, graph databases and AI agents that ship.' },
  ],
  notes: [
    'I build against the clock for fun: a clinical copilot, an investor research tool, a second brain and a network for AI builders all started at hackathons.',
    'Off the bench I train judo at NYU (yellow belt), which teaches balance better than any controller.',
  ],
};

// Project categories: the robot's numbered parts on the lab sheet point at these.
export const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'perception', label: 'Perception' },
  { id: 'controls', label: 'Controls' },
  { id: 'mechatronics', label: 'Mechatronics' },
  { id: 'rehab', label: 'Rehab / Wearable' },
  { id: 'embodiedai', label: 'Embodied AI' },
  { id: 'planning', label: 'Motion Planning' },
];

// The hallway: one door per entry, oldest first, so the robot walks forward in time.
export const HALLWAY = [
  {
    kind: 'Education',
    icon: 'cap',
    title: 'B.Tech, Mechatronics Engineering',
    tag: 'SRM',
    sub: 'Specialization in Robotics',
    org: 'SRM University',
    where: 'Chennai, India',
    when: 'Graduated July 2024',
    year: '2024',
    bullets: [],
    moreLabel: 'Related coursework',
    groups: [
      { label: 'Software & AI', items: ['Programming for Problem Solving', 'Numerical Methods for Engineers', 'Introduction to Artificial Intelligence', 'Computer Vision and Its Applications', 'Artificial Intelligence for Robotics and Vision'] },
      { label: 'Mechanical', items: ['Engineering Graphics and Design', 'Civil and Mechanical Engineering Workshop', 'Thermodynamics and Heat Transfer', 'Mechanics of Solids and Fluids', 'Kinematics and Dynamics of Rigid Bodies and Mechanisms', 'Fluid Power System and Automation', 'Machine Design', 'Manufacturing Processes', 'Energy Systems for Buildings'] },
      { label: 'Electrical & Electronics', items: ['Basic Electrical and Electronics Engineering', 'Electrical Machines and Actuators', 'Solid State Devices and Circuits', 'Electrical and Electronics Laboratory', 'Digital Systems and Microprocessors', 'Sensors and Signal Conditioning', 'Power Electronics and Drives', 'Microcontrollers and Embedded Systems', 'Sustainable Energy'] },
      { label: 'Robotics & Mechatronics', items: ['System Dynamics', 'Linear and Digital Control Systems', 'Robotics', 'Applied Robotics', 'Planning and Decision Making in Robotics', 'Design of Mechatronics Systems', 'Systems Engineering and Management for Robotics'] },
      { label: 'Math & Science', items: ['Calculus and Linear Algebra', 'Advanced Calculus and Complex Analysis', 'Transforms and Boundary Value Problems', 'Probability and Statistics', 'Physics: Electromagnetic Theory, Quantum Mechanics, Waves and Optics', 'Chemistry', 'Biology'] },
      { label: 'Projects & training', items: ['Final-Year Project', 'Minor Project', 'Industrial Training I'] },
    ],
  },
  {
    kind: 'Experience',
    icon: 'gear',
    title: 'Research Intern',
    tag: 'SRM LAB',
    sub: 'Motion Analysis Lab: motion control of a vertical stacking mobile robot',
    org: 'SRM University',
    where: 'Chennai, India',
    when: 'Jul – Aug 2023',
    year: '2023',
    bullets: [
      'Designed and assembled a differential-drive robot with a pneumatic piston base and conveyor system for vertical stacking.',
      'Built a line-following robot using PID control for stable, precise path tracking.',
    ],
  },
  {
    kind: 'Education',
    icon: 'cap',
    title: 'M.S., Mechatronics and Robotics',
    tag: 'NYU',
    sub: 'Tandon School of Engineering',
    org: 'New York University',
    where: 'Brooklyn, NY',
    when: 'May 2026',
    year: '2026',
    bullets: [],
    moreLabel: 'Coursework',
    groups: [
      { label: 'Fall 2024', items: ['ROB-GY 5103 · Mechatronics', 'ROB-GY 6003 · Foundations of Robotics', 'ROB-GY 6013 · Mathematics for Robotics'] },
      { label: 'Spring 2025', items: ['ROB-GY 6103 · Advanced Mechatronics', 'ROB-GY 6423 · Interactive Medical Robotics', 'MG-GY 7703 · Entrepreneurship'] },
      { label: 'Fall 2025', items: ['ROB-GY 6203 · Robot Perception', 'ROB-GY 6323 · Reinforcement Learning and Optimal Control for Autonomous Systems I', 'ROB-GY 996X · MS Project'] },
    ],
  },
  {
    kind: 'Experience',
    icon: 'arm',
    title: 'Graduate Researcher',
    tag: 'NYU FAMS',
    sub: 'Flexible AI-enabled Mechatronic Systems Lab (FAMS)',
    org: 'New York University',
    where: 'Brooklyn, NY',
    when: 'Jan 2025 – Present',
    year: '2025',
    bullets: [],
    moreLabel: 'Research work',
    groups: [
      { label: '3-axis wrist exoskeleton', items: [
        'Developed the torque-control algorithm for a 3-axis exoskeleton for neuromuscular wrist rehabilitation on a Maxon EPOS4 module.',
        'Integrated safety limits across each axis to protect the patient during sessions.',
        'Patent application pending: Wrist Rehabilitation System with Robotic Wrist Exoskeleton, Adaptive Control and Sensor Integration.',
        { project: 'wrist-exo' },
      ] },
      { label: 'Immersive VR rehabilitation', items: [
        'Built an immersive VR environment with the Meta SDK and Unity, with real-time sensor integration.',
        'Bridges physical hardware signals with responsive virtual interfaces.',
        { project: 'vr-rehab' },
      ] },
      { label: 'Capacitive pressure sensing', items: [
        'Developed a custom capacitive pressure-sensor array that maps plantar pressure for gait analysis.',
        { project: 'pressure-sensor' },
      ] },
      { label: 'Haptic glove', items: [
        'Calibrated the haptic glove’s sensors and programmed their data acquisition for rehabilitation interfaces.',
        { project: 'haptic-glove' },
      ] },
    ],
  },
  {
    kind: 'Experience',
    icon: 'board',
    title: 'MAE Department Course Assistant',
    tag: 'NYU MAE',
    sub: 'ROB-UY-3404 / ROB-GY 6423',
    org: 'New York University',
    where: 'Brooklyn, NY',
    when: 'Sep 2025 – May 2026',
    year: '2025',
    bullets: [
      'Guided students through MATLAB & Simulink simulations of two-channel telerobotic architectures for position and velocity tracking.',
      'Supported course projects, assignments and technical implementation.',
    ],
  },
  {
    kind: 'Experience',
    icon: 'sock',
    title: 'Co-Founder & CEO',
    tag: 'VELA',
    sub: 'Vela: stealth healthcare startup for recovery at home',
    org: 'Vela',
    where: 'New York, NY',
    when: 'May 2026 – Present',
    year: '2026',
    link: { href: 'https://ashwikmanojtatineni.github.io/vela/', label: 'Visit Vela' },
    bullets: [
      'Building a wearable for biomechanical sensing and an AI monitoring platform that captures recovery data clinicians never see.',
      'Ran customer discovery with clinicians, patients and healthcare stakeholders through NYU’s Regional I-Corps program.',
    ],
  },
];

// Skills, drawn as the robot's parts list.
export const PARTS = [
  { item: 'Programming', desc: 'Python · C++ · C · Embedded C · MATLAB · JavaScript / TypeScript · SQL · Cypher · Bash' },
  { item: 'Robotics & Autonomy', desc: 'ROS 2 · ROS · Motion Planning (A*, Dijkstra, PRM, potential fields) · Kinematics & Dynamics · Multi-robot Coordination · Localization & Sensor Fusion · Telerobotics' },
  { item: 'Controls', desc: 'Control Systems · PID / PD · Torque & Force Control · Adaptive Control · Optimal Control · Linear & Digital Control' },
  { item: 'AI & Learning', desc: 'Computer Vision · OpenCV · YOLOv8 · DeepSORT · PyTorch · Deep Learning · Reinforcement Learning (PPO, MAPPO, skrl) · Imitation Learning (ACT) · VLA Policies (π₀, GR00T) · LLM Agents' },
  { item: 'Simulation', desc: 'Isaac Lab · Isaac Sim · Pegasus · Gazebo · Simulink · Unity · MATLAB Robotics System Toolbox' },
  { item: 'Hardware & Sensing', desc: 'Embedded Systems · Microcontrollers · Motor Control · Wearable & Capacitive Sensors · IMUs · Stereo Cameras · Haptic Interfaces · Pneumatics · Sensor Integration · Data Acquisition' },
  { item: 'Software & Cloud', desc: 'Git & GitHub · Linux · HPC & SLURM · Streamlit · React · Three.js · Cloudflare Workers & D1 · Neo4j / graph databases · NVIDIA NIM · Gemini API · Meta XR SDK' },
  { item: 'Engineering', desc: 'SolidWorks · Simulink · ANSYS · fluidsim (CFD) · LabVIEW · CNC Machining · 3D Printing · Machine Design · Prototyping' },
];

// Projects. `orb` is the small looping preview shown inside the floating orb;
// `media` is what opens in the detail sheet. `figure` draws a line figure when there is no footage.
export const PROJECTS = [
  {
    id: 'wildfire-swarm',
    title: 'Wildfire Swarm: Drones and Ground Robots Fighting Fire',
    date: 'Nov 2026 – Present',
    cats: ['embodiedai', 'planning', 'perception', 'controls'],
    tags: ['Isaac Lab', 'Isaac Sim 6.2', 'Pegasus', 'MAPPO', 'skrl', 'Multi-robot', 'Crazyflie', 'Nova Carter'],
    orb: 'media/orb/wildfire-swarm',
    media: [{ type: 'video', src: 'media/full/wildfire-swarm.mp4', caption: 'Demo: live map of a harmonic-potential-field run in Isaac Sim 6.2 with Pegasus. Triangles are the UAVs, blue dots the ground robots, orange cells the fire, white lines the radio links.' }],
    links: [{ href: 'https://github.com/AshwikManojTatineni/wildfire_swarm', label: 'Code' }],
    scope: 'Scope: a heterogeneous robot team for wildfire response. Three thermal UAVs and four Nova Carter ground robots work in a dense generated forest where fires ignite at random. The drones search for hotspots and follow smoke upwind; the ground robots drive to the fire, stop and suppress it, while the team spreads out to reach every section and keep the burned area small.',
    bullets: [
      'Trains all seven agents together with multi-agent PPO (MAPPO, skrl) in Isaac Lab, across thousands of parallel forests on one GPU, on NYU’s Torch HPC cluster.',
      'Each robot keeps its own heat, smoke and obstacle maps and merges them over lossy radio links; ground robots localize from wheel odometry, noisy GPS and LiDAR map matching, and drones assign robots to each fire by its size.',
      'A separate fire-service process models heat flux, smoke drift and each robot’s heat dose, after Fire as a Service (IROS 2026).',
      'Benchmarks the learned policy against eight classical multi-robot planners on the same forests and fires: artificial and harmonic potential fields, Dijkstra with pure pursuit, RVO and DWA, PRM, boids and consensus.',
    ],
  },
  {
    id: 'quadruped-rl',
    title: 'Quadruped Locomotion via Reinforcement Learning',
    date: 'Nov – Dec 2025',
    cats: ['controls', 'embodiedai'],
    tags: ['Isaac Lab', 'Unitree Go2', 'RL', 'PD Control', 'Raibert Heuristics'],
    orb: 'media/orb/quadruped-rl',
    media: [{ type: 'video', src: 'media/full/quadruped.mp4' }],
    links: [{ href: 'asserts/Quadraped Simulation/RL_Project_Report.pdf', label: 'Project report (PDF)' }],
    bullets: [
      'Trained a locomotion policy for a Unitree Go2 in Isaac Lab, from a baseline velocity tracker to a stable gait with action-rate regularization.',
      'Implemented an explicit PD torque controller (Kp = 20, Kd = 0.5) with Raibert heuristics and gait-clock logic for physically consistent foot placement.',
      'Randomized actuator friction at every reset, which cut policy jitter and made the gait robust to dynamic uncertainty.',
    ],
  },
  {
    id: 'visual-nav',
    title: 'Autonomous Visual Navigation Robot',
    date: 'Oct – Dec 2025',
    cats: ['perception', 'planning', 'embodiedai'],
    tags: ['ResNet50', 'A*', 'Topological Graph', 'Ball Tree'],
    orb: 'media/orb/visual-nav',
    media: [
      { type: 'video', src: 'media/full/visual-nav-0.mp4' },
      { type: 'video', src: 'media/full/visual-nav-1.mp4' },
    ],
    bullets: [
      'Built a mapless navigation pipeline: ResNet50 global features (2048-D) from 3,751 exploration images form a sparse weighted topological graph.',
      'Planned with A* on the graph and localized in real time with Ball Tree nearest-neighbour queries (O(log N)).',
      'Added stuck detection from feature variance across frames, triggering online replanning after perceptual aliasing or localization failures.',
    ],
  },
  {
    id: 'gait-tracking',
    title: 'Movement Tracking Parallel Manipulator for Gait Rehabilitation',
    date: 'Feb – May 2025',
    cats: ['perception', 'rehab'],
    tags: ['Computer Vision', 'IMU', 'Pinhole Model', '3-RPS'],
    orb: 'media/orb/gait-tracking',
    media: [
      { type: 'video', src: 'media/full/gait-parallel.mp4' },
      { type: 'video', src: 'media/full/teleop-serial.mp4' },
    ],
    bullets: [
      'Led the computer-vision pipeline for a 3-RPS parallel manipulator on a gantry, enabling real-time tracking and gait motion control from a vision target.',
      'Designed a custom target box housing an IMU for the hybrid platform.',
      'Implemented pixel-to-world mapping and depth estimation with the pinhole camera model.',
    ],
  },
  {
    id: 'lerobot',
    title: 'LeRobot Hackathon: Sandwich-Making Bot',
    date: 'Apr 2025',
    cats: ['mechatronics', 'embodiedai'],
    tags: ['LeRobot S-100', 'ACT Policy', 'VLA', 'π₀', 'GR00T N1.5'],
    orb: 'media/orb/lerobot',
    media: [
      { type: 'video', src: 'media/full/lerobot-3.mp4' },
      { type: 'video', src: 'media/full/lerobot-1.mp4' },
      { type: 'video', src: 'media/full/lerobot-2.mp4' },
    ],
    bullets: [
      'Assembled a LeRobot S-100 arm and recorded 100 demonstration episodes per task.',
      'Trained an ACT policy on the demonstrations for sequential manipulation.',
      'Worked hands-on with VLA policies including π₀ and NVIDIA GR00T N1.5.',
    ],
  },
  {
    id: 'wrist-exo',
    title: '3-Axis Exoskeleton for Neuromuscular Wrist Rehabilitation',
    date: 'Jan 2025 – Present',
    cats: ['rehab', 'controls'],
    lab: 'Graduate research · NYU FAMS',
    tags: ['EPOS4', 'Torque Control', 'Exoskeleton', 'Patent pending'],
    orb: 'media/orb/wrist-exo',
    still: true,
    media: [
      { type: 'image', src: 'media/full/3-axis-exoskeleton_0.jpg' },
      { type: 'image', src: 'media/full/3-axis-exoskeleton-1.jpg' },
    ],
    bullets: [
      'Developed the torque-control algorithm for a 3-axis wrist exoskeleton on an EPOS4 module.',
      'Integrated safety limits on every axis to protect the patient during sessions.',
      'Patent application pending: Wrist Rehabilitation System with Robotic Wrist Exoskeleton, Adaptive Control and Sensor Integration.',
    ],
  },
  {
    id: 'vr-rehab',
    title: 'Immersive VR Rehabilitation Environment',
    date: 'Jan 2025 – Present',
    cats: ['rehab', 'embodiedai'],
    lab: 'Graduate research · NYU FAMS',
    tags: ['Meta SDK', 'Unity', 'VR', 'Sensor Integration'],
    orb: 'media/orb/vr-rehab',
    media: [{ type: 'video', src: 'media/full/vr.mp4' }],
    bullets: [
      'Built an immersive VR environment with the Meta SDK and Unity, driven by real-time sensor data.',
      'Bridges physical hardware signals and responsive virtual interfaces for rehabilitation.',
    ],
  },
  {
    id: 'cipn-sock',
    title: 'Multimodal Recovery Sock for CIPN',
    date: 'Jan 2025 – Present',
    cats: ['rehab'],
    tags: ['Wearable', 'CIPN', 'Fabrication', 'Invention disclosure'],
    orb: 'media/orb/cipn-sock',
    media: [
      { type: 'video', src: 'media/full/cipn-sock.mp4' },
      { type: 'image', src: 'media/full/cipn.jpg' },
    ],
    bullets: [
      'Fabricated a multimodal recovery sock for patients with chemotherapy-induced peripheral neuropathy (CIPN).',
      'Combines several sensing and stimulation modalities for lower-limb recovery.',
      'Invention disclosure and patent filing in process with NYU Technology Ventures and Innovation.',
    ],
  },
  {
    id: 'pressure-sensor',
    title: 'Capacitive Pressure Sensor Array for Gait Analysis',
    date: 'Jan 2025 – Present',
    cats: ['rehab', 'perception'],
    lab: 'Graduate research · NYU FAMS',
    tags: ['Capacitive Sensing', 'Gait Analysis', 'Custom Sensor'],
    orb: 'media/orb/pressure-sensor',
    media: [
      { type: 'video', src: 'media/full/gait-analysis.mp4' },
      { type: 'image', src: 'media/full/pressuresensor.jpg' },
    ],
    bullets: [
      'Developed a custom capacitive pressure-sensor array for gait analysis.',
      'Maps plantar pressure to support rehabilitation diagnostics.',
    ],
  },
  {
    id: 'haptic-glove',
    title: 'Haptic Glove Sensor Calibration',
    date: 'Jan 2025 – Present',
    cats: ['rehab'],
    lab: 'Graduate research · NYU FAMS',
    tags: ['Haptics', 'Calibration', 'DAQ', 'Wearable'],
    orb: 'media/orb/haptic-glove',
    still: true,
    media: [
      { type: 'image', src: 'media/full/haptic-glove_0.jpg' },
      { type: 'image', src: 'media/full/haptic-glove-2.jpg' },
    ],
    bullets: [
      'Calibrated the glove’s sensors and programmed their data acquisition.',
      'Part of research on immersive rehabilitation interfaces.',
    ],
  },
  {
    id: 'tracking-system',
    title: '2-Axis Tracking System Using Deep Learning',
    date: 'Nov 2023 – Apr 2024',
    cats: ['perception', 'mechatronics'],
    tags: ['YOLOv8', 'DeepSORT', 'MVS SDK', 'Real-time'],
    orb: 'media/orb/tracking-system',
    media: [{ type: 'video', src: 'media/full/tracking.mp4' }],
    bullets: [
      'Built a 2-axis tracker that detects 80 object classes and follows one user-selected object in real time.',
      'Acquired images through the MVS SDK, with YOLOv8 for detection and DeepSORT for tracking.',
      'Mouse input re-targets the motors to keep the object centred in frame.',
    ],
  },
  {
    id: 'holonomic-robot',
    title: 'Autonomous Indoor Navigation for a Holonomic Robot',
    date: 'Aug – Oct 2023',
    cats: ['mechatronics', 'planning', 'controls'],
    tags: ['Holonomic Drive', 'PRM', 'Stereo Camera', 'Dead Reckoning'],
    orb: 'media/orb/holonomic-robot',
    media: [{ type: 'video', src: 'media/full/holonomic.mp4' }],
    bullets: [
      'Built a holonomic robot that reaches goal positions along PRM path points generated from stereo-camera data.',
      'Derived and validated its kinematic model for path planning and dead-reckoning motion.',
    ],
  },
  {
    id: 'stacking-robot',
    title: 'Vertical Stacking Mobile Robot',
    date: 'Jul – Aug 2023',
    cats: ['mechatronics'],
    tags: ['Differential Drive', 'Pneumatics', 'Conveyor'],
    figure: 'stack',
    media: [],
    bullets: [
      'Designed and assembled a differential-drive robot with a pneumatic piston base and a conveyor for vertical stacking.',
      'Mechanical design, fabrication and integration at the Motion Analysis Lab, Chennai.',
    ],
  },
  {
    id: 'line-follower',
    title: 'Line-Following Robot with PID Control',
    date: 'Jul – Aug 2023',
    cats: ['controls', 'mechatronics'],
    tags: ['PID', 'Differential Drive', 'Path Following'],
    figure: 'line',
    media: [],
    bullets: [
      'Built a line-following robot with PID control for stable, precise path tracking.',
      'Part of the vertical stacking robot research at the Motion Analysis Lab.',
    ],
  },
  {
    id: 'force-control',
    title: 'Virtual Force Measurement & Adaptive Control',
    date: 'Nov 2025 – Apr 2026',
    cats: ['controls'],
    lab: 'Coursework project',
    tags: ['Gazebo', 'ROS', 'MATLAB', 'Force/Torque', 'Adaptive Control'],
    figure: 'force',
    media: [],
    links: [{ href: 'https://www.mathworks.com/help/robotics/robotmanipulator/ug/object-detection-motion-planning-gazebo-example.html', label: 'Reference: MathWorks Gazebo example' }],
    scope: 'A coursework project built on MathWorks’ manipulator example for object detection and motion planning in Gazebo, extended with a virtual force/torque sensor and a force-aware controller.',
    bullets: [
      'Built a Gazebo simulation with a virtual end-effector force/torque sensor, streaming WrenchStamped data through ROS/MATLAB for contact analysis.',
      'Developed a closed-loop adaptive controller that changes manipulator velocity and grasp strategy from live force feedback, with dynamic thresholds that prevent safety violations during hand-offs.',
      'Logged peak force, standard deviation and contact duration to evaluate grasp stability and tune the speed-versus-safety trade-off.',
    ],
  },
];

// Products built at hackathons.
export const BUILDS = [
  {
    id: 'hdos',
    event: 'NYC AI Nexus Build Day',
    title: 'HDOS: clinical diagnostic copilot',
    image: 'media/hack/hdos.jpg',
    figure: 'flow',
    summary: 'A chat copilot for clinicians working up a patient’s labs. I built a graph database of about 24,000 conditions (Disease Ontology and Mondo) with backlink traceability for about 2,600 of them: every probability links back to the readings, datasets and sources behind it. It is meant to list the conditions that could explain the results, suggest the test that best tells them apart, flag the diagnosis about to be missed, and answer the clinician’s questions in chat. Decision support, not a diagnosis.',
    tags: ['Python', 'Graph database', 'Bayesian graph', 'NVIDIA NIM', 'Chat agent'],
    links: [
      { href: 'hdos/', label: 'Recorded demo' },
      { href: 'https://github.com/AshwikManojTatineni/hdos-kit', label: 'Code' },
    ],
  },
  {
    id: 'scout',
    title: 'Evidence Scout',
    event: 'NYC VC Hackathon',
    image: 'media/hack/scout.jpg',
    figure: 'funnel',
    summary: 'A sourcing and diligence workspace for early-stage investors. It turns pitches and public signals into a source-backed record: which claims hold, which evidence is missing, and what to ask next. Started as a deal-flow and founder-ranking engine.',
    tags: ['React', 'Cloudflare Workers', 'D1', 'NVIDIA NIM'],
    links: [
      { href: 'https://ashwikmanojtatineni.github.io/Scoot/', label: 'Live app' },
      { href: 'https://github.com/AshwikManojTatineni/Scoot', label: 'Code' },
      { href: 'https://github.com/AshwikManojTatineni/VC-NYC-Hackathon', label: 'Hackathon prototype' },
    ],
  },
  {
    id: 'second-brain',
    title: 'Second Brain with Relate',
    event: 'Hackathon build',
    image: 'media/hack/second-brain-graph.jpg',
    figure: 'graph',
    summary: 'A local-first research assistant that turns saved posts into a private taste graph, finds interests nobody typed, researches the next open question with Gemini and keeps only claims that quote their source word for word.',
    tags: ['Python', 'Relate graph DB', 'openCypher', 'Gemini'],
    links: [
      { href: 'https://github.com/AshwikManojTatineni/second-brain-relate', label: 'Code' },
    ],
  },
  {
    id: 'octal',
    title: 'Octal: where AI developers share what works',
    event: 'Hackathon build',
    image: 'media/hack/octal.jpg',
    figure: 'graph',
    summary: 'A social network and directory for AI builders. People post results, workflows and questions with the skills and connectors they used; a browser extension posts work straight from Claude, ChatGPT or Gemini, and a Claude connector shares real usage. It also browses agent skills, n8n templates and MCP servers side by side.',
    tags: ['TypeScript', 'Cloudflare Workers', 'D1', 'R2', 'Browser extension', 'MCP'],
    links: [
      { href: 'https://naradha.at6287.workers.dev/', label: 'Live site' },
      { href: 'https://github.com/AshwikManojTatineni/Naradha', label: 'Code' },
    ],
  },
];

export const CERTIFICATES = [
  {
    id: 'itv',
    title: 'NYU Tech Venture Workshop',
    sub: 'NSF Regional I-Corps · NYU Leslie Entrepreneurial Institute',
    date: 'July 31, 2026',
    image: 'media/certs/nyu-tech-venture-workshop.jpg',
    pdf: 'media/certs/nyu-tech-venture-workshop.pdf',
  },
  {
    id: 'judo',
    title: 'Judo: Gokyu, Yellow Belt',
    sub: 'NYU Judo',
    date: 'April 8, 2025',
    image: 'media/certs/nyu-judo-gokyu.jpg',
    pdf: 'media/certs/nyu-judo-gokyu.pdf',
  },
];

export const PATENTS = [
  {
    title: 'Wrist Rehabilitation System with Robotic Wrist Exoskeleton, Adaptive Control and Sensor Integration',
    who: 'H. Vibhandik, A. M. Tatineni, R. Li',
    status: 'Patent application pending',
  },
  {
    title: 'Multimodal Recovery Device for Patients with Chemotherapy-Induced Peripheral Neuropathy (CIPN)',
    who: 'A. M. Tatineni et al. · NYU Technology Ventures and Innovation',
    status: 'Invention disclosure, filing in process',
  },
];
