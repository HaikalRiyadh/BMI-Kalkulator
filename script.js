function calculateBMI() {
  const height = parseFloat(document.getElementById("height").value) / 100;
  const weight = parseFloat(document.getElementById("weight").value);
  const resultCard = document.getElementById("result");
  const bmiValue = document.getElementById("bmiValue");
  const bmiCategory = document.getElementById("bmiCategory");

  if (!height || !weight) {
    alert("Please enter valid height and weight.");
    return;
  }

  const bmi = (weight / (height * height)).toFixed(1);
  bmiValue.textContent = `Your BMI: ${bmi}`;

  resultCard.className = "result-card"; // reset

  if (bmi < 18.5) {
    bmiCategory.textContent = "Underweight";
    resultCard.classList.add("underweight");
  } else if (bmi >= 18.5 && bmi <= 24.9) {
    bmiCategory.textContent = "Normal";
    resultCard.classList.add("normal");
  } else if (bmi >= 25 && bmi <= 29.9) {
    bmiCategory.textContent = "Overweight";
    resultCard.classList.add("overweight");
  } else {
    bmiCategory.textContent = "Obese";
    resultCard.classList.add("obese");
  }

  resultCard.style.display = "block";
}
