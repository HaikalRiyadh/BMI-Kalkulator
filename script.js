const HEIGHT_RANGE_CM = Object.freeze({ min: 50, max: 260 });
const WEIGHT_RANGE_KG = Object.freeze({ min: 10, max: 400 });

const GENDER_THRESHOLDS = Object.freeze({
  male: Object.freeze({
    underweightMax: 20.0,
    normalMax: 25.0,
    overweightMax: 29.9,
    label: "Pria",
  }),
  female: Object.freeze({
    underweightMax: 19.0,
    normalMax: 24.0,
    overweightMax: 29.9,
    label: "Wanita",
  }),
  default: Object.freeze({
    underweightMax: 18.5,
    normalMax: 24.9,
    overweightMax: 29.9,
    label: "Umum",
  }),
});

const CATEGORY_COPY = Object.freeze({
  kurus: Object.freeze({
    label: "Kurus",
    headline: "Perlu Tambahan Nutrisi",
    advice:
      "Berat badan kamu di bawah rentang ideal. Tingkatkan asupan nutrisi seimbang dan protein berkualitas.",
  }),
  normal: Object.freeze({
    label: "Normal",
    headline: "Berat Badan Sudah Ideal",
    advice:
      "Berat badan kamu berada di rentang ideal. Pertahankan pola makan bergizi dan olahraga teratur!",
  }),
  overweight: Object.freeze({
    label: "Overweight",
    headline: "Sedikit di Atas Rentang Ideal",
    advice:
      "Berat badan sedikit di atas rentang ideal. Mulailah aktivitas fisik rutin dan atur porsi kalori harian.",
  }),
  obese: Object.freeze({
    label: "Obesitas",
    headline: "Perlu Perhatian Khusus",
    advice:
      "Berat badan masuk kategori obesitas. Pertimbangkan konsultasi dengan dokter atau ahli gizi untuk program bertahap.",
  }),
});

/**
 * Clamp a numeric value to [min, max].
 */
function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Map a BMI value onto 0..100% across the 4 equal-looking visual gauge zones:
 * [0..25] Kurus, [25..55] Normal, [55..80] Overweight, [80..100] Obesitas.
 * Using piecewise mapping guarantees the needle always aligns with its category color.
 */
function mapBmiToScalePercent(bmi, thresholds) {
  const minVisualBmi = 12;
  const maxVisualBmi = 40;
  const { underweightMax, normalMax, overweightMax } = thresholds;

  if (bmi < underweightMax) {
    const ratio = (clamp(bmi, minVisualBmi, underweightMax) - minVisualBmi) / (underweightMax - minVisualBmi);
    return clamp(ratio * 25, 2, 24);
  }
  if (bmi <= normalMax) {
    const ratio = (bmi - underweightMax) / (normalMax - underweightMax);
    return 25 + ratio * 30;
  }
  if (bmi <= overweightMax) {
    const ratio = (bmi - normalMax) / (overweightMax - normalMax);
    return 55 + ratio * 25;
  }
  const ratio = (clamp(bmi, overweightMax, maxVisualBmi) - overweightMax) / (maxVisualBmi - overweightMax);
  return clamp(80 + ratio * 20, 81, 98);
}

/**
 * Classify a BMI value against gender-aware thresholds.
 */
function classifyBmi(bmi, thresholds) {
  if (bmi < thresholds.underweightMax) return "kurus";
  if (bmi <= thresholds.normalMax) return "normal";
  if (bmi <= thresholds.overweightMax) return "overweight";
  return "obese";
}

/**
 * Pure domain interface: validate inputs, compute BMI, ideal weight range,
 * category classification, and gauge position without touching the DOM.
 */
