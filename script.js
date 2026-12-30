const surveyData = {};

function selectLanguage(lang) {
    surveyData.language = lang;

    const headerSelect = document.getElementById('header-lang-select');
    if (headerSelect && headerSelect.value !== lang) {
        headerSelect.value = lang;
    }

    const radio = document.querySelector(`input[name="app_language"][value="${lang}"]`);
    if (radio) {
        radio.checked = true;
    }

    if (lang === 'en') {
        document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    } else {
        document.cookie = `googtrans=/en/${lang}; path=/;`;
    }

    applyGoogleTranslate(lang, 0);
}

function applyGoogleTranslate(lang, attempt) {
    const combo = document.querySelector('.goog-te-combo');
    if (combo) {
        if (lang === 'en') {
            const bannerFrame = document.querySelector('iframe.goog-te-banner-frame');
            const restoreBtn = bannerFrame?.contentDocument?.querySelector('button[id=":1.restore"]');
            if (restoreBtn) {
                restoreBtn.click();
                return;
            }
        }
        combo.value = lang;
        combo.dispatchEvent(new Event('change'));
        return;
    }

    if (attempt < 20) {
        setTimeout(() => applyGoogleTranslate(lang, attempt + 1), 150);
    }
}

function startQuizWithLanguage() {
    const selected = document.querySelector('input[name="app_language"]:checked');
    const lang = selected ? selected.value : 'en';
    selectLanguage(lang);
    nextStep(1);
}

