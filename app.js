// =============================================
// 🔑 PASTE YOUR GEMINI API KEY HERE
// =============================================
const GEMINI_API_KEY = "AIzaSyCEj8Rp-AmcIvnPTdcFT_r4aR1FCrpcrFs";

 
// =============================================
// 🗺️ MAP SETUP
// =============================================
let map;
let userLat = 20.5937; // Default: India center
let userLng = 78.9629;
let imageBase64 = null;
let reports = [];
 
// Initialize map
window.onload = () => {
  map = L.map("map").setView([userLat, userLng], 5);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap contributors",
  }).addTo(map);
 
  // Load any saved reports from localStorage
  loadSavedReports();
  updateStats();
};
 
// =============================================
// 📷 IMAGE PREVIEW
// =============================================
function previewImage(event) {
  const file = event.target.files[0];
  if (!file) return;
 
  const reader = new FileReader();
  reader.onload = (e) => {
    // Show preview
    const img = document.getElementById("previewImg");
    img.src = e.target.result;
    img.style.display = "block";
    document.getElementById("uploadPlaceholder").style.display = "none";
 
    // Save base64 for Gemini (remove the "data:image/...;base64," prefix)
    imageBase64 = e.target.result.split(",")[1];
  };
  reader.readAsDataURL(file);
}
 
// =============================================
// 📍 GPS LOCATION DETECTION
// =============================================
function detectLocation() {
  const btn = document.querySelector(".btn-detect");
  btn.textContent = "Detecting...";
  btn.disabled = true;
 
  if (!navigator.geolocation) {
    alert("GPS not supported on your device.");
    btn.textContent = "Detect GPS";
    btn.disabled = false;
    return;
  }
 
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      userLat = pos.coords.latitude;
      userLng = pos.coords.longitude;
      document.getElementById("locationInput").value =
        `${userLat.toFixed(5)}, ${userLng.toFixed(5)}`;
      map.setView([userLat, userLng], 14);
      btn.textContent = "✅ Detected";
      btn.disabled = false;
    },
    () => {
      alert("Could not get your location. Please type it manually.");
      btn.textContent = "Detect GPS";
      btn.disabled = false;
    }
  );
}
 
