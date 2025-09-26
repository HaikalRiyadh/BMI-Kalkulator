function hitungBMI() {
  const berat = parseFloat(document.getElementById("weight").value);
  const tinggi = parseFloat(document.getElementById("height").value) / 100;
  const gender = document.getElementById("gender").value;
  const resultBox = document.getElementById("result");
  const bmiValue = document.getElementById("bmi-value");
  const bmiCategory = document.getElementById("bmi-category");

  if (!berat || !tinggi || !gender) {
    alert("Mohon isi semua data dengan benar!");
    return;
  }

  const bmi = berat / (tinggi * tinggi);
  let kategori = "";
  let kelas = "";

  if (bmi < 18.5) {
    kategori = "Kurus (Underweight)";
    kelas = "underweight";
  } else if (bmi < 24.9) {
    kategori = "Ideal";
    kelas = "normal";
  } else if (bmi < 29.9) {
    kategori = "Kelebihan Berat Badan (Overweight)";
    kelas = "overweight";
  } else {
    kategori = "Obesitas";
    kelas = "obese";
  }

  resultBox.style.display = "block";
  resultBox.className = "result-card " + kelas;
  bmiValue.textContent = bmi.toFixed(1);
  bmiCategory.textContent = `Kategori: ${kategori}`;
}