function nextStep(step) {
    // Validation for Section 1
    if (step === 2) {
        const consent = document.querySelector('input[name="consent"]:checked');
        const errorBox = document.getElementById('consent-error');
        const errorText = document.getElementById('consent-error-text');

        if (!consent) {
            errorText.textContent = "Please select an option to proceed.";
            errorBox.style.display = 'flex';
            return;
        }

        if (consent.value === 'disagree') {
            errorText.textContent = "You must agree to participate to continue with the study.";
            errorBox.style.display = 'flex';
            return;
        }

        errorBox.style.display = 'none';
        surveyData.consent = consent.value;
    }

    // Calculate results before showing step 13
    if (step === 13) {
        calculateResults();
    }

    document.querySelectorAll('.form-section').forEach(sec => {
        sec.classList.remove('active');
    });

    setTimeout(() => {
        document.getElementById(`section-${step}`).classList.add('active');
        updateProgress(step);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 50);
}

function prevStep(step) {
    document.querySelectorAll('.form-section').forEach(sec => {
        sec.classList.remove('active');
    });

    setTimeout(() => {
        document.getElementById(`section-${step}`).classList.add('active');
        updateProgress(step);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 50);
}

function updateProgress(currentStep) {
    for (let i = 1; i <= 13; i++) {
        const navItem = document.getElementById(`nav-step-${i}`);
        if (!navItem) continue;

        // Reset classes
        navItem.className = 'nav-item';
        const circle = navItem.querySelector('.nav-circle');

        if (i < currentStep) {
            navItem.classList.add('completed');
            circle.innerHTML = `<svg width="14" height="14" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path></svg>`;
        } else if (i === currentStep) {
            navItem.classList.add('active');
            circle.innerHTML = i;
        } else {
            circle.innerHTML = i;
        }
    }
}

function calculateResults() {
    // 1. Calculate GERD Score (Q1 to Q6)
    let score = 0;
    for (let i = 1; i <= 6; i++) {
        let val = document.querySelector(`input[name="gerd_${i}"]:checked`);
        if (val) score += parseInt(val.value);
    }
    document.getElementById('gerd-score').textContent = score;

    // 2. Check Red Flags (Q28 to Q32)
    let hasRedFlag = false;
    for (let i = 1; i <= 5; i++) {
        let val = document.querySelector(`input[name="redflag_${i}"]:checked`);
        if (val && val.value === 'Yes') hasRedFlag = true;
    }

    // 3. Update Final BMI Display
    const finalBmiDisplay = document.getElementById('final-bmi-display');
    const calculatedBmi = document.getElementById('bmi-result').value;
    finalBmiDisplay.textContent = calculatedBmi ? calculatedBmi : "--";

    // 4. Determine GERD Risk Level
    // Logic: 
    // Severe: Score >= 12 OR any Red Flag
    // Moderate: Score >= 8 and < 12
    // Mild: Score <= 7
    const riskSevere = document.getElementById('risk-severe');
    const riskModerate = document.getElementById('risk-moderate');
    const riskMild = document.getElementById('risk-mild');

    riskSevere.style.display = 'none';
    riskModerate.style.display = 'none';
    riskMild.style.display = 'none';

    let isSevere = false;

    if (hasRedFlag || score >= 12) {
        riskSevere.style.display = 'flex';
        isSevere = true;
    } else if (score >= 8) {
        riskModerate.style.display = 'flex';
    } else {
        riskMild.style.display = 'flex';
    }

    // 5. Generate Personalized Lifestyle Advice
    let adviceList = [];

    // BMI Logic
    if (calculatedBmi && parseFloat(calculatedBmi) >= 25) {
        adviceList.push("Weight Management: Maintaining a healthy BMI (<25) can significantly reduce abdominal pressure and minimize acid reflux symptoms.");
    }

    // Dietary Habits
    const spicy = document.querySelector('input[name="spicy_food"]:checked');
    const fried = document.querySelector('input[name="fried_food"]:checked');
    if ((spicy && spicy.value === 'Frequently') || (fried && fried.value === 'Frequently')) {
        adviceList.push("Dietary Adjustments: Reduce your intake of spicy, fried, or fatty foods, as these are common triggers that relax the lower esophageal sphincter.");
    }

    const largeMeals = document.querySelector('input[name="large_meals"]:checked');
    if (largeMeals && largeMeals.value === 'Yes') {
        adviceList.push("Portion Control: Try eating smaller, more frequent meals rather than large meals to prevent stomach overstretching.");
    }

    const carbonated = document.querySelector('input[name="carbonated"]:checked');
    if (carbonated && carbonated.value === 'Frequently') {
        adviceList.push("Beverage Choices: Limit carbonated beverages, as the gas can increase stomach pressure and promote reflux.");
    }

    // Lifestyle Behaviors (Late meals / Lying down)
    const lieDown = document.querySelector('input[name="lie_down"]:checked');
    if (lieDown && lieDown.value === 'Yes') {
        adviceList.push("Post-Meal Habits: Avoid lying down within 2 to 3 hours after eating. Let gravity assist in keeping stomach acid down.");
    }

    // Sleep Habits
    const sleepDisturbed = document.querySelector('input[name="disturbed_sleep"]:checked');
    const sleepDuration = document.querySelector('input[name="sleep_duration"]:checked');
    if ((sleepDisturbed && sleepDisturbed.value === 'Yes') || (sleepDuration && sleepDuration.value === '<5 hours')) {
        adviceList.push("Sleep Hygiene: Improving sleep quality can help. Consider elevating the head of your bed by 6-8 inches if nighttime reflux is an issue.");
    }

    // Physical Inactivity
    const exercise = document.querySelector('input[name="exercise"]:checked');
    if (exercise && exercise.value === 'No') {
        adviceList.push("Physical Activity: Incorporating regular, moderate exercise (like walking) can improve digestion and overall health.");
    }

    // Tobacco & Alcohol
    const tobacco = document.querySelector('input[name="tobacco_status"]:checked');
    if (tobacco && tobacco.value === 'Currently') {
        adviceList.push("Tobacco Cessation: Quitting tobacco is highly recommended. Nicotine significantly weakens the valve between your esophagus and stomach.");
    }

    const alcohol = document.querySelector('input[name="alcohol"]:checked');
    if (alcohol && alcohol.value === 'Currently') {
        adviceList.push("Alcohol Intake: Consider limiting or avoiding alcohol consumption, which can stimulate stomach acid production and relax esophageal muscles.");
    }

    // If no negative factors found (Healthy baseline)
    if (adviceList.length === 0) {
        adviceList.push("Continue maintaining your healthy lifestyle habits. No significant lifestyle risk factors were identified based on your responses.");
    }

    // Render Advice
    const adviceContainer = document.getElementById('personalized-advice-list');
    adviceContainer.innerHTML = '';
    adviceList.forEach(item => {
        const li = document.createElement('li');
        // Make the first part bold (e.g., "Weight Management:")
        const splitText = item.split(': ');
        if (splitText.length > 1) {
            li.innerHTML = `<strong>${splitText[0]}:</strong> ${splitText[1]}`;
        } else {
            li.textContent = item;
        }
        adviceContainer.appendChild(li);
    });

    // 6. Doctor Recommendation Display
    const doctorAlert = document.getElementById('doctor-recommendation');
    if (isSevere) {
        doctorAlert.style.display = 'flex';
    } else {
        doctorAlert.style.display = 'none';
    }
}

const heightInput = document.getElementById('height');
const weightInput = document.getElementById('weight');
const bmiResult = document.getElementById('bmi-result');
const bmiCategory = document.getElementById('bmi-category');

function calculateBMI() {
    const h = parseFloat(heightInput.value);
    const w = parseFloat(weightInput.value);

    if (h > 0 && w > 0) {
        const heightInMeters = h / 100;
        const bmi = w / (heightInMeters * heightInMeters);
        const roundedBMI = bmi.toFixed(2);

        bmiResult.value = roundedBMI;

        // Reset category styles
        bmiCategory.className = 'bmi-badge';
        bmiResult.style.backgroundColor = 'white';

        // Color coding
        if (bmi < 18.5) {
            bmiCategory.textContent = "Underweight";
            bmiCategory.classList.add('bmi-underweight');
            bmiResult.classList.add('bmi-underweight');
        } else if (bmi >= 18.5 && bmi < 24.9) {
            bmiCategory.textContent = "Normal";
            bmiCategory.classList.add('bmi-normal');
            bmiResult.classList.add('bmi-normal');
        } else if (bmi >= 25 && bmi < 29.9) {
            bmiCategory.textContent = "Overweight";
            bmiCategory.classList.add('bmi-overweight');
            bmiResult.classList.add('bmi-overweight');
        } else {
            bmiCategory.textContent = "Obese";
            bmiCategory.classList.add('bmi-obese');
            bmiResult.classList.add('bmi-obese');
        }

        bmiCategory.style.display = 'block';
        surveyData.bmi = roundedBMI;

    } else {
        bmiResult.value = '';
        bmiCategory.style.display = 'none';
        bmiResult.className = 'bmi-input';
        bmiResult.style.backgroundColor = 'var(--border-color)';
    }
}

heightInput.addEventListener('input', calculateBMI);
weightInput.addEventListener('input', calculateBMI);

function calculateSES() {
    const eduSelect = document.querySelector('select[name="head_edu"]');
    const occSelect = document.querySelector('select[name="head_occ"]');
    const incSelect = document.querySelector('select[name="income"]');

    const scoreDisplay = document.getElementById('ses-score-display');
    const classDisplay = document.getElementById('ses-class-display');

    if (eduSelect.value && occSelect.value && incSelect.value) {
        const eduScore = parseInt(eduSelect.options[eduSelect.selectedIndex].getAttribute('data-score')) || 0;
        const occScore = parseInt(occSelect.options[occSelect.selectedIndex].getAttribute('data-score')) || 0;
        const incScore = parseInt(incSelect.options[incSelect.selectedIndex].getAttribute('data-score')) || 0;

        const totalScore = eduScore + occScore + incScore;
        scoreDisplay.value = `Score: ${totalScore}`;

        let sesClass = '';

        classDisplay.className = 'bmi-badge';
        if (totalScore >= 26) {
            sesClass = 'Upper (I)';
            classDisplay.style.backgroundColor = '#10b981';
            classDisplay.style.color = '#fff';
        } else if (totalScore >= 16) {
            sesClass = 'Upper Middle (II)';
            classDisplay.style.backgroundColor = '#3b82f6';
            classDisplay.style.color = '#fff';
        } else if (totalScore >= 11) {
            sesClass = 'Lower Middle (III)';
            classDisplay.style.backgroundColor = '#f59e0b';
            classDisplay.style.color = '#fff';
        } else if (totalScore >= 5) {
            sesClass = 'Upper Lower (IV)';
            classDisplay.style.backgroundColor = '#f97316';
            classDisplay.style.color = '#fff';
        } else {
            sesClass = 'Lower (V)';
            classDisplay.style.backgroundColor = '#ef4444';
            classDisplay.style.color = '#fff';
        }

        classDisplay.textContent = sesClass;
        classDisplay.style.display = 'block';
        scoreDisplay.style.backgroundColor = 'white';

        surveyData.sesScore = totalScore;
        surveyData.sesClass = sesClass;

    } else {
        scoreDisplay.value = '';
        classDisplay.style.display = 'none';
        scoreDisplay.style.backgroundColor = 'var(--border-color)';
    }
}

document.querySelectorAll('select[name="head_edu"], select[name="head_occ"], select[name="income"]').forEach(select => {
    select.addEventListener('change', calculateSES);
});

// Conditional Logic for Exercise
function toggleExerciseDetails(show) {
    const details = document.getElementById('exercise-details');
    if (show) {
        details.classList.add('show');
    } else {
        details.classList.remove('show');

        // Automatically uncheck everything if they change their mind back to "No"
        document.querySelectorAll('input[name="exercise_type"]').forEach(el => el.checked = false);
        document.querySelectorAll('input[name="exercise_freq"]').forEach(el => el.checked = false);
        document.querySelectorAll('input[name="exercise_duration"]').forEach(el => el.checked = false);
        document.getElementById('exercise-other').value = '';
    }
}

// Conditional Logic for Tobacco
function toggleTobaccoDetails(status) {
    const currentDetails = document.getElementById('tobacco-currently');
    const prevDetails = document.getElementById('tobacco-previously');

    // Hide both first and reset their inputs
    currentDetails.classList.remove('show');
    prevDetails.classList.remove('show');

    if (status !== 'Currently') {
        document.querySelectorAll('input[name^="tobacco_curr_"]').forEach(el => el.checked = false);
    }
    if (status !== 'Previously') {
        document.querySelectorAll('input[name^="tobacco_prev_"]').forEach(el => el.checked = false);
    }

    // Show relevant block
    if (status === 'Currently') {
        currentDetails.classList.add('show');
    } else if (status === 'Previously') {
        prevDetails.classList.add('show');
    }
}

// Conditional Logic for Alcohol
function toggleAlcoholDetails(status) {
    const currentDetails = document.getElementById('alcohol-currently');
    const prevDetails = document.getElementById('alcohol-previously');

    currentDetails.classList.remove('show');
    prevDetails.classList.remove('show');

    if (status !== 'Currently') {
        document.querySelectorAll('input[name^="alcohol_curr_"]').forEach(el => el.checked = false);
    }
    if (status !== 'Previously') {
        document.querySelectorAll('input[name^="alcohol_prev_"]').forEach(el => el.checked = false);
    }

    if (status === 'Currently') {
        currentDetails.classList.add('show');
    } else if (status === 'Previously') {
        prevDetails.classList.add('show');
    }
}

// Conditional Logic for Long-Term Medications (Section 7, Q25)
function toggleMedicationDetails(show) {
    const details = document.getElementById('medication-details');
    if (show) {
        details.classList.add('show');
    } else {
        details.classList.remove('show');
        details.querySelectorAll('input[type="checkbox"]').forEach(el => el.checked = false);
        details.querySelectorAll('select').forEach(sel => sel.selectedIndex = 0);
        const otherInput = document.getElementById('med-other-name');
        if (otherInput) otherInput.value = '';
    }
}

function toggleMedYesNo(checkbox) {
    if (checkbox.checked) {
        document.querySelectorAll(`input[name="${checkbox.name}"]`).forEach(el => {
            if (el !== checkbox) el.checked = false;
        });
    }
}

// Conditional Logic for Medical Conditions Table
function toggleMedRow(id) {
    const checkbox = document.querySelector(`input[name="cond_${id}"]`);
    const medDiv = document.getElementById(`${id}-med-div`);
    const durDiv = document.getElementById(`${id}-dur-div`);

    if (checkbox && checkbox.checked) {
        medDiv.style.display = 'block';
        durDiv.style.display = 'block';
    } else {
        medDiv.style.display = 'none';
        durDiv.style.display = 'none';

        // Reset internal inputs when unchecked
        document.querySelectorAll(`input[name="med_${id}"]`).forEach(el => el.checked = false);
        const select = document.querySelector(`select[name="dur_${id}"]`);
        if (select) select.selectedIndex = 0;

        // Clear the 'Other' input if it's the other row
        if (id === 'other') {
            const otherInput = document.getElementById('cond_other_name');
            if (otherInput) otherInput.value = '';
        }
    }
}

// Conditional Logic for Family History
function toggleFamilyHistoryDetails(show) {
    const details = document.getElementById('family-history-details');
    if (show) {
        details.classList.add('show');
    } else {
        details.classList.remove('show');
        document.querySelectorAll('input[name="family_disease"]').forEach(el => el.checked = false);
    }
}

// Conditional Logic for Usability Improvement (Section 12, Q44)
function toggleUsabilityImprovement(show) {
    const details = document.getElementById('usability-improvement-details');
    if (show) {
        details.classList.add('show');
    } else {
        details.classList.remove('show');
        const textarea = document.getElementById('usability-improvement');
        if (textarea) textarea.value = '';
    }
}
