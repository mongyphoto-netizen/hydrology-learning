const fs = require('fs');

const text = fs.readFileSync('C:\\Users\\srivi\\.gemini\\antigravity\\brain\\bd99b333-ccd0-46aa-9eb0-c2612b42bc3b\\hydrology_vocabulary.md', 'utf8');

const rawCategories = [];
const categoryRegex = /##\s+(\d+\..*?)\n([\s\S]*?)(?=\n##\s|\Z)/g;
let match;

while ((match = categoryRegex.exec(text)) !== null) {
  const catTitle = match[1].trim();
  const catBody = match[2];
  const catNumber = parseInt(catTitle.split('.')[0]);
  
  const words = [];
  const rowRegex = /\|\s*(\d+)\.\s*(.*?)\s*\|\s*(.*?)\s*\|/g;
  let rowMatch;
  while ((rowMatch = rowRegex.exec(catBody)) !== null) {
    words.push({
      id: 'vocab-' + rowMatch[1],
      term: rowMatch[2].trim(),
      meaning: rowMatch[3].trim()
    });
  }
  
  rawCategories.push({
    number: catNumber,
    title: catTitle,
    words: words
  });
}

// Group into 8 pages
const pages = [
  {
    id: 'page-water-cycle',
    title: 'Water Cycle & Weather',
    image: 'Water Cycle.png',
    categories: [1, 2, 9]
  },
  {
    id: 'page-watershed',
    title: 'Watershed Topography',
    image: 'Watershed Topography.png',
    categories: [3]
  },
  {
    id: 'page-river-systems',
    title: 'River Systems',
    image: 'River Systems.png',
    categories: [4, 8]
  },
  {
    id: 'page-groundwater',
    title: 'Groundwater & Soil',
    image: 'Groundwater.png',
    categories: [6, 7]
  },
  {
    id: 'page-lakes-wetlands',
    title: 'Lakes, Wetlands & Quality',
    image: 'Lakes & Wetlands.png',
    categories: [5, 12]
  },
  {
    id: 'page-measurements',
    title: 'Measurements & Data',
    image: 'Hydrological Measurements.png',
    categories: [10, 11]
  },
  {
    id: 'page-extremes',
    title: 'Floods & Droughts',
    image: 'Floods & Droughts.png',
    categories: [13]
  },
  {
    id: 'page-hydraulic-structures',
    title: 'Hydraulic Structures & Mgmt',
    image: 'Hydraulic Structures.png',
    categories: [14, 15]
  }
];

const dashboardData = pages.map(page => {
  const pageCategories = page.categories.map(catNum => {
    return rawCategories.find(c => c.number === catNum);
  }).filter(Boolean);
  
  return {
    id: page.id,
    title: page.title,
    image: page.image,
    content: pageCategories
  };
});

fs.writeFileSync('data.js', 'const dashboardData = ' + JSON.stringify(dashboardData, null, 2) + ';', 'utf8');
console.log('Successfully generated data.js with 8 pages');
