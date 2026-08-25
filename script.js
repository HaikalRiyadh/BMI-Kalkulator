function calculateBMI() {
  const heightInput = document.getElementById("height");
  const weightInput = document.getElementById("weight");
  const genderInput = document.getElementById("gender");

  const height = parseFloat(heightInput.value) / 100;
  const weight = parseFloat(weightInput.value);
  const gender = genderInput.value;

  const resultCard = document.getElementById("result");
  const bmiValue = document.getElementById("bmiValue");
  const bmiCategory = document.getElementById("bmiCategory");
  const bmiCategoryLabel = document.getElementById("bmiCategoryLabel");

  // Validasi input
  const errors = [];
  if (!heightInput.value || height <= 0) errors.push("Height");
  if (!weightInput.value || weight <= 0) errors.push("Weight");
  if (!gender) errors.push("Gender");

  if (errors.length > 0) {
    resultCard.className = "result-card error";
    bmiValue.textContent = "Oops!";
    bmiCategory.textContent = "Input tidak lengkap";
    bmiCategoryLabel.textContent = `Lengkapi: ${errors.join(", ")}`;
    resultCard.style.display = "block";
    return;
  }

  const bmi = weight / (height * height);

  // Rentang berdasarkan gender
  let kurus = 18.5;
  let normal = 24.9;

  if (gender === "male") {
    kurus = 20.0;
    normal = 25.0;
  } else if (gender === "female") {
    kurus = 19.0;
    normal = 24.0;
  }gi

  let category = "";
  let label = "";
  resultCard.className = "result-card"; // reset

  if (bmi < kurus) {
    category = "Kurus";
    label = "Berat badan kamu di bawah normal. Perbanyak asupan nutrisi ya!";
    resultCard.classList.add("kurus");
  } else if (bmi >= kurus && bmi <= normal) {
    category = "Normal";
    label = "Berat badan kamu ideal. Pertahankan pola hidup sehat!";
    resultCard.classList.add("normal");
  } else if (bmi > normal && bmi <= 29.9) {
    category = "Overweight";
    label = "Berat badan kamu berlebih. Yuk mulai rutin berolahraga!";
    resultCard.classList.add("overweight");
  } else {
    category = "Obesitas";
    label = "Berat badan kamu masuk kategori obesitas. Konsultasikan dengan ahli gizi ya!";
    resultCard.classList.add("obese");
  }

  bmiValue.textContent = bmi.toFixed(1);
  bmiCategory.textContent = category;
  bmiCategoryLabel.textContent = label;

  resultCard.style.display = "block";

  // Animasi ringan saat hasil muncul
  resultCard.classList.remove("pulse");
  void resultCard.offsetWidth; // restart animasi
  resultCard.classList.add("pulse");
}