/*
  Your projects, in two groups — edit these lists to add, rename,
  remove or reorder projects.

  title    : the project's name
  subtitle : the small line under the name
  href     : the page it opens, written from the top of the site
             (leave it as "" for a placeholder that can't be opened yet)
  icon     : a small image, or "" to keep the slot blank
*/
window.PROJECT_GROUPS = [
  {
    id: "engineering",
    name: "Engineering",
    icon: "assets/icons/gear-sprite.png",
    sprite: { src: "assets/icons/gear-sprite.png", frames: 2, ms: 200, mode: "loop" },   // spins while hovered
    items: [
      { title: "C1 Restomod",  subtitle: "Summer 2026 Internship", href: "projects/corvette-restomod.html",     icon: "assets/projects/corvette-icon.png" },
      { title: "Airfolio",     subtitle: "Independent Project",    href: "projects/airfolio.html",              icon: "assets/projects/airfolio-icon.png" },
      { title: "BMW Lighting", subtitle: "Independent Project",    href: "projects/f10-interior-lighting.html", icon: "assets/projects/f10-icon.png" },
      { title: "C4 Revival",   subtitle: "Independent Project",    href: "projects/c4-corvette-revival.html",   icon: "assets/projects/c4-icon.png" }
    ]
  },
  {
    id: "design",
    name: "Design",
    icon: "assets/icons/paint-sprite.png",
    sprite: { src: "assets/icons/paint-sprite.png", frames: 10, ms: 150, mode: "once" }, // plays once per hover
    items: [
      { title: "BMW Concept", subtitle: "Independent Design Study", href: "projects/bmw-concept.html", icon: "assets/projects/proj1icon.png" },
      { title: "Design Project 2", subtitle: "Coming soon", href: "", icon: "" }
    ]
  }
];