function evaluateBmi({ heightCm, weightKg, gender }) {
  const errors = [];
  const parsedHeight = typeof heightCm === "number" ? heightCm : parseFloat(String(heightCm ?? "").trim());
  const parsedWeight = typeof weightKg === "number" ? weightKg : parseFloat(String(weightKg ?? "").trim());

  if (!Number.isFinite(parsedHeight)) {
    errors.push({ field: "height", message: "Masukkan tinggi badan dalam cm." });
  } else if (parsedHeight < HEIGHT_RANGE_CM.min || parsedHeight > HEIGHT_RANGE_CM.max) {
    errors.push({
      field: "height",
      message: `Tinggi badan harus antara ${HEIGHT_RANGE_CM.min}–${HEIGHT_RANGE_CM.max} cm.`,
    });
  }

  if (!Number.isFinite(parsedWeight)) {
    errors.push({ field: "weight", message: "Masukkan berat badan dalam kg." });
  } else if (parsedWeight < WEIGHT_RANGE_KG.min || parsedWeight > WEIGHT_RANGE_KG.max) {
    errors.push({
      field: "weight",
      message: `Berat badan harus antara ${WEIGHT_RANGE_KG.min}–${WEIGHT_RANGE_KG.max} kg.`,
    });
  }

  if (gender !== "male" && gender !== "female") {
    errors.push({ field: "gender", message: "Pilih jenis kelamin terlebih dahulu." });
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const heightM = parsedHeight / 100;
  const bmi = parsedWeight / (heightM * heightM);
  const thresholds = GENDER_THRESHOLDS[gender] || GENDER_THRESHOLDS.default;
  const categoryKey = classifyBmi(bmi, thresholds);
  const copy = CATEGORY_COPY[categoryKey];

  const minIdealKg = thresholds.underweightMax * heightM * heightM;
  const maxIdealKg = thresholds.normalMax * heightM * heightM;

  let weightDeltaKg = 0;
  if (parsedWeight < minIdealKg) {
    weightDeltaKg = parsedWeight - minIdealKg;
  } else if (parsedWeight > maxIdealKg) {
    weightDeltaKg = parsedWeight - maxIdealKg;
  }

  return {
    ok: true,
    heightCm: parsedHeight,
    weightKg: parsedWeight,
    gender,
    bmi,
    bmiFormatted: bmi.toFixed(1),
    categoryKey,
    categoryLabel: copy.label,
    headline: copy.headline,
    advice: copy.advice,
    thresholds,
    idealWeightRange: {
      minKg: minIdealKg,
      maxKg: maxIdealKg,
      formatted: `${minIdealKg.toFixed(1)} – ${maxIdealKg.toFixed(1)} kg`,
    },
    weightDeltaKg,
    scalePercent: mapBmiToScalePercent(bmi, thresholds),
  };
}

/**
 * Storage adapter seam for persisting recent BMI calculations.
 */
function createHistoryStore(storage, storageKey = "bmi_kalkulator_history_v1", maxItems = 5) {
  const safeRead = () => {
    if (!storage) return [];
    try {
      const raw = storage.getItem(storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const safeWrite = (items) => {
    if (!storage) return;
    try {
      storage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  };

  return {
    load: safeRead,
    add(entry) {
      const current = safeRead();
      const filtered = current.filter(
        (item) =>
          !(
            item.heightCm === entry.heightCm &&
            item.weightKg === entry.weightKg &&
            item.gender === entry.gender
          )
      );
      const next = [{ ...entry, timestamp: Date.now() }, ...filtered].slice(0, maxItems);
      safeWrite(next);
      return next;
    },
    clear() {
      safeWrite([]);
      return [];
    },
  };
}

/**
 * Format weight difference relative to the ideal range.
 */
function formatWeightDelta(deltaKg) {
  if (Math.abs(deltaKg) < 0.05) {
    return "Sudah Ideal";
  }
  const sign = deltaKg > 0 ? "+" : "";
  return `${sign}${deltaKg.toFixed(1)} kg`;
}

/**
 * DOM adapter: binds the BMI calculator UI to evaluateBmi & historyStore.
 */
function initBmiApp(doc = document, historyStore = createHistoryStore(window.localStorage)) {
  const form = doc.getElementById("bmiForm");
  if (!form) return;

  const heightInput = doc.getElementById("height");
  const weightInput = doc.getElementById("weight");
  const genderInputs = Array.from(doc.querySelectorAll('input[name="gender"]'));
  const resetBtn = doc.getElementById("resetBtn");

  const errorEls = {
    height: doc.getElementById("heightError"),
    weight: doc.getElementById("weightError"),
    gender: doc.getElementById("genderError"),
  };
  const fieldGroups = {
    height: doc.getElementById("heightGroup"),
    weight: doc.getElementById("weightGroup"),
    gender: doc.getElementById("genderGroup"),
  };

  const resultStage = doc.getElementById("result");
  const resultSurface = doc.getElementById("resultSurface");
  const resultHeadline = doc.getElementById("resultHeadline");
  const resultFrame = resultStage ? resultStage.querySelector?.(".result-3d-frame") : null;
  const bmiValueEl = doc.getElementById("bmiValue");
  const bmiCategoryBadge = doc.getElementById("bmiCategory");
  const bmiGenderTag = doc.getElementById("bmiGenderTag");
  const bmiAdviceEl = doc.getElementById("bmiCategoryLabel");
  const bmiMarker = doc.getElementById("bmiMarker");
  const idealWeightEl = doc.getElementById("idealWeightValue");
  const weightDeltaEl = doc.getElementById("weightDeltaValue");

  const tickUnderweight = doc.getElementById("tickUnderweight");
  const tickNormal = doc.getElementById("tickNormal");
  const tickOverweight = doc.getElementById("tickOverweight");

  const legendRanges = {
    kurus: doc.getElementById("legendKurus"),
    normal: doc.getElementById("legendNormal"),
    overweight: doc.getElementById("legendOverweight"),
    obese: doc.getElementById("legendObese"),
  };

  const historyListEl = doc.getElementById("historyList");
  const clearHistoryBtn = doc.getElementById("clearHistoryBtn");

  const getSelectedGender = () => {
    const checked = genderInputs.find((input) => input.checked);
    return checked ? checked.value : "";
  };

  const clearErrors = () => {
    Object.keys(errorEls).forEach((field) => {
      if (errorEls[field]) errorEls[field].textContent = "";
      if (fieldGroups[field]) fieldGroups[field].classList.remove("has-error");
    });
    heightInput.removeAttribute("aria-invalid");
    weightInput.removeAttribute("aria-invalid");
  };

  const renderErrors = (errors) => {
    clearErrors();
    errors.forEach(({ field, message }) => {
      if (errorEls[field]) errorEls[field].textContent = message;
      if (fieldGroups[field]) fieldGroups[field].classList.add("has-error");
      if (field === "height") heightInput.setAttribute("aria-invalid", "true");
      if (field === "weight") weightInput.setAttribute("aria-invalid", "true");
    });
  };

  const updateReferenceThresholds = (gender) => {
    const t = GENDER_THRESHOLDS[gender] || GENDER_THRESHOLDS.default;
    if (tickUnderweight) tickUnderweight.textContent = t.underweightMax.toFixed(1);
    if (tickNormal) tickNormal.textContent = t.normalMax.toFixed(1);
    if (tickOverweight) tickOverweight.textContent = "30.0";

    if (legendRanges.kurus) legendRanges.kurus.textContent = `< ${t.underweightMax.toFixed(1)}`;
    if (legendRanges.normal) legendRanges.normal.textContent = `${t.underweightMax.toFixed(1)} – ${t.normalMax.toFixed(1)}`;
    if (legendRanges.overweight) legendRanges.overweight.textContent = `${(t.normalMax + 0.1).toFixed(1)} – ${t.overweightMax.toFixed(1)}`;
    if (legendRanges.obese) legendRanges.obese.textContent = `≥ 30.0`;
  };

  const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const scheduleFrame = (fn) =>
    typeof requestAnimationFrame === "function" ? requestAnimationFrame(fn) : fn();

  if (resultFrame && typeof resultFrame.addEventListener === "function") {
    resultFrame.addEventListener("animationend", () => {
      resultStage.classList.remove("is-animating");
    });
  }

  if (typeof IntersectionObserver === "function" && resultStage) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !resultStage.hidden) {
            resultStage.dataset.inView = "true";
          } else {
            delete resultStage.dataset.inView;
          }
        });
      },
      { threshold: 0.15 }
    );
    observer.observe(resultStage);
  }

  const trigger3DReveal = (shouldScroll = true) => {
    resultStage.classList.remove("is-revealing");
    if (prefersReducedMotion()) {
      resultStage.classList.remove("is-animating");
      if (shouldScroll && typeof resultStage.scrollIntoView === "function") {
        resultStage.scrollIntoView({ behavior: "auto", block: "nearest" });
      }
      return;
    }

    resultStage.classList.add("is-animating");
    scheduleFrame(() => {
      scheduleFrame(() => {
        resultStage.classList.add("is-revealing");
        if (shouldScroll && typeof resultStage.scrollIntoView === "function") {
          resultStage.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
    });
  };

  const renderResult = (evaluation, options = { scroll: true }) => {
    doc.body.setAttribute("data-bmi-status", evaluation.categoryKey);
    resultStage.hidden = false;
    if (resultSurface) {
      resultSurface.className = `card result-card result-3d-surface ${evaluation.categoryKey}`;
    }
    if (resultHeadline) {
      resultHeadline.textContent = evaluation.headline;
    }

    bmiValueEl.textContent = evaluation.bmiFormatted;
    bmiCategoryBadge.textContent = evaluation.categoryLabel;
    bmiGenderTag.textContent = `Standar ${evaluation.thresholds.label}`;
    bmiAdviceEl.textContent = evaluation.advice;
    idealWeightEl.textContent = evaluation.idealWeightRange.formatted;
    weightDeltaEl.textContent = formatWeightDelta(evaluation.weightDeltaKg);

    updateReferenceThresholds(evaluation.gender);

    if (bmiMarker) {
      bmiMarker.style.left = `${evaluation.scalePercent.toFixed(1)}%`;
    }

    trigger3DReveal(options.scroll);
  };

  const renderHistory = (items = historyStore.load()) => {
    if (!historyListEl) return;
    historyListEl.textContent = "";

    if (clearHistoryBtn) {
      clearHistoryBtn.hidden = items.length === 0;
    }

    if (items.length === 0) {
      const emptyEl = doc.createElement("p");
      emptyEl.className = "history-empty";
      emptyEl.textContent = "Belum ada riwayat. Hitung BMI pertamamu di atas.";
      historyListEl.appendChild(emptyEl);
      return;
    }

    items.forEach((item) => {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "history-item";
      btn.title = "Klik untuk memuat ulang data ini";

      const meta = doc.createElement("div");
      meta.className = "history-meta";

      const specs = doc.createElement("span");
      specs.className = "history-specs";
      const genderText = item.gender === "male" ? "Pria" : "Wanita";
      specs.textContent = `${genderText} • ${item.heightCm} cm • ${item.weightKg} kg`;

      const pill = doc.createElement("span");
      pill.className = `history-pill ${item.categoryKey}`;
      pill.textContent = `${item.bmiFormatted} · ${item.categoryLabel}`;

      meta.appendChild(specs);
      btn.appendChild(meta);
      btn.appendChild(pill);

      btn.addEventListener("click", () => {
        heightInput.value = String(item.heightCm);
        weightInput.value = String(item.weightKg);
        genderInputs.forEach((radio) => {
          radio.checked = radio.value === item.gender;
        });
        clearErrors();
        const evaluation = evaluateBmi({
          heightCm: item.heightCm,
          weightKg: item.weightKg,
          gender: item.gender,
        });
        if (evaluation.ok) {
          renderResult(evaluation);
        }
      });

      historyListEl.appendChild(btn);
    });
  };

  // Stepper buttons (- / +) for thumb-friendly mobile adjustments
  doc.querySelectorAll("[data-step-target]").forEach((button) => {
    button.addEventListener("click", () => {
      const targetId = button.getAttribute("data-step-target");
      const delta = parseFloat(button.getAttribute("data-step-delta"));
      const input = doc.getElementById(targetId);
      if (!input || !Number.isFinite(delta)) return;

      const min = parseFloat(input.min) || 0;
      const max = parseFloat(input.max) || 500;
      const fallback = targetId === "height" ? 170 : 60;
      const current = parseFloat(input.value);
      const base = Number.isFinite(current) ? current : fallback;
      const next = clamp(Math.round((base + delta) * 10) / 10, min, max);
      input.value = String(next);
      clearErrors();
    });
  });

  genderInputs.forEach((radio) => {
    radio.addEventListener("change", () => {
      clearErrors();
      updateReferenceThresholds(radio.value);
    });
  });

  [heightInput, weightInput].forEach((input) => {
    input.addEventListener("input", clearErrors);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const evaluation = evaluateBmi({
      heightCm: heightInput.value,
      weightKg: weightInput.value,
      gender: getSelectedGender(),
    });

    if (!evaluation.ok) {
      renderErrors(evaluation.errors);
      return;
    }

    clearErrors();
    renderResult(evaluation);

    const updated = historyStore.add({
      heightCm: evaluation.heightCm,
      weightKg: evaluation.weightKg,
      gender: evaluation.gender,
      bmiFormatted: evaluation.bmiFormatted,
      categoryKey: evaluation.categoryKey,
      categoryLabel: evaluation.categoryLabel,
    });
    renderHistory(updated);
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      form.reset();
      clearErrors();
      doc.body.removeAttribute("data-bmi-status");
      resultStage.hidden = true;
      resultStage.classList.remove("is-revealing", "is-animating");
      if (resultSurface) {
        resultSurface.className = "card result-card result-3d-surface";
      }
      updateReferenceThresholds("default");
    });
  }

  if (clearHistoryBtn) {
    clearHistoryBtn.addEventListener("click", () => {
      renderHistory(historyStore.clear());
    });
  }

  updateReferenceThresholds(getSelectedGender() || "default");
  renderHistory();
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => initBmiApp());
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    evaluateBmi,
    createHistoryStore,
    formatWeightDelta,
    mapBmiToScalePercent,
    GENDER_THRESHOLDS,
    HEIGHT_RANGE_CM,
    WEIGHT_RANGE_KG,
  };
}
