export const projects = [
  {
    title: "Arena Self-Driving",
    repo: "arena-self-driving",
    category: "Machine learning",
    image: "night",
    alt: "Night driving artwork from the simulator",
    caption: "Simulator artwork",
    description:
      "I recorded my own driving to give two learning agents the same starting point. The simulator lets me compare DQN and SARSA as they learn to change lanes and avoid traffic.",
    stack: ["Python", "Gymnasium", "FastAPI"],
  },
  {
    title: "AshaPure",
    repo: "ashapur_customer",
    category: "Commerce",
    image: "milk",
    alt: "AshaPure dairy product catalog",
    caption: "Customer storefront",
    description:
      "A dairy delivery app where customers can buy once or subscribe. I built the storefront and API together so orders, recurring deliveries and reward balances stay in sync.",
    stack: ["React", "Express", "MongoDB"],
  },
  {
    title: "LinkPulse",
    repo: "pulse",
    category: "Developer tools",
    image: "links",
    alt: "LinkPulse dashboard design with click analytics",
    caption: "Analytics design · Rohit Singh Rawat",
    description:
      "What happens after someone scans a QR code? LinkPulse brings short links, redirect rules and campaign analytics together so teams can follow a link from creation to click.",
    stack: ["TypeScript", "Express", "PostgreSQL"],
  },
  {
    title: "ZenAlert",
    repo: "zen-alert",
    category: "Environment",
    image: "zen",
    alt: "Top and bottom copper routing for the sensor board",
    caption: "Sensor board layout",
    description:
      "An environmental warning system that connects simulated sensors to a live map. The project spans the sensor node, the board design and a dashboard for following alerts.",
    stack: ["FastAPI", "MapLibre", "ESP32-S2"],
  },
  {
    title: "Little Universe",
    repo: "cool-website",
    category: "Interactive web",
    image: "town",
    alt: "A third-person view of a low-poly town in the foothills",
    caption: "In-game view",
    description:
      "An earlier portfolio you can walk through. Each stop in a small foothill town opens a different part of my work, with a simpler view for devices that struggle with 3D.",
    stack: ["Three.js", "Rapier", "Vite"],
  },
];
