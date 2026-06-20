from flask import Flask, request, jsonify, send_file, render_template
import pickle
import pandas as pd
import io
import datetime
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
app = Flask(__name__)
# Load model
model = pickle.load(open("diabetes_model.pkl", "rb"))
# Try loading scaler
try:
    scaler = pickle.load(open("scaler.pkl", "rb"))
except:
    scaler = None
@app.route("/")
def home():
    return render_template("index.html")
@app.route("/predict", methods=["POST"])
def predict():
    try:
        data = request.form
        pregnancies = float(data.get("pregnancies", 0))
        glucose = float(data.get("glucose", 0))
        bloodPressure = float(data.get("bloodPressure", 0))
        skinThickness = float(data.get("skinThickness", 0))
        insulin = float(data.get("insulin", 0))
        bmi = float(data.get("bmi", 0))
        dpf = float(data.get("dpf", 0))
        age = float(data.get("age", 0))
        features = [[
            pregnancies, glucose, bloodPressure,
            skinThickness, insulin, bmi, dpf, age
        ]]
        if scaler:
            features = scaler.transform(features)
        probability = model.predict_proba(features)[0][1]
        if probability < 0.30:
            result = "Low Risk"
        elif probability < 0.60:
            result = "Moderate Risk"
        else:
            result = "High Risk"
        return jsonify({
            "prediction": result,
            "probability": round(probability * 100, 2)
        })
    except Exception as e:
        print("ERROR:", str(e))
        return jsonify({"error": str(e)}), 500
# ------------------ DOWNLOAD REPORT ------------------ #
@app.route('/download_report', methods=['POST'])
def download_report():
    data = request.json
    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=letter)
    today = datetime.date.today()
    c.setFont("Helvetica-Bold", 16)
    c.drawString(180, 750, "GlucoInsight AI Report")
    c.setFont("Helvetica", 12)
    c.drawString(50, 720, f"Date: {today}")
    c.drawString(50, 690, f"Pregnancies: {data['pregnancies']}")
    c.drawString(50, 670, f"Glucose Level: {data['glucose']}")
    c.drawString(50, 650, f"Blood Pressure: {data['bloodPressure']}")
    c.drawString(50, 630, f"Skin Thickness: {data['skinThickness']}")
    c.drawString(50, 610, f"Insulin Level: {data['insulin']}")
    c.drawString(50, 590, f"BMI: {data['bmi']}")
    c.drawString(50, 570, f"DPF: {data['dpf']}")
    c.drawString(50, 550, f"Age: {data['age']}")
    c.setFont("Helvetica-Bold", 14)
    c.drawString(50, 510, f"Prediction: {data['prediction']}")
    c.drawString(50, 490, f"Probability: {data['probability']}%")
    c.save()
    buffer.seek(0)
    return send_file(
        buffer,
        as_attachment=True,
        download_name="GlucoInsight_Report.pdf",
        mimetype='application/pdf'
    )
if __name__ == "__main__":
    app.run(debug=True)