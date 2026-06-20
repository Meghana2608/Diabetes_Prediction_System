const form = document.getElementById('predictForm');
const resultsPanel = document.getElementById('resultsPanel');
const submitBtn = document.getElementById('submitBtn');

const overlay = document.getElementById("analysisOverlay");
const analysisText = document.getElementById("analysisText");
const progressBar = document.getElementById("analysisProgressBar");

// ------------------ SUBMIT ------------------ //
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const fields = ['pregnancies','glucose','bloodPressure','skinThickness','insulin','bmi','dpf','age'];
  let values = {};
  let allFilled = true;

  fields.forEach(f => {
    const val = document.getElementById(f).value;
    values[f] = parseFloat(val) || 0;
    if (!val) allFilled = false;
  });

  if (!allFilled) {
    alert("Please fill all fields");
    return;
  }

  overlay.style.display = "flex";
  submitBtn.disabled = true;

  let steps = [
    "Initializing AI Model...",
    "Analyzing Health Metrics...",
    "Calculating Risk Score...",
    "Generating Results..."
  ];

  let progress = 0;

  const interval = setInterval(() => {
    progress += 25;
    progressBar.style.width = progress + "%";
    analysisText.innerText = steps[Math.floor(progress / 25) - 1] || "Processing...";
  }, 600);

  try {
    const result = await calculateRisk(values);

    clearInterval(interval);

    setTimeout(() => {
      overlay.style.display = "none";
      displayResult(result);
    }, 500);

  } catch (error) {
    clearInterval(interval);
    overlay.style.display = "none";
    alert("Error: " + error.message);
  }

  submitBtn.disabled = false;
});

// ------------------ API ------------------ //
async function calculateRisk(values) {

  const formData = new FormData();

  for (let key in values) {
    formData.append(key, values[key]);
  }

  const response = await fetch("/predict", {
    method: "POST",
    body: formData
  });

  if (!response.ok) {
    throw new Error("Server error");
  }

  const data = await response.json();

  return {
    level: data.prediction.toLowerCase().split(" ")[0],
    score: data.probability,
    prediction: data.prediction,
    raw: values,
    factors: generateFactors(values)
  };
}

// ------------------ FACTORS ------------------ //
function generateFactors(data) {
  const factors = [];

  if (data.glucose > 140) factors.push("High glucose level");
  if (data.bmi > 30) factors.push("High BMI");
  if (data.age > 45) factors.push("Age risk factor");
  if (data.bloodPressure > 90) factors.push("High blood pressure");

  if (factors.length === 0) {
    factors.push("No major risk factors");
  }

  return factors;
}

// ------------------ DISPLAY ------------------ //
function displayResult(result) {

  resultsPanel.style.display = 'block';

  document.getElementById("resultLabel").innerText = result.prediction;
  document.getElementById("resultScore").innerText = result.score + "%";

  const riskBar = document.getElementById("riskBar");
  riskBar.style.left = result.score + "%";

  const label = document.getElementById("resultLabel");
  label.classList.remove("result-low","result-moderate","result-high");

  if (result.level === "low") label.classList.add("result-low");
  else if (result.level === "moderate") label.classList.add("result-moderate");
  else label.classList.add("result-high");

  const list = document.getElementById("findingsList");
  list.innerHTML = "";

  result.factors.forEach(f => {
    const li = document.createElement("li");
    li.textContent = f;
    list.appendChild(li);
  });
  showDoctorSuggestion(result);
}
// ------------------ DOWNLOAD REPORT ------------------ //
document.getElementById("downloadReport").addEventListener("click", async () => {

  const values = {
    pregnancies: document.getElementById("pregnancies").value,
    glucose: document.getElementById("glucose").value,
    bloodPressure: document.getElementById("bloodPressure").value,
    skinThickness: document.getElementById("skinThickness").value,
    insulin: document.getElementById("insulin").value,
    bmi: document.getElementById("bmi").value,
    dpf: document.getElementById("dpf").value,
    age: document.getElementById("age").value,
    prediction: document.getElementById("resultLabel").innerText,
    probability: document.getElementById("resultScore").innerText.replace("%","")
  };

  const response = await fetch("/download_report", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(values)
  });

  if (!response.ok) {
    alert("Failed to generate report");
    return;
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "GlucoInsight_Report.pdf";
  document.body.appendChild(a);
  a.click();
  a.remove();
});
// ------------------ DARK MODE TOGGLE ------------------ //
const darkToggle = document.getElementById("darkToggle");

if (darkToggle) {
  darkToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");

    // Save preference
    if (document.body.classList.contains("dark")) {
      localStorage.setItem("theme", "dark");
    } else {
      localStorage.setItem("theme", "light");
    }
  });

  // Load saved theme
  if (localStorage.getItem("theme") === "dark") {
    document.body.classList.add("dark");
  }
}
function showDoctorSuggestion(result) {

  const section = document.getElementById("doctorSection");

  if (result.level === "low") {
    section.innerHTML = `
      <div class="recommendation">
        <h4>✅ You're in a Healthy Range</h4>
        <p>Your diabetes risk is low. Maintain your current lifestyle with balanced diet and regular exercise.</p>
      </div>
    `;
  }

  else {
    section.innerHTML = `
      <div class="recommendation">
        <h4>⚠️ Consultation Recommended</h4>
        <p>Your results indicate a potential risk. Please consult a specialist for further evaluation.</p>

        <div class="doctor-card">
          <div class="doctor-name">Dr. V. Mohan</div>
          <div class="doctor-hospital">Madras Diabetes Research Foundation, Chennai</div>
          <div class="doctor-contact">📞 +91 44 2836 9900</div>
        </div>

        <div class="doctor-card">
          <div class="doctor-name">Dr. Shashank Joshi</div>
          <div class="doctor-hospital">Lilavati Hospital, Mumbai</div>
          <div class="doctor-contact">📞 +91 22 2675 1000</div>
        </div>

        <div class="doctor-card">
          <div class="doctor-name">Dr. Mohan Diabetes Centre</div>
          <div class="doctor-hospital">Speciality Diabetes Care, Chennai</div>
          <div class="doctor-contact">📞 +91 44 4396 8888</div>
        </div>

        <button class="appointment-btn" onclick="window.open('https://www.practo.com','_blank')">
          Book Appointment Online
        </button>
      </div>
    `;
  }
}