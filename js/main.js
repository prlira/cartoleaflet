
var map = L.map('map', {
  center: [15.3, 120.1],
  zoom: 7
});


L.tileLayer('https://api.maptiler.com/maps/basic-dark/256/{z}/{x}/{y}.png?key=79fqL7A9ZAJwaawL3T6P', {
    attribution: '&copy; MapTiler & OpenStreetMap contributors',
    tileSize: 256,
    zoomOffset: 0}).addTo(map);


function provinceStyle(){return{color:'#555',weight:1.5,fillColor:'#cccccc',fillOpacity:0.5};}
function highlightFeature(e){var layer=e.target;layer.setStyle({weight:4,color:'#FFFF00',fillOpacity:0.7});}
function resetHighlight(e){provincesLayer.resetStyle(e.target);}
function onEachProvince(feature, layer) {layer.on({mouseover: highlightFeature,mouseout: resetHighlight});}

function floodRiskColor(risk) {
  if (risk===4) return '#08306B';
  if (risk===3) return '#2171B5';
  if (risk===2) return '#6BAED6';
  if (risk===1) return '#C6DBEF';
  return '#999';
}

function provinceStyle(feature) {
  var risk = feature.properties["Flood Risk Index"];
  return {
    color: floodRiskColor(risk), 
    weight: 2,
    fillColor: '#cccccc',  
    fillOpacity: 0.5
  };
}

var provincesLayer = L.geoJSON(provinces, {style: provinceStyle, onEachFeature: onEachProvince}).addTo(map);

map.fitBounds(provincesLayer.getBounds());
var legend = L.control({ position: 'bottomleft' });
legend.onAdd = function (map) {
    var div = L.DomUtil.create('div', 'info legend');
    div.style.color = 'white';
    div.style.background = 'rgba(0,0,0,0.5); margin-bottom: 10px';
    div.style.marginBottom = '100px'; 
    div.style.marginLeft = '50px'; 
    div.style.fontSize = '14px'

    var grades = [1, 2, 3, 4];
    div.innerHTML += '<strong>Flood Risk Index</strong><br>';

    for (var i = 0; i < grades.length; i++) {
        var color = floodRiskColor(grades[i]);
        div.innerHTML +=
            '<i style="background:' + color + '; width: 18px; height: 18px; display: inline-block; margin-right: 5px;"></i> ' +
            grades[i] + '<br>';
    }
    return div;
};

legend.addTo(map);

//BUTTON FOR THE COST SLIDER

var toggleBtn=document.getElementById('toggleSliderBtn');
var priceContainer=document.getElementById('priceContainer');
var priceSlider=document.getElementById('priceSlider');
var priceValue=document.getElementById('priceValue');

toggleBtn.addEventListener('click', function() {
  if (priceContainer.style.display === 'none') {
    priceContainer.style.display = 'block';
  } else {
    priceContainer.style.display = 'none';
    provincesLayer.eachLayer(function(layer) {
      provincesLayer.resetStyle(layer);
    });
  }
});

//Credits to stackoverflow user for the filterByPrice function
function filterByPrice(value) {
  var costs = [];
  provincesLayer.eachLayer(l => costs.push(l.feature.properties["Cost Allocated (PHP)"]));

  costs.sort((a,b)=>a-b);
  var breaks = [
    costs[Math.floor(0*costs.length/5)],
    costs[Math.floor(1*costs.length/5)],
    costs[Math.floor(2*costs.length/5)],
    costs[Math.floor(3*costs.length/5)],
    costs[Math.floor(4*costs.length/5)],
    costs[costs.length-1]
  ];

  provincesLayer.eachLayer(function(layer) {
    var cost = layer.feature.properties["Cost Allocated (PHP)"];
    if (cost <= value) {
      // Determine which bin
      var bin = breaks.findIndex(b => cost <= b);
      var percent = bin / (breaks.length - 1);

      var r = Math.floor(255 - 75 * percent);
      var g = Math.floor(180 - 180 * percent);
      var b = Math.floor(180 - 180 * percent);

      layer.setStyle({
        fillColor: `rgb(${r}, ${g}, ${b})`,
        fillOpacity: 0.7,
        color: '#800000',
        weight: 1
      });
    } else {
      layer.setStyle(provinceStyle(layer.feature));
    }
  });
}


priceSlider.addEventListener('input', function() {
  var val = +this.value;
  priceValue.textContent = val.toLocaleString(); // show PHP nicely
  filterByPrice(val);
});

//REGION ICONS AND MARKERS
var regionIcon = L.icon({iconUrl: 'css/images/flood1.png',iconSize: [50, 50]});
var regionMarkers = L.geoJSON(regions, {
  onEachFeature: function(feature, layer) {
    var center = layer.getBounds().getCenter();
    var marker = L.marker(center, { 
      icon: regionIcon
    }).addTo(map);
    var projects=feature.properties["REGION"] || 0;
    var projects = feature.properties["Number of Projects Accounted"] || 0;
    var ghosts = feature.properties["Number of Suspected Ghost Projects"] || 0;

    marker.bindPopup(
    "<b>Region:</b> " + feature.properties["REGION"] + "<br>" +
      "<b>Projects Accounted:</b> "+projects + "<br>" +
      "<b>Suspected Ghost Projects:</b> " + ghosts
    );
  }
});