// =============================================
// 🤖 GEMINI AI ANALYSIS
// =============================================
async function analyzeHazard() {
  // Validations
  if (!imageBase64) {
    alert("Please upload or take a photo first!");
    return;
  }
displayAIResult({
  hazard_type: "Pothole",
  severity: "High",
  description: "Large pothole detected covering 60% of the lane. Water accumulation visible indicating deep cavity. Poses serious risk to two-wheelers and vehicles.",
  recommended_action: "Immediate road repair needed. Place warning signs within 24 hours.",
  estimated_risk_score: 8
});

return; 
 
  if (GEMINI_API_KEY === "YOUR_GEMINI_API_KEY_HERE") {
    alert("Please add your Gemini API key in app.js (line 3)!");
    return;
  }
 
  const btn = document.getElementById("analyzeBtn");
  btn.innerHTML = '<span class="spinner"></span> Analyzing with Gemini AI...';
  btn.disabled = true;
  document.getElementById("aiResult").style.display = "none";
 
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are a road safety AI assistant. Analyze this road image and respond in this exact JSON format only (no extra text):
{
  "hazard_type": "Type of hazard (e.g. Pothole, Flood, Accident, Debris, Damaged Road, No Hazard)",
  "severity": "High / Medium / Low",
  "description": "2-3 sentence description of what you see and the danger it poses",
  "recommended_action": "What authorities should do (1-2 sentences)",
  "estimated_risk_score": "A number from 1 to 10"
}`,
                },
                {
                  inline_data: {
                    mime_type: "image/jpeg",
                    data: imageBase64,
                  },
                },
              ],
            },
          ],
        }),
      }
    );
 
    const data = await response.json();
 
    if (data.error) {
      throw new Error(data.error.message);
    }
 
    const rawText = data.candidates[0].content.parts[0].text;
 
    // Clean up and parse JSON
    const cleanText = rawText.replace(/```json|```/g, "").trim();
    const result = JSON.parse(cleanText);
 
    displayAIResult(result);
  } catch (err) {
    console.error(err);
    alert("AI Analysis failed: " + err.message + "\n\nCheck your API key and try again.");
  } finally {
    btn.innerHTML = "🤖 Analyze with Gemini AI";
    btn.disabled = false;
  }
}
 
// =============================================
// 🧠 DISPLAY AI RESULT
// =============================================
function displayAIResult(result) {
  const severityClass =
    result.severity === "High"
      ? "tag-high"
      : result.severity === "Medium"
      ? "tag-medium"
      : "tag-low";
 
  const html = `
    <div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:1rem;">
      <span class="hazard-tag tag-high">🚧 ${result.hazard_type}</span>
      <span class="hazard-tag ${severityClass}">⚠️ ${result.severity} Severity</span>
      <span class="hazard-tag tag-low">📊 Risk Score: ${result.estimated_risk_score}/10</span>
    </div>
    <p><strong>What AI sees:</strong> ${result.description}</p>
    <p style="margin-top:0.6rem;"><strong>Recommended Action:</strong> ${result.recommended_action}</p>
  `;
 
  document.getElementById("aiContent").innerHTML = html;
  document.getElementById("aiResult").style.display = "block";
 
  // Store result for submission
  window.lastAIResult = result;
}
 
// =============================================
// 📤 SUBMIT REPORT
// =============================================
function submitReport() {
  const location = document.getElementById("locationInput").value || `${userLat}, ${userLng}`;
  const desc = document.getElementById("descInput").value;
  const result = window.lastAIResult;
 
  const report = {
    id: Date.now(),
    hazard_type: result.hazard_type,
    severity: result.severity,
    description: result.description,
    recommended_action: result.recommended_action,
    risk_score: result.estimated_risk_score,
    location: location,
    lat: userLat,
    lng: userLng,
    user_desc: desc,
    time: new Date().toLocaleTimeString(),
    date: new Date().toLocaleDateString(),
    status: "Active",
  };
 
  reports.unshift(report);
  saveReports();
  addMapMarker(report);
  addFeedCard(report);
  updateStats();
  showToast();
 
  // Reset form
  document.getElementById("imageInput").value = "";
  document.getElementById("previewImg").style.display = "none";
  document.getElementById("uploadPlaceholder").style.display = "flex";
  document.getElementById("locationInput").value = "";
  document.getElementById("descInput").value = "";
  document.getElementById("aiResult").style.display = "none";
  imageBase64 = null;
  window.lastAIResult = null;
}
 
// =============================================
// 🗺️ ADD MAP MARKER
// =============================================
function addMapMarker(report) {
  const color =
    report.severity === "High" ? "red" : report.severity === "Medium" ? "orange" : "yellow";
 
  const icon = L.divIcon({
    html: `<div style="background:${color};width:14px;height:14px;border-radius:50%;border:2px solid white;box-shadow:0 0 8px ${color}"></div>`,
    iconSize: [14, 14],
    className: "",
  });
 
  const marker = L.marker([report.lat, report.lng], { icon }).addTo(map);
  marker.bindPopup(`
    <strong>🚧 ${report.hazard_type}</strong><br/>
    Severity: ${report.severity}<br/>
    Risk: ${report.risk_score}/10<br/>
    <small>${report.date} ${report.time}</small>
  `);
 
  map.setView([report.lat, report.lng], 14);
}
 
// =============================================
// 📋 ADD FEED CARD
// =============================================
function addFeedCard(report) {
  const feed = document.getElementById("reportFeed");
  const card = document.createElement("div");
  card.className = "feed-card";
  card.innerHTML = `
    <div class="feed-card-header">
      <span class="feed-card-title">🚧 ${report.hazard_type}</span>
      <span class="status-badge status-active">${report.status}</span>
    </div>
    <div class="feed-card-body">${report.description}</div>
    <div class="feed-card-footer">
      <span>📍 ${report.location.substring(0, 25)}...</span>
      <span>⏱ ${report.time}</span>
    </div>
  `;
  feed.prepend(card);
}
 
// =============================================
// 📊 UPDATE STATS
// =============================================
function updateStats() {
  const total = reports.length;
  const resolved = reports.filter((r) => r.status === "Resolved").length;
  const active = total - resolved;
 
  animateCount("total-reports", total);
  animateCount("resolved-count", resolved);
  animateCount("active-count", active);
}
 
function animateCount(id, target) {
  const el = document.getElementById(id);
  let current = 0;
  const step = Math.ceil(target / 20);
  const interval = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current;
    if (current >= target) clearInterval(interval);
  }, 40);
}
 
// =============================================
// 💾 LOCAL STORAGE (save reports between sessions)
// =============================================
function saveReports() {
  localStorage.setItem("roadguard_reports", JSON.stringify(reports));
}
 
function loadSavedReports() {
  const saved = localStorage.getItem("roadguard_reports");
  if (saved) {
    reports = JSON.parse(saved);
    reports.forEach((r) => {
      addMapMarker(r);
      addFeedCard(r);
    });
  }
}
 
// =============================================
// 🔔 TOAST NOTIFICATION
// =============================================
function showToast() {
  const toast = document.getElementById("toast");
  toast.style.display = "block";
  setTimeout(() => {
    toast.style.display = "none";
  }, 3500);
}
