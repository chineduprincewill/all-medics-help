interface DiagnosisStep {
  id: string;
  question: string;
  yesNext?: string;
  noNext?: string;
  diagnosis?: string;
  selfCare?: string[];
  seekHelp?: string[];
  recommendProducts?: string[];
  recommendProviders?: boolean;
}

export const urinaryGenitalFlow: Record<string, DiagnosisStep> = {
  // ENTRY POINT
  'urinary-genital': {
    id: 'urinary-genital',
    question: 'Do you have urination problems?',
    yesNext: 'urination_start',
    noNext: 'urinary_genital_genital_check',
  },

  urinary_genital_genital_check: {
    id: 'urinary_genital_genital_check',
    question: 'Do you have genital problems?',
    yesNext: 'genital_start',
    noNext: 'urinary_genital_menstrual_check',
  },

  urinary_genital_menstrual_check: {
    id: 'urinary_genital_menstrual_check',
    question: 'Do you have menstrual cycle problems?',
    yesNext: 'menstrual_start',
    noNext: 'urinary_genital_no_match',
  },

  urinary_genital_no_match: {
    id: 'urinary_genital_no_match',
    question: '',
    diagnosis: 'No Specific Urinary/Genital Problem Identified',
    selfCare: [
      'Consider reviewing other symptom categories',
      'Monitor your symptoms',
      'Keep a symptom diary',
    ],
    seekHelp: [
      'Contact your healthcare provider if symptoms persist',
      'Describe your specific symptoms in detail',
    ],
    recommendProviders: true,
  },

  // URINATION PROBLEMS GUIDE
  urination_start: {
    id: 'urination_start',
    question: 'Do you feel pain or burning sensation when you pass urine?',
    yesNext: 'urination_cloudy_check',
    noNext: 'urination_frequency_check',
  },

  urination_cloudy_check: {
    id: 'urination_cloudy_check',
    question: 'Do you pass urine that appears cloudy?',
    yesNext: 'urination_fever_backpain_check',
    noNext: 'urination_male_scrotum_check',
  },

  urination_fever_backpain_check: {
    id: 'urination_fever_backpain_check',
    question: 'Do you have a fever and backpain?',
    yesNext: 'urination_pyelonephritis',
    noNext: 'urination_sharp_pain_check',
  },

  urination_pyelonephritis: {
    id: 'urination_pyelonephritis',
    question: '',
    diagnosis: 'Possible Kidney Infection (Pyelonephritis)',
    selfCare: [],
    seekHelp: [
      'Your pain and fever may be an infection of the kidneys called PYELONEPHRITIS',
      'Call your doctor right away',
      'This requires prompt antibiotic treatment',
    ],
    recommendProviders: true,
  },

  urination_sharp_pain_check: {
    id: 'urination_sharp_pain_check',
    question: 'Do you have sharp, stabbing, intense pains in your back or toward your groin?',
    yesNext: 'urination_kidney_stone',
    noNext: 'urination_bladder_kidney_infection',
  },

  urination_kidney_stone: {
    id: 'urination_kidney_stone',
    question: '',
    diagnosis: 'Possible Kidney Stone or Serious Abdominal Problem',
    selfCare: [],
    seekHelp: [
      'You may have a KIDNEY STONE or other serious problem in the abdomen',
      'Contact your doctor or be seen in the emergency room right away',
      'This requires immediate medical attention',
    ],
    recommendProviders: true,
  },

  urination_bladder_kidney_infection: {
    id: 'urination_bladder_kidney_infection',
    question: '',
    diagnosis: 'Possible Bladder or Kidney Infection',
    selfCare: [],
    seekHelp: [
      'Your urine discoloration may be from a BLADDER INFECTION or possibly from a more serious problem with the KIDNEYS',
      'See your doctor',
      'May need urine testing and treatment',
    ],
    recommendProviders: true,
  },

  urination_male_scrotum_check: {
    id: 'urination_male_scrotum_check',
    question: 'Are you a man with pain in your scrotum?',
    yesNext: 'urination_prostate_infection',
    noNext: 'urination_male_discharge_check',
  },

  urination_prostate_infection: {
    id: 'urination_prostate_infection',
    question: '',
    diagnosis: 'Possible Prostate Gland Infection',
    selfCare: [],
    seekHelp: [
      'You may have an INFECTION of the PROSTATE GLAND',
      'See your doctor',
      'Requires medical evaluation and treatment',
    ],
    recommendProviders: true,
  },

  urination_male_discharge_check: {
    id: 'urination_male_discharge_check',
    question: 'Are you a man with a discharge from the tip of your penis?',
    yesNext: 'urination_sti_urethritis',
    noNext: 'urination_frequency_check',
  },

  urination_sti_urethritis: {
    id: 'urination_sti_urethritis',
    question: '',
    diagnosis: 'Possible Urethritis or Sexually Transmitted Disease',
    selfCare: [],
    seekHelp: [
      'These may be symptoms of an INFECTION such as URETHRITIS or of a SEXUALLY TRANSMITTED DISEASE, such as GONORRHEA',
      'See your doctor',
      'Requires testing and treatment',
    ],
    recommendProviders: true,
  },

  urination_frequency_check: {
    id: 'urination_frequency_check',
    question: 'Do you only pass small amounts of urine at a time and still feel the urge to urinate immediately afterward?',
    yesNext: 'urination_cystitis_stone',
    noNext: 'urination_more_often_check',
  },

  urination_cystitis_stone: {
    id: 'urination_cystitis_stone',
    question: '',
    diagnosis: 'Possible Cystitis or Bladder Irritation',
    selfCare: [],
    seekHelp: [
      'Your symptoms may be from an infection in the bladder, called CYSTITIS, or from an IRRITATION of the bladder from a STONE or chemical in the urine',
      'See your doctor',
      'May need urine testing and treatment',
    ],
    recommendProviders: true,
  },

  urination_more_often_check: {
    id: 'urination_more_often_check',
    question: 'Are you passing urine more often than usual?',
    yesNext: 'urination_diabetes_check',
    noNext: 'urination_female_incontinence_check',
  },

  urination_diabetes_check: {
    id: 'urination_diabetes_check',
    question: 'Do you drink a lot of fluids, notice any weight loss, or have a history of diabetes in the family?',
    yesNext: 'urination_diabetes',
    noNext: 'urination_medication_caffeine',
  },

  urination_diabetes: {
    id: 'urination_diabetes',
    question: '',
    diagnosis: 'Possible Diabetes',
    selfCare: [],
    seekHelp: [
      'You may have DIABETES, a metabolic condition in which your body lacks insulin and cannot use sugar',
      'See your doctor',
      'Requires blood sugar testing and evaluation',
    ],
    recommendProviders: true,
  },

  urination_medication_caffeine: {
    id: 'urination_medication_caffeine',
    question: '',
    diagnosis: 'Increased Urination from Medication or Caffeine',
    selfCare: [
      'Reduce caffeine intake',
      'Review medications with your doctor',
      'Monitor fluid intake',
    ],
    seekHelp: [
      'You may be taking a medicine that can cause increased urination or you may be drinking a lot of caffeine-containing liquids',
      'You may want to check with your doctor',
    ],
    recommendProviders: true,
  },

  urination_female_incontinence_check: {
    id: 'urination_female_incontinence_check',
    question: 'Are you a woman who leaks urine when you cough or sneeze?',
    yesNext: 'urination_stress_incontinence',
    noNext: 'urination_male_prostate_check',
  },

  urination_stress_incontinence: {
    id: 'urination_stress_incontinence',
    question: '',
    diagnosis: 'Possible Stress Incontinence',
    selfCare: [
      'Use absorbent protection as needed',
      'Practice Kegel exercises to strengthen muscles that support the bladder',
      'Maintain healthy weight',
      'Avoid heavy lifting',
    ],
    seekHelp: [
      'Your symptoms may be from a weakness in the bladder due to childbirth or aging',
      'This weakness causes STRESS INCONTINENCE',
      'See your doctor',
      'Treatment options are available',
    ],
    recommendProducts: ['incontinence pads', 'pelvic floor exercise aids'],
    recommendProviders: true,
  },

  urination_male_prostate_check: {
    id: 'urination_male_prostate_check',
    question: 'Are you a man who leaks urine after urinating, has trouble starting the urine stream, or wakes many times at night to urinate?',
    yesNext: 'urination_prostate_problem',
    noNext: 'urination_blood_check',
  },

  urination_prostate_problem: {
    id: 'urination_prostate_problem',
    question: '',
    diagnosis: 'Possible Prostate Gland Problem',
    selfCare: [],
    seekHelp: [
      'Your problem may stem from your PROSTATE GLAND, either a benign ENLARGEMENT or possibly a more serious INFECTION or CANCER',
      'See your doctor',
      'Requires medical evaluation',
    ],
    recommendProviders: true,
  },

  urination_blood_check: {
    id: 'urination_blood_check',
    question: 'Do you have blood in your urine?',
    yesNext: 'urination_blood_in_urine',
    noNext: 'urination_doctor',
  },

  urination_blood_in_urine: {
    id: 'urination_blood_in_urine',
    question: '',
    diagnosis: 'Blood in Urine (Hematuria)',
    selfCare: [],
    seekHelp: [
      'You may have a KIDNEY STONE, a TUMOR in the kidney or bladder, a BLADDER INFECTION, TRAUMA to your kidney, or rarely a BLEEDING DISORDER',
      'See your doctor',
      'Requires immediate medical evaluation',
    ],
    recommendProviders: true,
  },

  urination_doctor: {
    id: 'urination_doctor',
    question: '',
    diagnosis: 'Urination Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor your symptoms',
      'Keep a diary of urination patterns',
      'Stay hydrated',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },

  // GENITAL PROBLEMS GUIDE
  genital_start: {
    id: 'genital_start',
    question: 'Do you have rashes that form bumps or blisters on face, hands, or genitals?',
    yesNext: 'genital_monkeypox',
    noNext: 'genital_female_check',
  },

  genital_monkeypox: {
    id: 'genital_monkeypox',
    question: '',
    diagnosis: 'Possible Monkeypox',
    selfCare: [
      'Avoid close contact with others',
      'Isolate if possible',
    ],
    seekHelp: [
      'Monkeypox may be responsible',
      'Avoid close contact and see your doctor',
      'Requires medical evaluation and testing',
    ],
    recommendProviders: true,
  },

  genital_female_check: {
    id: 'genital_female_check',
    question: 'Are you a female?',
    yesNext: 'genital_female_start',
    noNext: 'genital_boy_check',
  },

  genital_boy_check: {
    id: 'genital_boy_check',
    question: 'Are you or the person a boy child?',
    yesNext: 'genital_boy_testicle_check',
    noNext: 'genital_male_swelling_check',
  },

  genital_male_swelling_check: {
    id: 'genital_male_swelling_check',
    question: 'Do you have any swelling or tenderness in your scrotum?',
    yesNext: 'genital_male_severe_tenderness_check',
    noNext: 'genital_male_discharge_check',
  },

  genital_male_discharge_check: {
    id: 'genital_male_discharge_check',
    question: 'Do you have a greenish yellow discharge from the tip of your penis?',
    yesNext: 'genital_male_std_urethritis',
    noNext: 'genital_male_pain_urination_check',
  },

  genital_male_std_urethritis: {
    id: 'genital_male_std_urethritis',
    question: '',
    diagnosis: 'Possible STD or Urethritis',
    selfCare: [],
    seekHelp: [
      'Your symptoms may represent a SEXUALLY TRANSMITTED DISEASE or an infection of the mucous glands, URETHRITIS',
      'See your doctor promptly',
      'Requires testing and treatment',
    ],
    recommendProviders: true,
  },

  genital_male_pain_urination_check: {
    id: 'genital_male_pain_urination_check',
    question: 'Do you feel pain or burning sensation when you pass urine?',
    yesNext: 'genital_male_cystitis_urethritis',
    noNext: 'genital_male_sore_check',
  },

  genital_male_cystitis_urethritis: {
    id: 'genital_male_cystitis_urethritis',
    question: '',
    diagnosis: 'Possible Cystitis or Urethritis',
    selfCare: [],
    seekHelp: [
      'These may be symptoms of a bladder infection, CYSTITIS, or an infection of the mucous glands, URETHRITIS',
      'See your doctor',
      'Requires medical evaluation',
    ],
    recommendProviders: true,
  },

  genital_male_sore_check: {
    id: 'genital_male_sore_check',
    question: 'Do you have a sore or raw spot on your penis?',
    yesNext: 'genital_male_sore',
    noNext: 'genital_male_painless_sore_check',
  },

  genital_male_sore: {
    id: 'genital_male_sore',
    question: '',
    diagnosis: 'Sore on Penis',
    selfCare: [],
    seekHelp: [
      'Sores may represent a simple YEAST INFECTION, HERPES or other infections, and even CANCER',
      'See your doctor promptly',
      'Requires medical examination',
    ],
    recommendProviders: true,
  },

  genital_male_painless_sore_check: {
    id: 'genital_male_painless_sore_check',
    question: 'Do you have a painless sore on the head or shaft of your penis?',
    yesNext: 'genital_male_wart_syphilis',
    noNext: 'genital_male_swelling_tip_check',
  },

  genital_male_wart_syphilis: {
    id: 'genital_male_wart_syphilis',
    question: '',
    diagnosis: 'Possible Genital Wart, Syphilis, or Cancer',
    selfCare: [],
    seekHelp: [
      'This mass may be from a GENITAL WART, SYPHILIS, or a form of CANCER',
      'See your doctor promptly',
      'Requires immediate medical evaluation',
    ],
    recommendProviders: true,
  },

  genital_male_swelling_tip_check: {
    id: 'genital_male_swelling_tip_check',
    question: 'Do you have tenderness or swelling of the entire tip of your penis?',
    yesNext: 'genital_male_balanitis',
    noNext: 'genital_male_ejaculation_pain_check',
  },

  genital_male_balanitis: {
    id: 'genital_male_balanitis',
    question: '',
    diagnosis: 'Possible Balanitis',
    selfCare: [],
    seekHelp: [
      'This may be from an INFECTION of the head of the penis, BALANITIS',
      'See your doctor',
      'Requires medical treatment',
    ],
    recommendProviders: true,
  },

  genital_male_ejaculation_pain_check: {
    id: 'genital_male_ejaculation_pain_check',
    question: 'Do you feel pain when you ejaculate or see blood in your semen?',
    yesNext: 'genital_male_prostatitis',
    noNext: 'genital_male_intercourse_pain_check',
  },

  genital_male_prostatitis: {
    id: 'genital_male_prostatitis',
    question: '',
    diagnosis: 'Possible Prostatitis or Seminal Vesicle Infection',
    selfCare: [
      'Use heat for comfort',
      'Take mild analgesics as needed',
    ],
    seekHelp: [
      'You may have an INFECTION of the prostate gland, PROSTATITIS, or an infection of the seminal vesicle',
      'See your doctor',
      'May require antibiotic treatment',
    ],
    recommendProducts: ['heating pad', 'pain reliever'],
    recommendProviders: true,
  },

  genital_male_intercourse_pain_check: {
    id: 'genital_male_intercourse_pain_check',
    question: 'Do you feel pain when you have sexual intercourse?',
    yesNext: 'genital_male_intercourse_pain',
    noNext: 'genital_male_severe_tenderness_check',
  },

  genital_male_intercourse_pain: {
    id: 'genital_male_intercourse_pain',
    question: '',
    diagnosis: 'Pain During Intercourse',
    selfCare: [],
    seekHelp: [
      'A number of problems, such as ALLERGY to a contraceptive, ANXIETY, PROSTATITIS, or INFECTION or DRYNESS in the partner can cause pain for the male with sexual intercourse',
      'Talk to your doctor about any pain you experience during sex',
    ],
    recommendProviders: true,
  },

  genital_male_severe_tenderness_check: {
    id: 'genital_male_severe_tenderness_check',
    question: 'Do you have severe tenderness in your testicle without any injury?',
    yesNext: 'genital_male_emergency',
    noNext: 'genital_male_mild_tenderness_check',
  },

  genital_male_emergency: {
    id: 'genital_male_emergency',
    question: '',
    diagnosis: 'EMERGENCY: Possible Epididymitis or Testicular Torsion',
    selfCare: [],
    seekHelp: [
      'Your problem may be a severe form of infection, EPIDIDYMITIS or a cutting off of the blood to the testicle, TESTICULAR TORSION',
      'EMERGENCY - See your doctor or be seen in the emergency room right away',
      'This requires immediate medical attention',
    ],
    recommendProviders: true,
  },

  genital_male_mild_tenderness_check: {
    id: 'genital_male_mild_tenderness_check',
    question: 'Do you have mild tenderness around one of your testicles?',
    yesNext: 'genital_male_epididymitis',
    noNext: 'genital_male_knot_check',
  },

  genital_male_epididymitis: {
    id: 'genital_male_epididymitis',
    question: '',
    diagnosis: 'Possible Epididymitis',
    selfCare: [],
    seekHelp: [
      'Your symptoms may be from a less tender form of EPIDIDYMITIS',
      'See your doctor',
      'May require antibiotic treatment',
    ],
    recommendProviders: true,
  },

  genital_male_knot_check: {
    id: 'genital_male_knot_check',
    question: 'Do you have a hard, painless knot on one of your testicles?',
    yesNext: 'genital_male_testicular_cancer',
    noNext: 'genital_male_soft_swelling_check',
  },

  genital_male_testicular_cancer: {
    id: 'genital_male_testicular_cancer',
    question: '',
    diagnosis: 'Possible Testicular Cancer or Spermatocele',
    selfCare: [],
    seekHelp: [
      'This type of painless knot could represent TESTICULAR CANCER, or a noncancerous SPERMATOCELE',
      'See your doctor',
      'Learn how to do a testicular self-examination',
    ],
    recommendProviders: true,
  },

  genital_male_soft_swelling_check: {
    id: 'genital_male_soft_swelling_check',
    question: 'Do you have a soft swelling on one or both sides of your scrotum?',
    yesNext: 'genital_male_varicocele_hydrocele',
    noNext: 'genital_male_hernia_check',
  },

  genital_male_varicocele_hydrocele: {
    id: 'genital_male_varicocele_hydrocele',
    question: '',
    diagnosis: 'Possible Varicocele, Hydrocele, or Cyst',
    selfCare: [],
    seekHelp: [
      'A worm-like swelling is usually a VARICOCELE, and a soft, "water-balloon" swelling is usually a HYDROCELE',
      'Small CYSTS can occur in the epididymis',
      'If these swellings have not been previously diagnosed, see your doctor for an exam and instructions',
      'These problems are all benign, but could require surgery',
    ],
    recommendProviders: true,
  },

  genital_male_hernia_check: {
    id: 'genital_male_hernia_check',
    question: 'Do you have a soft swelling above your testicle that gets worse when you cough or lift an object?',
    yesNext: 'genital_male_inguinal_hernia',
    noNext: 'genital_male_rectal_pain_check',
  },

  genital_male_inguinal_hernia: {
    id: 'genital_male_inguinal_hernia',
    question: '',
    diagnosis: 'Possible Inguinal Hernia',
    selfCare: [
      'Wearing a truss or hernia belt can sometimes reduce the discomfort',
      'Avoid heavy lifting',
    ],
    seekHelp: [
      'This could be an INGUINAL HERNIA, a loop of bowel that protrudes into the scrotum',
      'See your doctor',
      'Rarely, these loops can become twisted and need emergency repair',
    ],
    recommendProviders: true,
  },

  genital_male_rectal_pain_check: {
    id: 'genital_male_rectal_pain_check',
    question: 'Do you have pain when passing stool or discomfort behind your penis and scrotum?',
    yesNext: 'genital_male_prostatitis_serious',
    noNext: 'genital_male_doctor',
  },

  genital_male_prostatitis_serious: {
    id: 'genital_male_prostatitis_serious',
    question: '',
    diagnosis: 'Possible Prostatitis or Serious Problem',
    selfCare: [],
    seekHelp: [
      'This may represent an INFECTION of the prostate gland, PROSTATITIS, or possibly a more serious problem',
      'See your doctor',
      'Requires medical evaluation',
    ],
    recommendProviders: true,
  },

  genital_male_doctor: {
    id: 'genital_male_doctor',
    question: '',
    diagnosis: 'Male Genital Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor your symptoms',
      'Practice good hygiene',
      'Avoid irritants',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },

  // BOY CHILD GENITAL PROBLEMS
  genital_boy_testicle_check: {
    id: 'genital_boy_testicle_check',
    question: 'Does the child have one testicle missing?',
    yesNext: 'genital_boy_undescended',
    noNext: 'genital_boy_hypospadias_check',
  },

  genital_boy_undescended: {
    id: 'genital_boy_undescended',
    question: '',
    diagnosis: 'Possible Undescended Testicle',
    selfCare: [],
    seekHelp: [
      'In infants, the testicle may be up in the inguinal canal and may descend within a short time',
      'An UNDESCENDED TESTICLE remains in the abdomen and may need to be surgically removed',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  genital_boy_hypospadias_check: {
    id: 'genital_boy_hypospadias_check',
    question: "Does urine come out from the shaft of the child's penis instead of the tip?",
    yesNext: 'genital_boy_hypospadias',
    noNext: 'genital_boy_circumcision_check',
  },

  genital_boy_hypospadias: {
    id: 'genital_boy_hypospadias',
    question: '',
    diagnosis: 'Possible Hypospadias',
    selfCare: [],
    seekHelp: [
      'An opening along the shaft of the penis is called HYPOSPADIAS',
      'See your doctor to determine if this will be a problem in the future',
      'It may need to be surgically corrected',
    ],
    recommendProviders: true,
  },

  genital_boy_circumcision_check: {
    id: 'genital_boy_circumcision_check',
    question: 'Does the child still have a lot of skin around the tip of his penis even after being circumcised?',
    yesNext: 'genital_boy_incomplete_circumcision',
    noNext: 'genital_boy_phimosis_check',
  },

  genital_boy_incomplete_circumcision: {
    id: 'genital_boy_incomplete_circumcision',
    question: '',
    diagnosis: 'Possible Incomplete Circumcision',
    selfCare: [
      'Carefully clean the foreskin on a regular basis',
    ],
    seekHelp: [
      'Rarely, an INCOMPLETE CIRCUMCISION may need to be repeated or extended',
      'If it appears to irritate the child, see your doctor',
    ],
    recommendProviders: true,
  },

  genital_boy_phimosis_check: {
    id: 'genital_boy_phimosis_check',
    question: "Does the foreskin on the child's penis become tight as he gets older?",
    yesNext: 'genital_boy_phimosis',
    noNext: 'genital_boy_ambiguous_check',
  },

  genital_boy_phimosis: {
    id: 'genital_boy_phimosis',
    question: '',
    diagnosis: 'Possible Phimosis',
    selfCare: [],
    seekHelp: [
      'This is called PHIMOSIS',
      'See your doctor',
      'A circumcision may be needed to relieve the situation',
    ],
    recommendProviders: true,
  },

  genital_boy_ambiguous_check: {
    id: 'genital_boy_ambiguous_check',
    question: "Does it seem hard to tell the child's sex at birth or soon after?",
    yesNext: 'genital_boy_ambiguous',
    noNext: 'genital_boy_doctor',
  },

  genital_boy_ambiguous: {
    id: 'genital_boy_ambiguous',
    question: '',
    diagnosis: 'Ambiguous Genitalia',
    selfCare: [],
    seekHelp: [
      'AMBIGUOUS GENITALIA should be identified at birth',
      'Specialized testing may be needed for differentiation',
      'Consult your doctor immediately',
    ],
    recommendProviders: true,
  },

  genital_boy_doctor: {
    id: 'genital_boy_doctor',
    question: '',
    diagnosis: 'Boy Child Genital Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
      'Practice good hygiene',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },

  // FEMALE GENITAL PROBLEMS
  genital_female_start: {
    id: 'genital_female_start',
    question: 'Is the person a girl child?',
    yesNext: 'genital_girl_discharge_check',
    noNext: 'genital_female_discharge_check',
  },

  genital_female_discharge_check: {
    id: 'genital_female_discharge_check',
    question: 'Do you have a vaginal discharge that looks normal in color, consistency, and smell, but has increased in amount?',
    yesNext: 'genital_female_normal_discharge',
    noNext: 'genital_female_yeast_check',
  },

  genital_female_normal_discharge: {
    id: 'genital_female_normal_discharge',
    question: '',
    diagnosis: 'Increased Normal Vaginal Discharge',
    selfCare: [
      'Monitor for changes in color, smell, or consistency',
      'Practice good hygiene',
      'Wear cotton underwear',
    ],
    seekHelp: [
      'This may be normal, related to hormone changes or use of oral contraceptives',
      'See your doctor if the condition worsens or becomes bothersome',
    ],
    recommendProviders: true,
  },

  genital_female_yeast_check: {
    id: 'genital_female_yeast_check',
    question: 'Do you have a white, curd-like discharge, or redness, itching, and irritation around the vagina?',
    yesNext: 'genital_female_yeast',
    noNext: 'genital_female_greenish_discharge_check',
  },

  genital_female_yeast: {
    id: 'genital_female_yeast',
    question: '',
    diagnosis: 'Possible Yeast Infection (Candidiasis)',
    selfCare: [
      'Use over-the-counter vaginal yeast medicines',
      'Wear cotton underwear',
      'Avoid tight clothing to allow the area to breathe',
      'Keep area clean and dry',
    ],
    seekHelp: [
      'These symptoms are typical for a yeast infection or CANDIDIASIS',
      'See your doctor if this is the first time you have had these symptoms so that he or she can confirm the diagnosis',
      'Recurrent infections need medical evaluation',
    ],
    recommendProducts: ['antifungal cream', 'cotton underwear'],
    recommendProviders: true,
  },

  genital_female_greenish_discharge_check: {
    id: 'genital_female_greenish_discharge_check',
    question: 'Do you have a greenish yellow vaginal discharge that has unpleasant odor?',
    yesNext: 'genital_female_fever_pain_check',
    noNext: 'genital_female_odor_check',
  },

  genital_female_fever_pain_check: {
    id: 'genital_female_fever_pain_check',
    question: 'Do you have a fever or pain in your stomach?',
    yesNext: 'genital_female_pid',
    noNext: 'genital_female_trichomoniasis',
  },

  genital_female_pid: {
    id: 'genital_female_pid',
    question: '',
    diagnosis: 'URGENT: Possible Pelvic Inflammatory Disease (PID)',
    selfCare: [],
    seekHelp: [
      'You may have a serious infection, PELVIC INFLAMMATORY DISEASE (PID), around your fallopian tubes, ovaries and uterus',
      'URGENT - See your doctor promptly',
      'Requires immediate antibiotic treatment',
    ],
    recommendProviders: true,
  },

  genital_female_trichomoniasis: {
    id: 'genital_female_trichomoniasis',
    question: '',
    diagnosis: 'Possible Trichomoniasis or Bacterial Vaginosis',
    selfCare: [],
    seekHelp: [
      'Your discharge may be from a venereal infection, TRICHOMONIASIS, or BACTERIAL VAGINOSIS',
      'See your doctor',
      'Requires medical treatment',
    ],
    recommendProviders: true,
  },

  genital_female_odor_check: {
    id: 'genital_female_odor_check',
    question: 'Do you think that the odor of the vaginal discharge is worse than the discharge?',
    yesNext: 'genital_female_foreign_body',
    noNext: 'genital_female_rash_check',
  },

  genital_female_foreign_body: {
    id: 'genital_female_foreign_body',
    question: '',
    diagnosis: 'Possible Foreign Body',
    selfCare: [
      'Remove the object if you can identify it (forgotten tampon or contraceptive device)',
    ],
    seekHelp: [
      'A FOREIGN BODY, such as a forgotten tampon or contraceptive device, may cause odor and irritation',
      'Call your doctor if the irritation does not stop after removal',
    ],
    recommendProviders: true,
  },

  genital_female_rash_check: {
    id: 'genital_female_rash_check',
    question: 'Do you have a rash that is painful or itchy on the skin around the vagina?',
    yesNext: 'genital_female_rash',
    noNext: 'genital_female_swelling_check',
  },

  genital_female_rash: {
    id: 'genital_female_rash',
    question: '',
    diagnosis: 'Vaginal Rash or Irritation',
    selfCare: [
      'Wear cotton underwear',
      'Keep the area as dry as possible',
      'Use an over-the-counter antifungal cream if only the skin is affected',
      'Avoid feminine hygiene sprays',
    ],
    seekHelp: [
      'YEAST INFECTIONS are common. Other FUNGAL INFECTIONS and IRRITATION from feminine hygiene sprays can also cause this rash',
      'See your doctor if these simple measures do not help',
    ],
    recommendProducts: ['antifungal cream', 'cotton underwear'],
    recommendProviders: true,
  },

  genital_female_swelling_check: {
    id: 'genital_female_swelling_check',
    question: 'Do you have a tender swelling at the vaginal opening or on one of the surrounding folds of skin?',
    yesNext: 'genital_female_abscess',
    noNext: 'genital_female_sore_check',
  },

  genital_female_abscess: {
    id: 'genital_female_abscess',
    question: '',
    diagnosis: 'URGENT: Possible Infection or Abscess',
    selfCare: [],
    seekHelp: [
      'This swelling might be from an INFECTION in a mucous gland or an ABSCESS or infection in the labia',
      'URGENT - Promptly see your doctor',
      'May require drainage or antibiotics',
    ],
    recommendProviders: true,
  },

  genital_female_sore_check: {
    id: 'genital_female_sore_check',
    question: 'Do you have a sore or raw spot on the inside or outside of your vagina?',
    yesNext: 'genital_female_std_sore',
    noNext: 'genital_female_intercourse_pain_check',
  },

  genital_female_std_sore: {
    id: 'genital_female_std_sore',
    question: '',
    diagnosis: 'Possible Sexually Transmitted Disease',
    selfCare: [],
    seekHelp: [
      'HERPES infections and other SEXUALLY TRANSMITTED DISEASES often start with a sore',
      'See your doctor',
      'Requires medical evaluation and testing',
    ],
    recommendProviders: true,
  },

  genital_female_intercourse_pain_check: {
    id: 'genital_female_intercourse_pain_check',
    question: 'Do you feel pain in your vagina when you have sexual intercourse?',
    yesNext: 'genital_female_dryness_check',
    noNext: 'genital_female_urination_pain_check',
  },

  genital_female_dryness_check: {
    id: 'genital_female_dryness_check',
    question: 'Do you notice dryness or irritation and itching in your vagina?',
    yesNext: 'genital_female_dryness',
    noNext: 'genital_female_anxiety_check',
  },

  genital_female_dryness: {
    id: 'genital_female_dryness',
    question: '',
    diagnosis: 'Possible Vaginal Dryness or Hormone Deficiency',
    selfCare: [
      'Use vaginal lubricants',
      'Allow adequate time for arousal',
    ],
    seekHelp: [
      'Painful intercourse can be due to INFECTION and HORMONE DEFICIENCY',
      'You may need to see your doctor to make sure you do not have an infection or hormone deficiency',
    ],
    recommendProducts: ['vaginal lubricant'],
    recommendProviders: true,
  },

  genital_female_anxiety_check: {
    id: 'genital_female_anxiety_check',
    question: 'Do you feel nervous or uneasy about having sexual intercourse?',
    yesNext: 'genital_female_vaginismus',
    noNext: 'genital_female_doctor',
  },

  genital_female_vaginismus: {
    id: 'genital_female_vaginismus',
    question: '',
    diagnosis: 'Possible Vaginismus',
    selfCare: [],
    seekHelp: [
      'Painful intercourse can be due to VAGINISMUS (vaginal muscle spasm)',
      'See your doctor if you think you may have vaginismus',
      'Treatment is available',
    ],
    recommendProviders: true,
  },

  genital_female_urination_pain_check: {
    id: 'genital_female_urination_pain_check',
    question: 'Do you have pain in your vagina when you pass urine?',
    yesNext: 'genital_female_cystitis',
    noNext: 'genital_female_stress_incontinence_check',
  },

  genital_female_cystitis: {
    id: 'genital_female_cystitis',
    question: '',
    diagnosis: 'Possible Bladder Infection (Cystitis)',
    selfCare: [
      'Drink cranberry juice (helps prevent but does not cure)',
      'Drink plenty of water',
      'Urinate frequently',
    ],
    seekHelp: [
      'You may have a bladder infection, or CYSTITIS',
      'See your doctor',
      'Drinking cranberry juice has been shown to protect some women from getting bladder infections, but it does not cure them once they start',
    ],
    recommendProducts: ['cranberry juice'],
    recommendProviders: true,
  },

  genital_female_stress_incontinence_check: {
    id: 'genital_female_stress_incontinence_check',
    question: 'Do you have involuntary urine leakage when you cough, laugh, or lift objects?',
    yesNext: 'genital_female_stress_incontinence',
    noNext: 'genital_female_doctor',
  },

  genital_female_stress_incontinence: {
    id: 'genital_female_stress_incontinence',
    question: '',
    diagnosis: 'Stress Incontinence',
    selfCare: [
      'Practice Kegel exercises to strengthen your bladder',
      'Empty your bladder frequently',
      'Use protective shields or adult diapers as needed',
    ],
    seekHelp: [
      'This is a symptom of STRESS INCONTINENCE, a common condition after having children',
      'Discuss the problem with your doctor',
      'Surgery may also be an option',
    ],
    recommendProducts: ['incontinence pads', 'pelvic floor exercise aids'],
    recommendProviders: true,
  },

  genital_female_doctor: {
    id: 'genital_female_doctor',
    question: '',
    diagnosis: 'Female Genital Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor your symptoms',
      'Practice good hygiene',
      'Wear cotton underwear',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },

  // GIRL CHILD GENITAL PROBLEMS
  genital_girl_discharge_check: {
    id: 'genital_girl_discharge_check',
    question: 'Does the child have any thick discharge or bleeding from her vaginal opening?',
    yesNext: 'genital_girl_discharge',
    noNext: 'genital_girl_ambiguous_check',
  },

  genital_girl_discharge: {
    id: 'genital_girl_discharge',
    question: '',
    diagnosis: 'Vaginal Discharge or Bleeding in Child',
    selfCare: [],
    seekHelp: [
      'This may be related to an INFECTION in the vagina or in the bladder',
      'Rarely, a TUMOR or TEAR of the tissues will cause bleeding',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  genital_girl_ambiguous_check: {
    id: 'genital_girl_ambiguous_check',
    question: "Does it seem hard to tell the child's sex at birth or soon after?",
    yesNext: 'genital_girl_ambiguous',
    noNext: 'genital_girl_doctor',
  },

  genital_girl_ambiguous: {
    id: 'genital_girl_ambiguous',
    question: '',
    diagnosis: 'Ambiguous Genitalia',
    selfCare: [],
    seekHelp: [
      'AMBIGUOUS GENITALIA should be identified at birth',
      'Specialized testing may be needed for differentiation',
      'Consult your doctor immediately',
    ],
    recommendProviders: true,
  },

  genital_girl_doctor: {
    id: 'genital_girl_doctor',
    question: '',
    diagnosis: 'Girl Child Genital Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
      'Practice good hygiene',
    ],
    seekHelp: [
      'Please go to your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },

  // MENSTRUAL CYCLE PROBLEMS GUIDE
  menstrual_start: {
    id: 'menstrual_start',
    question: 'Do you have more pain than usual during your periods?',
    yesNext: 'menstrual_pms_check',
    noNext: 'menstrual_heavier_check',
  },

  menstrual_pms_check: {
    id: 'menstrual_pms_check',
    question: 'Do you have more swelling than usual or symptoms such as irritability, difficulty concentrating, tiredness, or sleep problems in the days before your periods?',
    yesNext: 'menstrual_pms',
    noNext: 'menstrual_pain_before_during_check',
  },

  menstrual_pms: {
    id: 'menstrual_pms',
    question: '',
    diagnosis: 'Possible Premenstrual Syndrome (PMS)',
    selfCare: [
      'Use simple, over-the-counter medicine for bloating or pain',
      'Avoid caffeine',
      'Try vitamin B6 for the PMS',
      'Use ibuprofen or naproxen for painful periods',
    ],
    seekHelp: [
      'You may have PREMENSTRUAL SYNDROME (PMS)',
      'See your doctor if symptoms continue to get worse',
    ],
    recommendProducts: ['ibuprofen', 'naproxen', 'vitamin B6'],
    recommendProviders: true,
  },

  menstrual_pain_before_during_check: {
    id: 'menstrual_pain_before_during_check',
    question: 'Do you have more pain just before and during your period?',
    yesNext: 'menstrual_fever_discharge_check',
    noNext: 'menstrual_heavier_check',
  },

  menstrual_fever_discharge_check: {
    id: 'menstrual_fever_discharge_check',
    question: 'Do you have a fever or foul-smelling discharge from your vagina?',
    yesNext: 'menstrual_pid',
    noNext: 'menstrual_endometriosis',
  },

  menstrual_pid: {
    id: 'menstrual_pid',
    question: '',
    diagnosis: 'URGENT: Possible Pelvic Inflammatory Disease (PID)',
    selfCare: [],
    seekHelp: [
      'You may have a serious infection around your ovaries, fallopian tubes, and uterus, called PELVIC INFLAMMATORY DISEASE (PID)',
      'URGENT - See your doctor as soon as possible',
      'Any infection in the abdomen can be serious',
    ],
    recommendProviders: true,
  },

  menstrual_endometriosis: {
    id: 'menstrual_endometriosis',
    question: '',
    diagnosis: 'Possible Endometriosis',
    selfCare: [
      'Use pain relievers',
      'Apply heat to lower abdomen',
    ],
    seekHelp: [
      'You may have a painful condition called ENDOMETRIOSIS',
      'See your doctor',
      'Treatment options are available',
    ],
    recommendProducts: ['heating pad', 'pain reliever'],
    recommendProviders: true,
  },

  menstrual_heavier_check: {
    id: 'menstrual_heavier_check',
    question: 'Are your periods heavier or longer than usual?',
    yesNext: 'menstrual_iud_check',
    noNext: 'menstrual_stopped_check',
  },

  menstrual_iud_check: {
    id: 'menstrual_iud_check',
    question: 'Do you use an intrauterine device (IUD)?',
    yesNext: 'menstrual_iud',
    noNext: 'menstrual_age_pregnancy_check',
  },

  menstrual_iud: {
    id: 'menstrual_iud',
    question: '',
    diagnosis: 'Heavy Bleeding Related to IUD',
    selfCare: [],
    seekHelp: [
      'The IUD may have caused this change in the pattern of your bleeding',
      'Discuss this with your doctor',
      'May need IUD adjustment or removal',
    ],
    recommendProviders: true,
  },

  menstrual_age_pregnancy_check: {
    id: 'menstrual_age_pregnancy_check',
    question: 'Are you over 35 years old, or have you been pregnant more than once?',
    yesNext: 'menstrual_fibroids',
    noNext: 'menstrual_stopped_check',
  },

  menstrual_fibroids: {
    id: 'menstrual_fibroids',
    question: '',
    diagnosis: 'Possible Fibroids or Changes from Multiple Pregnancies',
    selfCare: [],
    seekHelp: [
      'Your symptoms may be from FIBROIDS, noncancerous muscular tumors of the uterus, or from changes from MULTIPLE PREGNANCIES',
      'See your doctor',
      'May need ultrasound and evaluation',
    ],
    recommendProviders: true,
  },

  menstrual_stopped_check: {
    id: 'menstrual_stopped_check',
    question: 'Did your periods stop?',
    yesNext: 'menstrual_pregnancy_symptoms_check',
    noNext: 'menstrual_infrequent_check',
  },

  menstrual_pregnancy_symptoms_check: {
    id: 'menstrual_pregnancy_symptoms_check',
    question: 'Do you feel full in your abdomen or tenderness in your breast?',
    yesNext: 'menstrual_pregnancy',
    noNext: 'menstrual_ever_regular_check',
  },

  menstrual_pregnancy: {
    id: 'menstrual_pregnancy',
    question: '',
    diagnosis: 'Possible Pregnancy',
    selfCare: [
      'Do an at-home pregnancy test',
    ],
    seekHelp: [
      'With these symptoms, PREGNANCY is possible',
      'If the test is positive, see your doctor for confirmation',
      'Prenatal care should begin early',
    ],
    recommendProducts: ['pregnancy test'],
    recommendProviders: true,
  },

  menstrual_ever_regular_check: {
    id: 'menstrual_ever_regular_check',
    question: 'Have your periods ever been regular?',
    yesNext: 'menstrual_birth_control_check',
    noNext: 'menstrual_hormone_problem',
  },

  menstrual_hormone_problem: {
    id: 'menstrual_hormone_problem',
    question: '',
    diagnosis: 'Possible Hormone Problem',
    selfCare: [],
    seekHelp: [
      'You may have a problem with your HORMONES',
      'See your doctor',
      'May need hormone testing',
    ],
    recommendProviders: true,
  },

  menstrual_infrequent_check: {
    id: 'menstrual_infrequent_check',
    question: 'Do you have infrequent periods?',
    yesNext: 'menstrual_age_35_check',
    noNext: 'menstrual_tired_weight_check',
  },

  menstrual_birth_control_check: {
    id: 'menstrual_birth_control_check',
    question: 'Are you taking any birth control medication?',
    yesNext: 'menstrual_birth_control',
    noNext: 'menstrual_age_35_check',
  },

  menstrual_birth_control: {
    id: 'menstrual_birth_control',
    question: '',
    diagnosis: 'Missed Period on Birth Control',
    selfCare: [
      'Wait to see if you have a period at the end of your next pack of pills',
    ],
    seekHelp: [
      'Some women will miss a period while on BIRTH CONTROL PILLS',
      'There is a small chance you could be PREGNANT',
      'See your doctor if you have signs of pregnancy or you do not have a period after the second month',
    ],
    recommendProviders: true,
  },

  menstrual_age_35_check: {
    id: 'menstrual_age_35_check',
    question: 'Are you 35 years old or older?',
    yesNext: 'menstrual_menopause',
    noNext: 'menstrual_tired_weight_check',
  },

  menstrual_menopause: {
    id: 'menstrual_menopause',
    question: '',
    diagnosis: 'Possible Menopause or Hormone Problems',
    selfCare: [],
    seekHelp: [
      'Periods that stop after years of regularity may be caused by normal or premature MENOPAUSE',
      'Irregular periods may be due to FIBROIDS, HORMONE PROBLEMS, or other medical conditions',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  menstrual_tired_weight_check: {
    id: 'menstrual_tired_weight_check',
    question: 'Have you felt unusually tired or lost or gained weight without trying?',
    yesNext: 'menstrual_thyroid_anorexia',
    noNext: 'menstrual_postmenopausal_bleeding_check',
  },

  menstrual_thyroid_anorexia: {
    id: 'menstrual_thyroid_anorexia',
    question: '',
    diagnosis: 'Possible Thyroid Problem or Anorexia',
    selfCare: [],
    seekHelp: [
      'These are symptoms of a HORMONE problem, such as a THYROID problem',
      'Periods will also stop if your weight falls dramatically, as sometimes occurs with ANOREXIA NERVOSA',
      'Consult your doctor',
    ],
    recommendProviders: true,
  },

  menstrual_postmenopausal_bleeding_check: {
    id: 'menstrual_postmenopausal_bleeding_check',
    question: 'Do you have bleeding after menopause or unexplained swelling in the lower abdomen?',
    yesNext: 'menstrual_postmenopausal_bleeding',
    noNext: 'menstrual_doctor',
  },

  menstrual_postmenopausal_bleeding: {
    id: 'menstrual_postmenopausal_bleeding',
    question: '',
    diagnosis: 'Postmenopausal Bleeding or Abdominal Swelling',
    selfCare: [],
    seekHelp: [
      'Your bleeding could be from a simple VAGINAL INFECTION or from a serious condition such as ENDOMETRIAL CANCER',
      'See your doctor',
      'Requires immediate medical evaluation',
    ],
    recommendProviders: true,
  },

  menstrual_doctor: {
    id: 'menstrual_doctor',
    question: '',
    diagnosis: 'Menstrual Cycle Problem - Consult Healthcare Provider',
    selfCare: [
      'Track your menstrual cycles',
      'Note any patterns or changes',
      'Maintain healthy lifestyle',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },
};