//PROVINCE LABELS
function provincelabels() {
  provincesLayer.eachLayer(function(layer) {
    var tooltip = L.tooltip({
      permanent: false, 
      direction: 'center',
      className: 'province-label'
    }).setContent(layer.feature.properties["PROVINCE"]);
    layer.bindTooltip(tooltip);

    layer.on('mouseover', function(e) {
      if (tooltip.getElement()) {
        tooltip.getElement().style.color = 'black';
        tooltip.getElement().style.fontWeight = 'bold';
      }
    });
    layer.on('mouseout', function(e) {
      if (tooltip.getElement()) {
        tooltip.getElement().style.color = 'black';
        tooltip.getElement().style.fontWeight = 'normal';
      }
    });
  });
}

provincelabels();
var sortedFeatures = provinces.features.slice().sort(function(a, b) {
  return a.properties["PROVINCE"].localeCompare(b.properties["PROVINCE"]);
});


//EXTRA INFORMATION PANEL
var provinceImageMap = {};
sortedFeatures.forEach(function(feature, index) {
  provinceImageMap[feature.properties["PROVINCE"]] = index+1;
});


function setupProvinceHoverPanel() {
  provincesLayer.eachLayer(function(layer) {
    var provinceName = layer.feature.properties["PROVINCE"];
    var imgIndex = provinceImageMap[provinceName];
    var imageUrl = "css/images/image" + imgIndex + ".jpg";

    layer.on('mouseover', function() {
      document.getElementById('provinceName').textContent = provinceName;
      document.getElementById('provinceImage').src = imageUrl;
      document.getElementById('provinceImage').alt = provinceName;
      document.getElementById('provinceText').textContent = provinceTextMap[provinceName] || `Projects info for ${provinceName}`; // optional text
    });

    layer.on('mouseout', function() {
      document.getElementById('provinceName').textContent = "Hover over a province";
      document.getElementById('provinceImage').src = "";
      document.getElementById('provinceImage').alt = "";
      document.getElementById('provinceText').textContent = "";
    });
  });
}

var provinceTextMap = {
  "Abra": " DPWH COMPLETES P49-M FLOOD CONTROL PROJECT IN CASIGURAN, AURORA The Department of Public Works and Highways (DPWH) recently built a protective slope structure intended to safeguard the riverside of Barangay Culat in the Municipality of Casiguran, Aurora, from potential flood risks.",
  "Bataan": "President Bongbong Marcos (third from right) inspects an unfinished flood control project site in Baliwag, Bulacan, on August 20, 2025",
  "Batangas": "The flood control project at Binambang River in Balayan, Batangas is among those flagged by Rep. Leandro Leviste with substandard materials. Leviste said 15-meter sheetpiles should have been used, instead of the four meters that were installed | Daniza Fernandez",
  "Bulacan": "RESURRECTED’ Workers were seen trying to patch up parts of a crumbling flood control dike along the Maycapiz-Taliptip River in Barangay Perez in Bulakan, Bulacan, during an inspection by the local government on Sept. 11. Officials said it was being “resurrected” after President Marcos denounced contractors and public works officials for nonexistent, incomplete or defective flood control projects costing billions of pesos",
  "Cavite": "Workers from the Department of Public Works and Highways (DPWH) construct the P22-billion Cavite Industrial Area Flood Risk Management Project in Noveleta, Cavite.",
  "Laguna": "This is the Department of Environment and Natural Resources (DENR)’s urgent concern in Laguna de Bay, after flagging a supposed flood control project that turned out to be reclamation activities within the lake.",
  "Marinduque": "Riverside communities in Barangay Balimbing, Boac, Marinduque are now guaranteed heightened protection to their homes and properties following the completion of a flood control structure undertaken by the Department of Public Works and Highways (DPWH).",
  "Metro Manila": "This is where the Filipinos taxes go.",
  "Nueva Ecija": "The tarpaulins at the project site eroded last year showed its cost at exactly P199,494,072.90, the construction period set June 13, 2022 to June 7, 2023.",
  "Occidental Mindoro": "A collapsed flood control project in Busuanga River, Siitio Lagnas, Brgy. San Pedro, Occidental Mindoro.",
  "Oriental Mindoro": "The Department of Public Works and Highways (DPWH) has uncovered three “ghost” flood control projects in Oriental Mindoro province that are detailed in the 2025 General Appropriations Act but do not physically exist.",
  "Pampanga": "STO. TOMAS, Pampanga – Residents here are asking the newly created Infrastructure Commission of Inquiry (ICI) to investigate a flood control project that appears to have no visible progress despite government funding of nearly ₱94.6 million.",
  "Quezon": "The Quezon Provincial Disaster Risk Reduction and Management Council (PDRRMC) is still verifying whether the two recorded casualties in the province are related to severe tropical storm Kristine.",
  "Rizal": "A worker walks over steel sheets stacked by the banks of the San Juan River, where dredging is ongoing near the flood-prone area of Rizal.",
  "Romblon": "Romblon Governor Trina Alejandra Firmalo-Fabic has expressed the full support of the provincial government for a thorough investigation into the more than ₱5.8 billion fund allocated for over 80 flood control projects in the province between July 2022 and February 2025.",
  "Tarlac": "Camiling got the 2nd highest number of flood control projects in Tarlac with 40. Same town got the greatest amount of flood control project in the whole Tarlac amounting to 3.2 billion pesos",
  "Zambales": "Municipal disaster responders wade through waist-deep floodwaters to rescue stranded residents in Barangay Tapuac, Masinloc, Zambales, at the height of Typhoon “Paolo.” Coastal and riverbank communities bore the brunt of the flooding as heavy rains and high tide combined to submerge low-lying areas."
};
setupProvinceHoverPanel();


