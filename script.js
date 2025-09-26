function calculateBMI() {
  const height = parseFloat(document.getElementById("height").value) / 100;
  const weight = parseFloat(document.getElementById("weight").value);
  const gender = document.getElementById("gender").value;
  const resultCard = document.getElementById("result");
  const bmiValue = document.getElementById("bmiValue");
  const bmiCategory = document.getElementById("bmiCategory");

  if (!height || !weight || !gender) {
    alert("Please enter valid height, weight, and gender.");
    return;
  }

  const bmi = (weight / (height * height)).toFixed(1);
  bmiValue.textContent = `Your BMI: ${bmi}`;

  resultCard.className = "result-card"; // reset

  // Default ranges
  let underweight = 18.5;
  let normal = 24.9;

  // Adjust ranges based on gender
  if (gender === "male") {
    underweight = 20.0;
    normal = 25.0;
  } else if (gender === "female") {
    underweight = 19.0;
    normal = 24.0;
  }

  if (bmi < underweight) {
    bmiCategory.textContent = "Underweight";
    resultCard.classList.add("underweight");
  } else if (bmi >= underweight && bmi <= normal) {
    bmiCategory.textContent = "Normal";
    resultCard.classList.add("normal");
  } else if (bmi > normal && bmi <= 29.9) {
    bmiCategory.textContent = "Overweight";
    resultCard.classList.add("overweight");
  } else {
    bmiCategory.textContent = "Obese";
    resultCard.classList.add("obese");
  }

  resultCard.style.display = "block";
}
