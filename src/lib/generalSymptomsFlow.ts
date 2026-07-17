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

export const generalSymptomsFlow: Record<string, DiagnosisStep> = {
  // ENTRY POINT
  general: {
    id: 'general',
    question: 'Do you have headaches?',
    yesNext: 'headache_start',
    noNext: 'general_fever_check',
  },

  general_fever_check: {
    id: 'general_fever_check',
    question: 'Do you have a fever?',
    yesNext: 'fever_start',
    noNext: 'general_cold_flu_check',
  },

  general_cold_flu_check: {
    id: 'general_cold_flu_check',
    question: 'Do you have symptoms of cold and flu?',
    yesNext: 'cold_flu_start',
    noNext: 'general_rash_check',
  },

  general_rash_check: {
    id: 'general_rash_check',
    question: 'Do you have skin rashes and other changes?',
    yesNext: 'skin_rash_start',
    noNext: 'general_feeding_check',
  },

  general_feeding_check: {
    id: 'general_feeding_check',
    question: 'Do you have feeding problems?',
    yesNext: 'feeding_problems_start',
    noNext: 'general_weight_check',
  },

  general_weight_check: {
    id: 'general_weight_check',
    question: 'Do you have concerns about body weight or nutrition?',
    yesNext: 'weight_concerns_start',
    noNext: 'general_hair_check',
  },

  general_hair_check: {
    id: 'general_hair_check',
    question: 'Is hair loss your concern?',
    yesNext: 'hair_loss_start',
    noNext: 'general_no_match',
  },

  general_no_match: {
    id: 'general_no_match',
    question: '',
    diagnosis: 'No Specific General Symptom Identified',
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

  // HEADACHES GUIDE
  headache_start: {
    id: 'headache_start',
    question: 'Do you have headaches with body aches or weaknesses, fever, chills, sore throat, runny or stuffy nose, sneezing, coughing, nausea, vomiting, or diarrhea?',
    yesNext: 'headache_flu_cold',
    noNext: 'headache_covid_check',
  },

  headache_flu_cold: {
    id: 'headache_flu_cold',
    question: '',
    diagnosis: 'Possible Flu, Cold, or Stomach Virus',
    selfCare: [
      'Use over-the-counter medicines for cold symptoms',
      'Use flu symptom relievers',
      'Use antidiarrheal medicine if needed',
      'Rest and stay hydrated',
    ],
    seekHelp: [
      'It is likely you have the flu, a bad cold or a stomach virus',
      'The medical terms for these problems are INFLUENZA, UPPER RESPIRATORY TRACT INFECTION and GASTROENTERITIS',
    ],
    recommendProducts: ['cold medicine', 'flu medicine', 'antidiarrheal medicine'],
    recommendProviders: true,
  },

  headache_covid_check: {
    id: 'headache_covid_check',
    question: 'Do you have headaches, fever, cough, sore throat, loss of smell or taste, weakness, or shortness of breath, or have recently traveled to another country or been in contact with a sick person?',
    yesNext: 'headache_covid',
    noNext: 'headache_meningitis_check',
  },

  headache_covid: {
    id: 'headache_covid',
    question: '',
    diagnosis: 'Possible COVID-19',
    selfCare: [
      'Isolate yourself from others',
      'Wear a mask',
    ],
    seekHelp: [
      'COVID-19 may be responsible',
      'Seek testing or medical advice',
    ],
    recommendProviders: true,
  },

  headache_meningitis_check: {
    id: 'headache_meningitis_check',
    question: 'Do you have headaches, neck stiffness, and vomiting, and does normal light hurt your eyes?',
    yesNext: 'headache_meningitis',
    noNext: 'headache_injury_check',
  },

  headache_meningitis: {
    id: 'headache_meningitis',
    question: '',
    diagnosis: 'EMERGENCY: Possible Meningitis or Subarachnoid Hemorrhage',
    selfCare: [],
    seekHelp: [
      'You may have MENINGITIS, a serious infection around your brain and spinal cord, or SUBARACHNOID HEMORRHAGE, bleeding inside the brain',
      'EMERGENCY - See your doctor or go to the emergency room right away',
    ],
    recommendProviders: true,
  },

  headache_injury_check: {
    id: 'headache_injury_check',
    question: 'Have you been knocked out or had a head injury recently?',
    yesNext: 'headache_subdural',
    noNext: 'headache_stroke_check',
  },

  headache_subdural: {
    id: 'headache_subdural',
    question: '',
    diagnosis: 'URGENT: Possible Subdural Hematoma or Concussion',
    selfCare: [],
    seekHelp: [
      'You may have a serious problem called SUBDURAL HEMATOMA, caused by blood pushing on your brain, or a less serious bruise of the brain, called a CONCUSSION',
      'URGENT - Call your doctor right away',
    ],
    recommendProviders: true,
  },

  headache_stroke_check: {
    id: 'headache_stroke_check',
    question: 'Are your arms and legs numb, weak or tingling, and your blood pressure consistently high?',
    yesNext: 'headache_stroke',
    noNext: 'headache_sinus_check',
  },

  headache_stroke: {
    id: 'headache_stroke',
    question: '',
    diagnosis: 'EMERGENCY: Possible Stroke or Bleeding in Brain',
    selfCare: [],
    seekHelp: [
      'Your symptoms may be from bleeding or possibly a blood clot in the brain',
      'Both STROKE and BLEEDING are dangerous possibilities',
      'EMERGENCY - See your doctor or go to the emergency room right away',
    ],
    recommendProviders: true,
  },

  headache_sinus_check: {
    id: 'headache_sinus_check',
    question: 'Do you have thick nasal discharge or pressure around your eyes?',
    yesNext: 'headache_sinusitis',
    noNext: 'headache_tension_check',
  },

  headache_sinusitis: {
    id: 'headache_sinusitis',
    question: '',
    diagnosis: 'Possible Sinusitis',
    selfCare: [
      'Try a 48-hour trial of cold medicine',
    ],
    seekHelp: [
      'Your symptoms are likely to be from a sinus infection, SINUSITIS',
      'If a 48-hour trial of cold medicine does not help, or if you have a persistent fever or severe pain, see your doctor promptly for testing and treatment',
    ],
    recommendProducts: ['cold medicine'],
    recommendProviders: true,
  },

  headache_tension_check: {
    id: 'headache_tension_check',
    question: 'Do you have tight, band-like pain around your temples that extends into your neck, or headaches after working long hours in one position or feeling stressed?',
    yesNext: 'headache_muscle_tension',
    noNext: 'headache_migraine_check',
  },

  headache_muscle_tension: {
    id: 'headache_muscle_tension',
    question: '',
    diagnosis: 'Muscle Tension Headache',
    selfCare: [
      'Relax',
      'Apply a warm compress to your head',
      'Analgesics can help the pain',
    ],
    seekHelp: [
      'MUSCLE TENSION is probably the cause of your headaches',
    ],
    recommendProducts: ['warm compress', 'analgesics'],
    recommendProviders: true,
  },

  headache_migraine_check: {
    id: 'headache_migraine_check',
    question: 'Do you have a severe, pounding, one-sided headache that started after you saw flashing lights or spots?',
    yesNext: 'headache_migraine',
    noNext: 'headache_eye_check',
  },

  headache_migraine: {
    id: 'headache_migraine',
    question: '',
    diagnosis: 'Possible Migraine',
    selfCare: [],
    seekHelp: [
      'These are symptoms of MIGRAINE headaches',
      'Often there is a family history of migraines',
      'Make an appointment to see your doctor',
      'A number of prescription medicines can be used to stop these headaches before or after they start',
    ],
    recommendProviders: true,
  },

  headache_eye_check: {
    id: 'headache_eye_check',
    question: 'Did your headaches start after you read or watched a video screen closely?',
    yesNext: 'headache_eye_problems',
    noNext: 'headache_hypoglycemia_check',
  },

  headache_eye_problems: {
    id: 'headache_eye_problems',
    question: '',
    diagnosis: 'Possible Eye Problems',
    selfCare: [],
    seekHelp: [
      'These headaches may be related to EYE PROBLEMS',
      'See an optometrist or ophthalmologist for an eye exam to see if you need glasses',
    ],
    recommendProviders: true,
  },

  headache_hypoglycemia_check: {
    id: 'headache_hypoglycemia_check',
    question: 'Do you have headaches, weaknesses, or shakiness, and have you missed a meal?',
    yesNext: 'headache_hypoglycemia',
    noNext: 'headache_withdrawal_check',
  },

  headache_hypoglycemia: {
    id: 'headache_hypoglycemia',
    question: '',
    diagnosis: 'Possible Hypoglycemia (Low Blood Sugar)',
    selfCare: [
      'Eat six small meals a day',
      'Avoid foods containing a lot of sugar',
    ],
    seekHelp: [
      'Your headaches may be from HYPOGLYCEMIA (low blood sugar)',
    ],
    recommendProviders: true,
  },

  headache_withdrawal_check: {
    id: 'headache_withdrawal_check',
    question: 'Are you currently using less caffeine, alcohol, or other drugs than before?',
    yesNext: 'headache_withdrawal',
    noNext: 'headache_lead_check',
  },

  headache_withdrawal: {
    id: 'headache_withdrawal',
    question: '',
    diagnosis: 'Withdrawal Headache',
    selfCare: [
      'Use simple analgesics for the discomfort',
      'The symptoms should fade',
      'Do not restart your habit',
    ],
    seekHelp: [
      'WITHDRAWAL headaches will usually last a few days',
    ],
    recommendProducts: ['analgesics'],
    recommendProviders: true,
  },

  headache_lead_check: {
    id: 'headache_lead_check',
    question: 'Do you have unexplained headaches, stomach pain, reduced working memory, or weakness, and exposure to old paint, batteries?',
    yesNext: 'headache_lead_poisoning',
    noNext: 'headache_doctor',
  },

  headache_lead_poisoning: {
    id: 'headache_lead_poisoning',
    question: '',
    diagnosis: 'Possible Lead Poisoning',
    selfCare: [],
    seekHelp: [
      'Lead poisoning may be responsible',
      'Seek medical evaluation as soon as possible for blood lead testing and exposure assessment',
    ],
    recommendProviders: true,
  },

  headache_doctor: {
    id: 'headache_doctor',
    question: '',
    diagnosis: 'Headache - Consult Healthcare Provider',
    selfCare: [
      'Monitor your symptoms',
      'Use over-the-counter pain relievers',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // FEVER GUIDE
  fever_start: {
    id: 'fever_start',
    question: 'Are you or the person a child with a fever?',
    yesNext: 'fever_child_temp_check',
    noNext: 'fever_adult_temp_check',
  },

  // ADULT FEVER PATH
  fever_adult_temp_check: {
    id: 'fever_adult_temp_check',
    question: 'Does your temperature stay between 97°F (36.1°C) and 102°F (38.9°C)?',
    yesNext: 'fever_low_adult',
    noNext: 'fever_medium_check',
  },

  fever_low_adult: {
    id: 'fever_low_adult',
    question: 'Do you have a dry itchy cough and sore throat with tiredness or headaches?',
    yesNext: 'fever_cold_flu',
    noNext: 'fever_gastro_check',
  },

  fever_cold_flu: {
    id: 'fever_cold_flu',
    question: '',
    diagnosis: 'Possible Cold or Flu',
    selfCare: [
      'Treat yourself with fever-reducing medicine',
      'Use decongestant and other symptom-relieving medicine',
    ],
    seekHelp: [
      'You probably have a mild viral illness, such as a COLD or FLU',
      'Consult your doctor if you are not better in 48 hours or if any of your symptoms become severe',
    ],
    recommendProducts: ['fever-reducing medicine', 'decongestant'],
    recommendProviders: true,
  },

  fever_gastro_check: {
    id: 'fever_gastro_check',
    question: 'Do you have body aches, chills, nausea, vomiting, stomach pain or loose watery stools?',
    yesNext: 'fever_gastroenteritis',
    noNext: 'fever_bronchitis_check',
  },

  fever_gastroenteritis: {
    id: 'fever_gastroenteritis',
    question: '',
    diagnosis: 'Possible Gastroenteritis',
    selfCare: [
      'Treat yourself with antidiarrheal, anti-cramping medicine',
      'Use fever-reducing medicine as described above',
    ],
    seekHelp: [
      'You may have GASTROENTERITIS',
      'Contact your doctor if the diarrhea becomes severe or bloody, or if the vomiting continues longer than 12 hours',
    ],
    recommendProducts: ['antidiarrheal medicine', 'anti-cramping medicine', 'fever-reducing medicine'],
    recommendProviders: true,
  },

  fever_bronchitis_check: {
    id: 'fever_bronchitis_check',
    question: 'Are you coughing up yellow, green or tan mucus?',
    yesNext: 'fever_bronchitis',
    noNext: 'fever_meningitis_adult_check',
  },

  fever_bronchitis: {
    id: 'fever_bronchitis',
    question: '',
    diagnosis: 'Possible Bronchitis or Pneumonia',
    selfCare: [
      'Try simple cold medicines',
    ],
    seekHelp: [
      'You probably have BRONCHITIS, but you may have PNEUMONIA',
      'If simple cold medicines do not help, see your doctor',
    ],
    recommendProducts: ['cold medicines'],
    recommendProviders: true,
  },

  fever_meningitis_adult_check: {
    id: 'fever_meningitis_adult_check',
    question: 'Do you have headache, stiff neck, vomiting and sleepiness, and do normal lights hurt your eyes?',
    yesNext: 'fever_meningitis_adult',
    noNext: 'fever_recurring_check',
  },

  fever_meningitis_adult: {
    id: 'fever_meningitis_adult',
    question: '',
    diagnosis: 'EMERGENCY: Possible Meningitis',
    selfCare: [],
    seekHelp: [
      'You may have MENINGITIS, an infection in the area around your brain',
      'EMERGENCY - See your doctor or go to the emergency room right away',
    ],
    recommendProviders: true,
  },

  fever_recurring_check: {
    id: 'fever_recurring_check',
    question: 'Do you have fevers that come and go, night sweats, or any swelling or lumps in your neck, armpits, or groin?',
    yesNext: 'fever_tb_aids',
    noNext: 'fever_mono_check',
  },

  fever_tb_aids: {
    id: 'fever_tb_aids',
    question: '',
    diagnosis: 'Possible Tuberculosis or AIDS',
    selfCare: [],
    seekHelp: [
      'TUBERCULOSIS and AIDS are possible diagnoses, and both are serious infections that need medical care',
      'Contact your doctor for an appointment',
    ],
    recommendProviders: true,
  },

  fever_mono_check: {
    id: 'fever_mono_check',
    question: 'Do your fevers come and go with tiredness and a sore throat for weeks?',
    yesNext: 'fever_mononucleosis',
    noNext: 'fever_medium_check',
  },

  fever_mononucleosis: {
    id: 'fever_mononucleosis',
    question: '',
    diagnosis: 'Possible Mononucleosis',
    selfCare: [],
    seekHelp: [
      'You may have a prolonged viral illness, such as MONONUCLEOSIS',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  fever_medium_check: {
    id: 'fever_medium_check',
    question: 'Does your temperature remain between 101°F (38.3°C) and 103°F (39.4°C) consistently?',
    yesNext: 'fever_medium_covid_check',
    noNext: 'fever_high_check',
  },

  fever_medium_covid_check: {
    id: 'fever_medium_covid_check',
    question: 'Do you have headaches, cough, sore throat, loss of smell or taste, weakness, or shortness of breath, or have recently traveled to another country or been in contact with a sick person?',
    yesNext: 'fever_covid',
    noNext: 'fever_strep_check',
  },

  fever_covid: {
    id: 'fever_covid',
    question: '',
    diagnosis: 'Possible COVID-19',
    selfCare: [
      'Isolate yourself',
      'Wear a mask',
    ],
    seekHelp: [
      'COVID-19 may be responsible',
      'Seek testing or medical advice',
    ],
    recommendProviders: true,
  },

  fever_strep_check: {
    id: 'fever_strep_check',
    question: 'Do you have sore throat and headache?',
    yesNext: 'fever_strep',
    noNext: 'fever_ebola_check',
  },

  fever_strep: {
    id: 'fever_strep',
    question: '',
    diagnosis: 'Possible Viral Illness or Strep Throat',
    selfCare: [
      'Treat yourself with cold and fever-reducing medicines',
    ],
    seekHelp: [
      'You may have a viral illness or STREP THROAT',
      'If you are no better in 48 hours, see your doctor for further tests',
    ],
    recommendProducts: ['cold medicine', 'fever-reducing medicine'],
    recommendProviders: true,
  },

  fever_ebola_check: {
    id: 'fever_ebola_check',
    question: 'Do you have vomiting, loose watery stools, severe weakness, or unexplained bleeding or have recently traveled to another country or been in contact with a sick person?',
    yesNext: 'fever_ebola',
    noNext: 'fever_appendicitis_check',
  },

  fever_ebola: {
    id: 'fever_ebola',
    question: '',
    diagnosis: 'EMERGENCY: Possible Ebola Virus Disease',
    selfCare: [
      'Isolate yourself immediately',
    ],
    seekHelp: [
      'Ebola Virus Disease may be responsible',
      'EMERGENCY - Seek immediate medical care',
    ],
    recommendProviders: true,
  },

  fever_appendicitis_check: {
    id: 'fever_appendicitis_check',
    question: 'Do you have any stomach pain, nausea, or vomiting?',
    yesNext: 'fever_appendicitis',
    noNext: 'fever_monkeypox_check',
  },

  fever_appendicitis: {
    id: 'fever_appendicitis',
    question: '',
    diagnosis: 'EMERGENCY: Possible Appendicitis or Severe Abdominal Problem',
    selfCare: [],
    seekHelp: [
      'You may have a severe medical problem, such as APPENDICITIS, DIVERTICULITIS, PANCREATITIS, HEPATITIS or COLITIS',
      'EMERGENCY - Seek the help of your doctor right away',
    ],
    recommendProviders: true,
  },

  fever_monkeypox_check: {
    id: 'fever_monkeypox_check',
    question: 'Do you have rashes that form bumps or blisters on face, hands, or genitals?',
    yesNext: 'fever_monkeypox',
    noNext: 'fever_cellulitis_check',
  },

  fever_monkeypox: {
    id: 'fever_monkeypox',
    question: '',
    diagnosis: 'Possible Monkeypox',
    selfCare: [
      'Avoid close contact with others',
    ],
    seekHelp: [
      'Monkeypox may be responsible',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  fever_cellulitis_check: {
    id: 'fever_cellulitis_check',
    question: 'Do you have red, sore wounds or a streak on your arm or leg?',
    yesNext: 'fever_cellulitis',
    noNext: 'fever_ear_check',
  },

  fever_cellulitis: {
    id: 'fever_cellulitis',
    question: '',
    diagnosis: 'Possible Cellulitis or Lymphangitis',
    selfCare: [
      'Apply heat to the area',
    ],
    seekHelp: [
      'You may have an infection of the skin or lymph system, such as CELLULITIS or LYMPHANGITIS',
      'If the infection continues to worsen, see your doctor without delay',
    ],
    recommendProviders: true,
  },

  fever_ear_check: {
    id: 'fever_ear_check',
    question: 'Does your ear hurt deep inside with or without pulling your earlobe?',
    yesNext: 'fever_ear_infection',
    noNext: 'fever_heat_exhaustion_check',
  },

  fever_ear_infection: {
    id: 'fever_ear_infection',
    question: '',
    diagnosis: "Possible Otitis Media or Swimmer's Ear",
    selfCare: [],
    seekHelp: [
      "You may have a middle ear infection (OTITIS MEDIA) or an outer ear infection (SWIMMER'S EAR or OTITIS EXTERNA)",
      'Both of these conditions could lead to more serious infections or problems',
      'Arrange an appointment with your doctor',
    ],
    recommendProviders: true,
  },

  fever_heat_exhaustion_check: {
    id: 'fever_heat_exhaustion_check',
    question: 'Have you been exposed to hot (high temperature) weather?',
    yesNext: 'fever_heat_exhaustion',
    noNext: 'fever_medication_check',
  },

  fever_heat_exhaustion: {
    id: 'fever_heat_exhaustion',
    question: '',
    diagnosis: 'Possible Heat Exhaustion',
    selfCare: [
      'Drink cool liquids',
      'Rest in a cool location',
      'Recheck your temperature often until it has returned to normal',
    ],
    seekHelp: [
      'You may have HEAT EXHAUSTION',
      'If your temperature climbs, have a friend take you to the emergency room',
    ],
    recommendProviders: true,
  },

  fever_medication_check: {
    id: 'fever_medication_check',
    question: 'Are you taking new medication?',
    yesNext: 'fever_medication',
    noNext: 'fever_high_check',
  },

  fever_medication: {
    id: 'fever_medication',
    question: '',
    diagnosis: 'Possible Medication Side Effect',
    selfCare: [],
    seekHelp: [
      'Your fever may be a side effect of your MEDICINE',
      'Call your doctor',
    ],
    recommendProviders: true,
  },

  fever_high_check: {
    id: 'fever_high_check',
    question: 'Does your temperature stay above 103°F (39.4°C)?',
    yesNext: 'fever_high_covid_check',
    noNext: 'fever_adult_doctor',
  },

  fever_high_covid_check: {
    id: 'fever_high_covid_check',
    question: 'Do you have headaches, cough, sore throat, loss of smell or taste, weakness, or shortness of breath, or have recently traveled to another country or been in contact with a sick person?',
    yesNext: 'fever_high_covid',
    noNext: 'fever_pneumonia_check',
  },

  fever_high_covid: {
    id: 'fever_high_covid',
    question: '',
    diagnosis: 'Possible COVID-19',
    selfCare: [
      'Isolate yourself',
      'Wear a mask',
    ],
    seekHelp: [
      'COVID-19 may be responsible',
      'Seek testing or medical advice',
    ],
    recommendProviders: true,
  },

  fever_pneumonia_check: {
    id: 'fever_pneumonia_check',
    question: 'Are you having a shortness of breath or coughing up mucus?',
    yesNext: 'fever_pneumonia',
    noNext: 'fever_high_ebola_check',
  },

  fever_pneumonia: {
    id: 'fever_pneumonia',
    question: '',
    diagnosis: 'Possible Pneumonia or Pulmonary Embolus',
    selfCare: [],
    seekHelp: [
      'You may have PNEUMONIA or PULMONARY EMBOLUS',
      'Call your doctor',
      'Pulmonary embolus is a medical emergency',
    ],
    recommendProviders: true,
  },

  fever_high_ebola_check: {
    id: 'fever_high_ebola_check',
    question: 'Do you have vomiting, loose watery stools, severe weakness, or unexplained bleeding or have recently traveled to another country or been in contact with a sick person?',
    yesNext: 'fever_high_ebola',
    noNext: 'fever_high_monkeypox_check',
  },

  fever_high_ebola: {
    id: 'fever_high_ebola',
    question: '',
    diagnosis: 'EMERGENCY: Possible Ebola Virus Disease',
    selfCare: [
      'Isolate yourself immediately',
    ],
    seekHelp: [
      'Ebola Virus Disease may be responsible',
      'EMERGENCY - Seek immediate medical care',
    ],
    recommendProviders: true,
  },

  fever_high_monkeypox_check: {
    id: 'fever_high_monkeypox_check',
    question: 'Do you have rashes that form bumps or blisters on face, hands, or genitals?',
    yesNext: 'fever_high_monkeypox',
    noNext: 'fever_kidney_check',
  },

  fever_high_monkeypox: {
    id: 'fever_high_monkeypox',
    question: '',
    diagnosis: 'Possible Monkeypox',
    selfCare: [
      'Avoid close contact with others',
    ],
    seekHelp: [
      'Monkeypox may be responsible',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  fever_kidney_check: {
    id: 'fever_kidney_check',
    question: 'Do you have pain in your back or feel pain or burning sensation when you pass urine?',
    yesNext: 'fever_pyelonephritis',
    noNext: 'fever_high_meningitis_check',
  },

  fever_pyelonephritis: {
    id: 'fever_pyelonephritis',
    question: '',
    diagnosis: 'Possible Kidney Infection (Pyelonephritis)',
    selfCare: [],
    seekHelp: [
      'You may have a kidney infection, PYELONEPHRITIS',
      'Call your doctor',
    ],
    recommendProviders: true,
  },

  fever_high_meningitis_check: {
    id: 'fever_high_meningitis_check',
    question: 'Do you have headache, stiff neck or vomiting, or do normal light hurt your eyes?',
    yesNext: 'fever_high_meningitis',
    noNext: 'fever_heat_stroke_check',
  },

  fever_high_meningitis: {
    id: 'fever_high_meningitis',
    question: '',
    diagnosis: 'EMERGENCY: Possible Meningitis',
    selfCare: [],
    seekHelp: [
      'You may have a serious infection around the brain called MENINGITIS',
      'EMERGENCY - Contact your doctor right away or go to the emergency room',
    ],
    recommendProviders: true,
  },

  fever_heat_stroke_check: {
    id: 'fever_heat_stroke_check',
    question: 'Have you been in hot weather and feel hot, confused but not sweating?',
    yesNext: 'fever_heat_stroke',
    noNext: 'fever_adult_doctor',
  },

  fever_heat_stroke: {
    id: 'fever_heat_stroke',
    question: '',
    diagnosis: 'EMERGENCY: Possible Heat Stroke',
    selfCare: [],
    seekHelp: [
      'You may have HEAT STROKE',
      'EMERGENCY - Someone should take you to the nearest emergency room while attempting to keep you cool',
    ],
    recommendProviders: true,
  },

  fever_adult_doctor: {
    id: 'fever_adult_doctor',
    question: '',
    diagnosis: 'Fever - Consult Healthcare Provider',
    selfCare: [
      'Monitor your temperature',
      'Stay hydrated',
      'Use fever-reducing medicines',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'If you think the problem is serious, call right away',
    ],
    recommendProviders: true,
  },

  // CHILD FEVER PATH
  fever_child_temp_check: {
    id: 'fever_child_temp_check',
    question: 'Does the child have a temperature of 101°F (38.3°C) or higher?',
    yesNext: 'fever_child_high_check',
    noNext: 'fever_child_low_check',
  },

  fever_child_high_check: {
    id: 'fever_child_high_check',
    question: 'Does the child have a temperature of 102°F (38.9°C) or higher that does not reduce when the child takes fever medication?',
    yesNext: 'fever_child_cough_check',
    noNext: 'fever_child_low_check',
  },

  fever_child_cough_check: {
    id: 'fever_child_cough_check',
    question: 'Does the child cough up mucus and have fast breathing with a tight, wheezy sound?',
    yesNext: 'fever_child_pneumonia',
    noNext: 'fever_child_doctor_high',
  },

  fever_child_pneumonia: {
    id: 'fever_child_pneumonia',
    question: '',
    diagnosis: 'Possible Pneumonia or Bronchiolitis',
    selfCare: [],
    seekHelp: [
      'Your child may have PNEUMONIA or BRONCHIOLITIS',
      'Occasionally a higher fever will accompany BRONCHITIS',
      'Your child should be seen right away by your doctor',
    ],
    recommendProviders: true,
  },

  fever_child_doctor_high: {
    id: 'fever_child_doctor_high',
    question: '',
    diagnosis: 'High Fever in Child',
    selfCare: [],
    seekHelp: [
      'Contact your doctor',
      'Child has high fever that needs evaluation',
    ],
    recommendProviders: true,
  },

  fever_child_low_check: {
    id: 'fever_child_low_check',
    question: 'Does the child have a temperature of 101°F (38.3°C), a runny nose, and appear tired or irritable?',
    yesNext: 'fever_child_viral',
    noNext: 'fever_child_croup_check',
  },

  fever_child_viral: {
    id: 'fever_child_viral',
    question: '',
    diagnosis: 'Possible Viral Infection, Cold or Flu',
    selfCare: [
      'Treat with nonaspirin fever-reducing and cold medicine',
    ],
    seekHelp: [
      'The child may have a simple VIRAL INFECTION, a COLD or FLU',
      'If there is no improvement in two to three days, if the child is complaining of ear or throat pain, or if the temperature continues to climb, see your doctor',
    ],
    recommendProducts: ['nonaspirin fever reducer', 'cold medicine'],
    recommendProviders: true,
  },

  fever_child_croup_check: {
    id: 'fever_child_croup_check',
    question: 'Does the child have a temperature of 101°F (38.3°C) and a cough that sounds like barking?',
    yesNext: 'fever_child_croup',
    noNext: 'fever_child_gastro_check',
  },

  fever_child_croup: {
    id: 'fever_child_croup',
    question: '',
    diagnosis: 'Possible Croup or Epiglottitis',
    selfCare: [],
    seekHelp: [
      'These are symptoms of CROUP or EPIGLOTTITIS (swelling of the airway)',
      'Call your doctor right away',
      'Both of these conditions can be life-threatening',
    ],
    recommendProviders: true,
  },

  fever_child_gastro_check: {
    id: 'fever_child_gastro_check',
    question: 'Does the child have a temperature of 101°F (38.3°C), loose watery stools, nausea or vomiting?',
    yesNext: 'fever_child_gastroenteritis',
    noNext: 'fever_child_ear_check',
  },

  fever_child_gastroenteritis: {
    id: 'fever_child_gastroenteritis',
    question: '',
    diagnosis: 'Possible Viral Gastroenteritis',
    selfCare: [
      'Use nonaspirin fever-reducing medicines',
      'Give oral rehydration therapy to prevent dehydration',
    ],
    seekHelp: [
      'The likely source of these symptoms is VIRAL GASTROENTERITIS',
      'High fevers, diarrhea and vomiting can quickly lead to dehydration',
      'If the illness is severe, contact your doctor',
    ],
    recommendProducts: ['nonaspirin fever reducer', 'oral rehydration solution'],
    recommendProviders: true,
  },

  fever_child_ear_check: {
    id: 'fever_child_ear_check',
    question: 'Is the child irritable and pulling the ear?',
    yesNext: 'fever_child_otitis',
    noNext: 'fever_child_stomach_check',
  },

  fever_child_otitis: {
    id: 'fever_child_otitis',
    question: '',
    diagnosis: 'Possible Otitis Media or Teething Pain',
    selfCare: [],
    seekHelp: [
      'Ear pain may be from a middle ear infection or OTITIS MEDIA',
      'In younger children, it may be from TEETHING PAIN radiating to the ear',
      'Have your child seen promptly by your doctor for an exam, testing and treatment',
    ],
    recommendProviders: true,
  },

  fever_child_stomach_check: {
    id: 'fever_child_stomach_check',
    question: 'Does the child complain of pain in the stomach or nausea, or has vomiting occurred?',
    yesNext: 'fever_child_appendicitis',
    noNext: 'fever_child_wound_check',
  },

  fever_child_appendicitis: {
    id: 'fever_child_appendicitis',
    question: '',
    diagnosis: 'Possible Appendicitis',
    selfCare: [],
    seekHelp: [
      'Pain in the mid-abdomen that moves to the right lower area, along with fever and vomiting, are the signs of APPENDICITIS',
      'Contact your doctor immediately',
    ],
    recommendProviders: true,
  },

  fever_child_wound_check: {
    id: 'fever_child_wound_check',
    question: 'Does the child have a red, swollen and tender cut or wound?',
    yesNext: 'fever_child_cellulitis',
    noNext: 'fever_child_strep_check',
  },

  fever_child_cellulitis: {
    id: 'fever_child_cellulitis',
    question: '',
    diagnosis: 'Possible Cellulitis',
    selfCare: [],
    seekHelp: [
      'He or she may have an infection of the skin called CELLULITIS',
      'See your doctor promptly',
    ],
    recommendProviders: true,
  },

  fever_child_strep_check: {
    id: 'fever_child_strep_check',
    question: 'Does the child have a temperature of 101°F (38.3°C) and sore throat?',
    yesNext: 'fever_child_strep',
    noNext: 'fever_child_pneumonia_check',
  },

  fever_child_strep: {
    id: 'fever_child_strep',
    question: '',
    diagnosis: 'Possible Strep Throat or Viral Pharyngitis',
    selfCare: [
      'Treat with nonaspirin fever-reducing medicine',
    ],
    seekHelp: [
      'The child may have STREP THROAT or VIRAL PHARYNGITIS',
      'Contact your doctor',
    ],
    recommendProducts: ['nonaspirin fever reducer'],
    recommendProviders: true,
  },

  fever_child_pneumonia_check: {
    id: 'fever_child_pneumonia_check',
    question: 'Does the child cough up mucus and have fast breathing with a tight, wheezy sound?',
    yesNext: 'fever_child_pneumonia_bronchiolitis',
    noNext: 'fever_child_meningitis_check',
  },

  fever_child_pneumonia_bronchiolitis: {
    id: 'fever_child_pneumonia_bronchiolitis',
    question: '',
    diagnosis: 'Possible Pneumonia or Bronchiolitis',
    selfCare: [],
    seekHelp: [
      'Your child may have PNEUMONIA or BRONCHIOLITIS',
      'Occasionally a higher fever will accompany BRONCHITIS',
      'Your child should be seen right away by your doctor',
    ],
    recommendProviders: true,
  },

  fever_child_meningitis_check: {
    id: 'fever_child_meningitis_check',
    question: 'Is the child very ill, vomiting, and complaining of a headache and a stiff neck?',
    yesNext: 'fever_child_meningitis',
    noNext: 'fever_child_chickenpox_check',
  },

  fever_child_meningitis: {
    id: 'fever_child_meningitis',
    question: '',
    diagnosis: 'Possible Meningitis',
    selfCare: [],
    seekHelp: [
      'This may represent MENINGITIS, a serious infection of the spinal canal and the brain',
      'See your doctor right away',
    ],
    recommendProviders: true,
  },

  fever_child_chickenpox_check: {
    id: 'fever_child_chickenpox_check',
    question: 'Does the child have blisters scattered on the face, back, chest and stomach?',
    yesNext: 'fever_child_chickenpox',
    noNext: 'fever_child_fifth_disease_check',
  },

  fever_child_chickenpox: {
    id: 'fever_child_chickenpox',
    question: '',
    diagnosis: 'Possible Chickenpox',
    selfCare: [],
    seekHelp: [
      'This may be from CHICKENPOX, an extremely contagious viral illness',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  fever_child_fifth_disease_check: {
    id: 'fever_child_fifth_disease_check',
    question: 'Does the child have a temperature above 103°F (39.4°C) and develop a red rash on the face 4–5 days later?',
    yesNext: 'fever_child_fifth_disease',
    noNext: 'fever_child_measles_check',
  },

  fever_child_fifth_disease: {
    id: 'fever_child_fifth_disease',
    question: '',
    diagnosis: 'Possible Fifth Disease',
    selfCare: [
      'Treat with nonaspirin fever-reducing and cold medicine, if needed',
    ],
    seekHelp: [
      'This may be from a viral illness known as FIFTH DISEASE',
      'Call your doctor',
    ],
    recommendProducts: ['nonaspirin fever reducer', 'cold medicine'],
    recommendProviders: true,
  },

  fever_child_measles_check: {
    id: 'fever_child_measles_check',
    question: 'Does the child have a fever, sore throat, and a red, bumpy rash that starts on the face and spreads downward?',
    yesNext: 'fever_child_measles_scarlet',
    noNext: 'fever_child_mumps_check',
  },

  fever_child_measles_scarlet: {
    id: 'fever_child_measles_scarlet',
    question: '',
    diagnosis: 'Possible Measles or Scarlet Fever',
    selfCare: [],
    seekHelp: [
      'Slightly larger bumps may be from MEASLES',
      'Small, "sandpaper" bumps may be from SCARLET FEVER, a strep infection in the blood',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  fever_child_mumps_check: {
    id: 'fever_child_mumps_check',
    question: 'Does the child have swelling on one or both sides of the jaw?',
    yesNext: 'fever_child_mumps',
    noNext: 'fever_child_simple_viral_check',
  },

  fever_child_mumps: {
    id: 'fever_child_mumps',
    question: '',
    diagnosis: 'Possible Mumps',
    selfCare: [],
    seekHelp: [
      'This fever and swelling may be from the MUMPS',
      'Call your doctor',
    ],
    recommendProviders: true,
  },

  fever_child_simple_viral_check: {
    id: 'fever_child_simple_viral_check',
    question: 'Does the child have a temperature of 102°F (38.9°C), a runny nose or loose watery stools?',
    yesNext: 'fever_child_simple_viral',
    noNext: 'fever_child_pyelonephritis_check',
  },

  fever_child_simple_viral: {
    id: 'fever_child_simple_viral',
    question: '',
    diagnosis: 'Possible Simple Viral Infection',
    selfCare: [],
    seekHelp: [
      'These may be from a simple VIRAL INFECTION, even with the high fever',
      'Call your doctor, who can rule out other, more serious infections',
    ],
    recommendProviders: true,
  },

  fever_child_pyelonephritis_check: {
    id: 'fever_child_pyelonephritis_check',
    question: 'Does the child complain of back pain or pain when passing urine?',
    yesNext: 'fever_child_pyelonephritis',
    noNext: 'fever_child_doctor',
  },

  fever_child_pyelonephritis: {
    id: 'fever_child_pyelonephritis',
    question: '',
    diagnosis: 'Possible Kidney Infection (Pyelonephritis)',
    selfCare: [],
    seekHelp: [
      'This may be a kidney infection, PYELONEPHRITIS',
      'Call your doctor',
    ],
    recommendProviders: true,
  },

  fever_child_doctor: {
    id: 'fever_child_doctor',
    question: '',
    diagnosis: 'Child Fever - Consult Healthcare Provider',
    selfCare: [
      'Monitor child temperature',
      'Keep child hydrated',
      'Use appropriate fever reducers',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // COLD AND FLU GUIDE
  cold_flu_start: {
    id: 'cold_flu_start',
    question: 'Do you have a fever?',
    yesNext: 'cold_flu_fever_sore_throat',
    noNext: 'cold_flu_itching_check',
  },

  cold_flu_fever_sore_throat: {
    id: 'cold_flu_fever_sore_throat',
    question: 'Do you have a headache and sore throat without nasal drainage?',
    yesNext: 'cold_flu_strep',
    noNext: 'cold_flu_body_aches_check',
  },

  cold_flu_strep: {
    id: 'cold_flu_strep',
    question: '',
    diagnosis: 'Possible Strep Throat',
    selfCare: [],
    seekHelp: [
      'You may have STREP THROAT',
      'See your doctor if the sore throat or fever lasts longer than 48 hours',
    ],
    recommendProviders: true,
  },

  cold_flu_body_aches_check: {
    id: 'cold_flu_body_aches_check',
    question: 'Do you have body aches, chills, sore throat, runny nose and cough?',
    yesNext: 'cold_flu_influenza',
    noNext: 'cold_flu_gastro_check',
  },

  cold_flu_influenza: {
    id: 'cold_flu_influenza',
    question: '',
    diagnosis: 'Possible Influenza (Flu)',
    selfCare: [
      'Prevent the flu with a flu shot in October each year',
    ],
    seekHelp: [
      'You may have the FLU',
      'Your doctor may suggest amantadine, a prescription medicine, that may shorten the course of the flu',
    ],
    recommendProviders: true,
  },

  cold_flu_gastro_check: {
    id: 'cold_flu_gastro_check',
    question: 'Do you have body aches, sore throat, nausea, or vomiting and loose watery stools?',
    yesNext: 'cold_flu_gastroenteritis',
    noNext: 'cold_flu_itching_check',
  },

  cold_flu_gastroenteritis: {
    id: 'cold_flu_gastroenteritis',
    question: '',
    diagnosis: 'Possible Gastroenteritis (Stomach Flu)',
    selfCare: [
      'Treat symptoms with cold medicine for the drainage',
      'Use antidiarrheal medicine for the cramps and diarrhea',
      'Use fever-reducing medicine, if needed',
    ],
    seekHelp: [
      'You probably have GASTROENTERITIS (stomach flu)',
    ],
    recommendProducts: ['cold medicine', 'antidiarrheal medicine', 'fever-reducing medicine'],
    recommendProviders: true,
  },

  cold_flu_itching_check: {
    id: 'cold_flu_itching_check',
    question: 'Do you have itching in your eyes or nose, sneezing and a runny nose?',
    yesNext: 'cold_flu_allergies',
    noNext: 'cold_flu_common_cold_check',
  },

  cold_flu_allergies: {
    id: 'cold_flu_allergies',
    question: '',
    diagnosis: 'Possible Allergies',
    selfCare: [
      'Treat yourself with antihistamine medicine from your pharmacy',
    ],
    seekHelp: [
      'You may have ALLERGIES',
      'If symptoms persist or worsen, contact your doctor',
    ],
    recommendProducts: ['antihistamine'],
    recommendProviders: true,
  },

  cold_flu_common_cold_check: {
    id: 'cold_flu_common_cold_check',
    question: 'Do you have a sore throat, runny nose, headache, and tiredness?',
    yesNext: 'cold_flu_common_cold',
    noNext: 'cold_flu_mucus_check',
  },

  cold_flu_common_cold: {
    id: 'cold_flu_common_cold',
    question: '',
    diagnosis: 'Common Cold',
    selfCare: [
      'Treat yourself with cold medicine for the specific symptoms you are having',
    ],
    seekHelp: [
      'You probably have a COLD',
    ],
    recommendProducts: ['cold medicine'],
    recommendProviders: true,
  },

  cold_flu_mucus_check: {
    id: 'cold_flu_mucus_check',
    question: 'Do you have nasal discharge or a cough that brings up thick yellow, green, or tan mucus?',
    yesNext: 'cold_flu_bronchitis',
    noNext: 'cold_flu_covid_check',
  },

  cold_flu_bronchitis: {
    id: 'cold_flu_bronchitis',
    question: '',
    diagnosis: 'Possible Bronchitis or Sinusitis',
    selfCare: [],
    seekHelp: [
      'You may be developing BRONCHITIS or SINUSITIS',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  cold_flu_covid_check: {
    id: 'cold_flu_covid_check',
    question: 'Do you have headaches, cough, sore throat, loss of smell or taste, weakness, or shortness of breath, or have recently traveled to another country or been in contact with a sick person?',
    yesNext: 'cold_flu_covid',
    noNext: 'cold_flu_doctor',
  },

  cold_flu_covid: {
    id: 'cold_flu_covid',
    question: '',
    diagnosis: 'Possible COVID-19',
    selfCare: [
      'Isolate yourself',
      'Wear a mask',
    ],
    seekHelp: [
      'COVID-19 may be responsible',
      'Seek testing or medical advice',
    ],
    recommendProviders: true,
  },

  cold_flu_doctor: {
    id: 'cold_flu_doctor',
    question: '',
    diagnosis: 'Cold/Flu Symptoms - Consult Healthcare Provider',
    selfCare: [
      'Monitor your symptoms',
      'Stay hydrated',
      'Rest',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // SKIN RASHES AND OTHER CHANGES GUIDE - This is a very long flow with 48 questions
  // I'll implement the complete flow as specified in your guide
  skin_rash_start: {
    id: 'skin_rash_start',
    question: 'Do you have pus-filled pimples, red bumps, sore on your face, chest or back?',
    yesNext: 'skin_acne',
    noNext: 'skin_rosacea_check',
  },

  skin_acne: {
    id: 'skin_acne',
    question: '',
    diagnosis: 'Possible Acne',
    selfCare: [
      'Wash face with mild soap regularly',
      'Try over-the-counter acne treatments, such as benzoyl peroxide',
    ],
    seekHelp: [
      'This sounds like ACNE, a common skin problem that often begins in adolescence',
      'See your doctor if over-the-counter acne treatments do not help',
      'Sometimes prescription medicines, such as an antibiotic, may be prescribed',
    ],
    recommendProducts: ['benzoyl peroxide', 'mild soap'],
    recommendProviders: true,
  },

  skin_rosacea_check: {
    id: 'skin_rosacea_check',
    question: 'Do you have spots or rash on your face with redness around your nose?',
    yesNext: 'skin_rosacea',
    noNext: 'skin_boil_check',
  },

  skin_rosacea: {
    id: 'skin_rosacea',
    question: '',
    diagnosis: 'Possible Rosacea',
    selfCare: [
      'Treatment is not usually needed',
    ],
    seekHelp: [
      'This may be ROSACEA, or adult acne',
      'Antibiotics may be useful for moderate to severe symptoms',
    ],
    recommendProviders: true,
  },

  skin_boil_check: {
    id: 'skin_boil_check',
    question: 'Do you have a painful red swelling on your skin?',
    yesNext: 'skin_boil',
    noNext: 'skin_folliculitis_check',
  },

  skin_boil: {
    id: 'skin_boil',
    question: '',
    diagnosis: 'Possible Boil or Carbuncle',
    selfCare: [
      'Use warm compresses',
    ],
    seekHelp: [
      'This could be a BOIL',
      'A cluster of boils is called a CARBUNCLE',
      'These occur due to infection',
      'Call your doctor if the boils do not come to a head, open and drain, or if the redness spreads',
    ],
    recommendProviders: true,
  },

  skin_folliculitis_check: {
    id: 'skin_folliculitis_check',
    question: 'Do you have small boil-like infections around a hair shaft or oil gland?',
    yesNext: 'skin_folliculitis',
    noNext: 'skin_cellulitis_check',
  },

  skin_folliculitis: {
    id: 'skin_folliculitis',
    question: '',
    diagnosis: 'Possible Folliculitis',
    selfCare: [
      'Clean the area',
      'Use antibiotic ointments if needed',
    ],
    seekHelp: [
      'This could be FOLLICULITIS, an infection of the hair follicle',
      'Most of these will heal on their own',
      'See your doctor if the condition does not improve or if the area becomes red or swollen',
    ],
    recommendProducts: ['antibiotic ointment'],
    recommendProviders: true,
  },

  skin_cellulitis_check: {
    id: 'skin_cellulitis_check',
    question: 'Do you have red, tender, swollen areas of skin, perhaps near a cut or scrape?',
    yesNext: 'skin_cellulitis',
    noNext: 'skin_insect_bites_check',
  },

  skin_cellulitis: {
    id: 'skin_cellulitis',
    question: '',
    diagnosis: 'Possible Cellulitis',
    selfCare: [
      'Clean the area carefully with soap and water',
      'Apply an antibiotic ointment',
    ],
    seekHelp: [
      'This could be CELLULITIS, an infection of the skin',
      'Call your doctor if redness and pain increase',
    ],
    recommendProducts: ['soap', 'antibiotic ointment'],
    recommendProviders: true,
  },

  skin_insect_bites_check: {
    id: 'skin_insect_bites_check',
    question: 'Do you have red and itchy bumps scattered randomly on your skin?',
    yesNext: 'skin_insect_bites',
    noNext: 'skin_drug_reaction_check',
  },

  skin_insect_bites: {
    id: 'skin_insect_bites',
    question: '',
    diagnosis: 'Possible Insect Bites',
    selfCare: [
      'Use hydrocortisone cream',
      'Take antihistamine',
      'Apply ice to relieve itching',
    ],
    seekHelp: [
      'These could be INSECT BITES',
      'These are not usually harmful',
    ],
    recommendProducts: ['hydrocortisone cream', 'antihistamine', 'ice'],
    recommendProviders: true,
  },

  skin_drug_reaction_check: {
    id: 'skin_drug_reaction_check',
    question: 'Do you have irregular, raised or flat red sores that appeared after you took a medication?',
    yesNext: 'skin_drug_reaction',
    noNext: 'skin_hives_check',
  },

  skin_drug_reaction: {
    id: 'skin_drug_reaction',
    question: '',
    diagnosis: 'Possible Allergic Reaction to Medicine',
    selfCare: [
      'Try an antihistamine for the itching and rash',
    ],
    seekHelp: [
      'This could be an ALLERGIC REACTION to the medicine',
      'Call your doctor',
    ],
    recommendProducts: ['antihistamine'],
    recommendProviders: true,
  },

  skin_hives_check: {
    id: 'skin_hives_check',
    question: 'Do you have bumps that appear anywhere on your face or body?',
    yesNext: 'skin_hives',
    noNext: 'skin_seborrhea_check',
  },

  skin_hives: {
    id: 'skin_hives',
    question: '',
    diagnosis: 'Possible Hives',
    selfCare: [
      'Use an antihistamine and cool compresses for itching',
    ],
    seekHelp: [
      'These could be HIVES, a skin reaction to an allergen, medicine or infection',
      'They can also appear in some people who are very nervous',
      'If the hives do not go away on their own or are accompanied by other symptoms, such as swelling around the lips or trouble breathing, see your doctor or go to the emergency room right away',
    ],
    recommendProducts: ['antihistamine', 'cool compresses'],
    recommendProviders: true,
  },

  skin_seborrhea_check: {
    id: 'skin_seborrhea_check',
    question: 'Do you have flaky and oily rash near your nose, eyebrows, or along the scalp line?',
    yesNext: 'skin_adult_check',
    noNext: 'skin_contact_dermatitis_check',
  },

  skin_adult_check: {
    id: 'skin_adult_check',
    question: 'Are you an adult?',
    yesNext: 'skin_seborrhea',
    noNext: 'skin_cradle_cap_check',
  },

  skin_seborrhea: {
    id: 'skin_seborrhea',
    question: '',
    diagnosis: 'Possible Seborrhea',
    selfCare: [
      'Try using hydrocortisone cream or selenium sulfide shampoo on the sore areas',
    ],
    seekHelp: [
      'This could be a sign of SEBORRHEA, a condition where the sebaceous glands overproduce',
      'See your doctor if they continue or spread',
    ],
    recommendProducts: ['hydrocortisone cream', 'selenium sulfide shampoo'],
    recommendProviders: true,
  },

  skin_cradle_cap_check: {
    id: 'skin_cradle_cap_check',
    question: 'Are you a child with dry, flaky skin covering your scalp?',
    yesNext: 'skin_cradle_cap',
    noNext: 'skin_contact_dermatitis_check',
  },

  skin_cradle_cap: {
    id: 'skin_cradle_cap',
    question: '',
    diagnosis: 'Possible Cradle Cap',
    selfCare: [
      'Try gently scrubbing the scales to remove them',
      'Hydrocortisone cream may also help',
    ],
    seekHelp: [
      'This could be CRADLE CAP, a form of seborrhea in infants',
      'See your doctor if the rash continues or if the hair does not grow in that area',
    ],
    recommendProducts: ['hydrocortisone cream'],
    recommendProviders: true,
  },

  skin_contact_dermatitis_check: {
    id: 'skin_contact_dermatitis_check',
    question: 'Do you have red and flaky rash that started after a clothing, jewelry or perfume touched your skin?',
    yesNext: 'skin_irritant_contact_dermatitis',
    noNext: 'skin_allergic_contact_check',
  },

  skin_irritant_contact_dermatitis: {
    id: 'skin_irritant_contact_dermatitis',
    question: '',
    diagnosis: 'Possible Irritant Contact Dermatitis',
    selfCare: [
      'Avoid the offending agent',
      'Treat the area with hydrocortisone cream or other soothing lotions',
    ],
    seekHelp: [
      'This could be IRRITANT CONTACT DERMATITIS',
      'It is caused by a reaction to detergents, perfumes and other substances',
    ],
    recommendProducts: ['hydrocortisone cream', 'soothing lotion'],
    recommendProviders: true,
  },

  skin_allergic_contact_check: {
    id: 'skin_allergic_contact_check',
    question: 'Do you have red and itchy rash that form blisters?',
    yesNext: 'skin_allergic_contact_dermatitis',
    noNext: 'skin_hidradenitis_check',
  },

  skin_allergic_contact_dermatitis: {
    id: 'skin_allergic_contact_dermatitis',
    question: '',
    diagnosis: 'Possible Allergic Contact Dermatitis',
    selfCare: [
      'Use anti-itching lotions and sprays',
      'Apply ice to the affected area',
      'Take an oral antihistamine',
    ],
    seekHelp: [
      'This could be ALLERGIC CONTACT DERMATITIS, caused by, for example, poison ivy, poison oak or poison sumac',
      'If the discomfort is great, call your doctor',
    ],
    recommendProducts: ['anti-itching lotion', 'ice', 'oral antihistamine'],
    recommendProviders: true,
  },

  skin_hidradenitis_check: {
    id: 'skin_hidradenitis_check',
    question: 'Do you have red, swollen, tender bumps in your armpits or other areas with hair?',
    yesNext: 'skin_hidradenitis',
    noNext: 'skin_purpura_check',
  },

  skin_hidradenitis: {
    id: 'skin_hidradenitis',
    question: '',
    diagnosis: 'Possible Hidradenitis Suppurativa',
    selfCare: [
      'Avoid anti-perspirants and deodorants',
    ],
    seekHelp: [
      'This could be HIDRADENITIS SUPPURATIVA, inflammation of the sweat glands',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  skin_purpura_check: {
    id: 'skin_purpura_check',
    question: 'Do you have rashes that appear as tiny red dots or larger bruise-like marks?',
    yesNext: 'skin_purpura',
    noNext: 'skin_pityriasis_check',
  },

  skin_purpura: {
    id: 'skin_purpura',
    question: '',
    diagnosis: 'Possible Allergic Purpura',
    selfCare: [],
    seekHelp: [
      'This could be ALLERGIC PURPURA, a serious allergic reaction to a medicine or antibiotic',
      'Bleeding is possible',
      'See your doctor right away',
    ],
    recommendProviders: true,
  },

  skin_pityriasis_check: {
    id: 'skin_pityriasis_check',
    question: 'Do you have rash that started as a light brown, slightly itchy patch and then spread within days into many smaller patches across your chest and stomach?',
    yesNext: 'skin_pityriasis',
    noNext: 'skin_dermatitis_herpetiformis_check',
  },

  skin_pityriasis: {
    id: 'skin_pityriasis',
    question: '',
    diagnosis: 'Possible Pityriasis Rosea',
    selfCare: [],
    seekHelp: [
      'This may be PITYRIASIS ROSEA',
      'The causes are not known',
      'Check with your doctor',
      'The rash will probably go away in a few weeks',
      'Pityriasis rosea does not usually respond to treatment',
    ],
    recommendProviders: true,
  },

  skin_dermatitis_herpetiformis_check: {
    id: 'skin_dermatitis_herpetiformis_check',
    question: 'Do you have red and very itchy rash on your arms and upper back?',
    yesNext: 'skin_dermatitis_herpetiformis',
    noNext: 'skin_erythema_nodosum_check',
  },

  skin_dermatitis_herpetiformis: {
    id: 'skin_dermatitis_herpetiformis',
    question: '',
    diagnosis: 'Possible Dermatitis Herpetiformis',
    selfCare: [],
    seekHelp: [
      'This may be DERMATITIS HERPETIFORMIS, a rash with no known cause',
      'See your doctor',
      'Medicines can help control symptoms',
    ],
    recommendProviders: true,
  },

  skin_erythema_nodosum_check: {
    id: 'skin_erythema_nodosum_check',
    question: 'Do you have large, red, tender, and bruise-like bumps?',
    yesNext: 'skin_erythema_nodosum',
    noNext: 'skin_psoriasis_check',
  },

  skin_erythema_nodosum: {
    id: 'skin_erythema_nodosum',
    question: '',
    diagnosis: 'Possible Erythema Nodosum',
    selfCare: [],
    seekHelp: [
      'This could be ERYTHEMA NODOSUM',
      'This does not usually turn into anything serious, but consult your doctor to check for other diseases or causes of your symptoms',
    ],
    recommendProviders: true,
  },

  skin_psoriasis_check: {
    id: 'skin_psoriasis_check',
    question: 'Do you have white and flaky rash over a red, irritated area of your skin?',
    yesNext: 'skin_psoriasis',
    noNext: 'skin_erythema_multiforme_check',
  },

  skin_psoriasis: {
    id: 'skin_psoriasis',
    question: '',
    diagnosis: 'Possible Psoriasis',
    selfCare: [
      'Some small amounts of sun exposure may be helpful',
    ],
    seekHelp: [
      'This could be PSORIASIS',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  skin_erythema_multiforme_check: {
    id: 'skin_erythema_multiforme_check',
    question: 'Do you have red and patchy rash with target-shaped (bullseye) sores or raised, swollen bumps?',
    yesNext: 'skin_erythema_multiforme',
    noNext: 'skin_measles_check',
  },

  skin_erythema_multiforme: {
    id: 'skin_erythema_multiforme',
    question: '',
    diagnosis: 'Possible Erythema Multiforme',
    selfCare: [],
    seekHelp: [
      'This could be ERYTHEMA MULTIFORME, a common rash caused by strep throat, viral infections and reactions to medicines',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  skin_measles_check: {
    id: 'skin_measles_check',
    question: 'Do you have rash that started as raised red spots on your forehead and face, then spread to your neck and body along with fever and sore throat?',
    yesNext: 'skin_measles',
    noNext: 'skin_chickenpox_check',
  },

  skin_measles: {
    id: 'skin_measles',
    question: '',
    diagnosis: 'Possible Measles',
    selfCare: [],
    seekHelp: [
      'This could be MEASLES, a virus that often affects children',
      'See your doctor',
      'Make sure your child gets an MMR immunization to help prevent this disease',
      'Be sure to keep the affected person away from pregnant women, as measles can lead to birth defects',
    ],
    recommendProviders: true,
  },

  skin_chickenpox_check: {
    id: 'skin_chickenpox_check',
    question: 'Do you have blisters on your face, chest, and back that spread downward, along with fever, aches, tiredness, sore throat and cough?',
    yesNext: 'skin_chickenpox',
    noNext: 'skin_shingles_check',
  },

  skin_chickenpox: {
    id: 'skin_chickenpox',
    question: '',
    diagnosis: 'Possible Chickenpox',
    selfCare: [
      'Treat symptoms with acetaminophen',
      'Use cold medicines',
      'Use anti-itching creams, cool compresses and baths',
    ],
    seekHelp: [
      'This could be CHICKENPOX, a virus called varicella-zoster that most often affects children',
      'A vaccine is now available to prevent this disease',
    ],
    recommendProducts: ['acetaminophen', 'cold medicine', 'anti-itching cream'],
    recommendProviders: true,
  },

  skin_shingles_check: {
    id: 'skin_shingles_check',
    question: 'Do you have painful red blisters that may crusts?',
    yesNext: 'skin_shingles',
    noNext: 'skin_fifth_disease_check',
  },

  skin_shingles: {
    id: 'skin_shingles',
    question: '',
    diagnosis: 'Possible Shingles',
    selfCare: [
      'Analgesics and cool compresses may help',
    ],
    seekHelp: [
      'This could be SHINGLES, a herpes-zoster viral infection of the nerves',
      'See your doctor',
    ],
    recommendProducts: ['analgesics', 'cool compresses'],
    recommendProviders: true,
  },

  skin_fifth_disease_check: {
    id: 'skin_fifth_disease_check',
    question: 'Are you a child with fever and bright red rash on your cheeks?',
    yesNext: 'skin_fifth_disease',
    noNext: 'skin_warts_check',
  },

  skin_fifth_disease: {
    id: 'skin_fifth_disease',
    question: '',
    diagnosis: 'Possible Fifth Disease',
    selfCare: [
      'Use cold medicines to treat symptoms',
    ],
    seekHelp: [
      'This could be FIFTH DISEASE',
    ],
    recommendProducts: ['cold medicine'],
    recommendProviders: true,
  },

  skin_warts_check: {
    id: 'skin_warts_check',
    question: 'Do you have soft bumps on your skin that do not itch or cause discomfort?',
    yesNext: 'skin_warts',
    noNext: 'skin_ringworm_check',
  },

  skin_warts: {
    id: 'skin_warts',
    question: '',
    diagnosis: 'Possible Warts',
    selfCare: [
      'For most warts, you can try over-the-counter treatments',
    ],
    seekHelp: [
      'These could be WARTS',
      'PLANTAR WARTS appear on the feet',
      'Warts also commonly appear on the hands',
      'GENITAL WARTS appear in the genital area and are a type of sexually transmitted disease',
      'If they do not work, see your doctor about freezing them off',
      'If the warts appear in the genital area, see your doctor - these warts should not be treated without your doctor care',
    ],
    recommendProducts: ['wart remover'],
    recommendProviders: true,
  },

  skin_ringworm_check: {
    id: 'skin_ringworm_check',
    question: 'Do you have a bald patch on your scalp or a ring-shaped itchy red rash on your face?',
    yesNext: 'skin_ringworm',
    noNext: 'skin_syphilis_check',
  },

  skin_ringworm: {
    id: 'skin_ringworm',
    question: '',
    diagnosis: 'Possible Ringworm',
    selfCare: [
      'Treat with an antifungal cream',
    ],
    seekHelp: [
      'This may be RINGWORM, a fungal infection that is most common in children',
      'See your doctor if needed',
    ],
    recommendProducts: ['antifungal cream'],
    recommendProviders: true,
  },

  skin_syphilis_check: {
    id: 'skin_syphilis_check',
    question: 'Do you have non-itchy, red rash on the palms of your hands and soles of your feet, with or without loss of hair?',
    yesNext: 'skin_syphilis',
    noNext: 'skin_jock_itch_check',
  },

  skin_syphilis: {
    id: 'skin_syphilis',
    question: '',
    diagnosis: 'Possible Syphilis',
    selfCare: [],
    seekHelp: [
      'This may be SYPHILIS, a sexually transmitted disease',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  skin_jock_itch_check: {
    id: 'skin_jock_itch_check',
    question: 'Do you have itchy red rash in your groin area?',
    yesNext: 'skin_jock_itch',
    noNext: 'skin_tinea_versicolor_check',
  },

  skin_jock_itch: {
    id: 'skin_jock_itch',
    question: '',
    diagnosis: 'Possible Jock Itch, Yeast Infection, or Diaper Rash',
    selfCare: [
      'Try an over-the-counter antifungal cream',
    ],
    seekHelp: [
      'This could be a fungal infection called JOCK ITCH in men and YEAST INFECTION in women and DIAPER RASH in infants',
      'If the rash does not respond, see your doctor',
      'Women with irritation inside the vagina should first see their doctor to confirm the diagnosis before using over-the-counter yeast infection medicines',
    ],
    recommendProducts: ['antifungal cream'],
    recommendProviders: true,
  },

  skin_tinea_versicolor_check: {
    id: 'skin_tinea_versicolor_check',
    question: 'Do you have pale or lighter-colored patches on your skin?',
    yesNext: 'skin_tinea_versicolor',
    noNext: 'skin_impetigo_check',
  },

  skin_tinea_versicolor: {
    id: 'skin_tinea_versicolor',
    question: '',
    diagnosis: 'Possible Tinea Versicolor',
    selfCare: [
      'Tinea versicolor can be treated with selenium sulfide or an antifungal cream',
    ],
    seekHelp: [
      'This may be TINEA VERSICOLOR, a discoloration caused by a fungus',
    ],
    recommendProducts: ['selenium sulfide', 'antifungal cream'],
    recommendProviders: true,
  },

  skin_impetigo_check: {
    id: 'skin_impetigo_check',
    question: 'Do you have tan-colored crusted sores that formed near your nose or lips?',
    yesNext: 'skin_impetigo',
    noNext: 'skin_scabies_check',
  },

  skin_impetigo: {
    id: 'skin_impetigo',
    question: '',
    diagnosis: 'Possible Impetigo',
    selfCare: [
      'Wash your hands well to avoid infecting anyone else',
    ],
    seekHelp: [
      'This could be IMPETIGO, a rash caused by a bacterial infection, such as strep or staph',
      'See your doctor',
      'Treatment usually involves an antibiotic cream or ointment and an oral antibiotic',
      'The condition is very contagious',
    ],
    recommendProviders: true,
  },

  skin_scabies_check: {
    id: 'skin_scabies_check',
    question: 'Do you have very itchy bite-like sores that may have started on your hands, or between your fingers?',
    yesNext: 'skin_scabies',
    noNext: 'skin_rocky_mountain_check',
  },

  skin_scabies: {
    id: 'skin_scabies',
    question: '',
    diagnosis: 'Possible Scabies',
    selfCare: [
      'Wash clothing and bed coverings in hot water and detergent',
    ],
    seekHelp: [
      'This is a sign of SCABIES, an infestation of mites',
      'Prescription medicine may be needed',
    ],
    recommendProviders: true,
  },

  skin_rocky_mountain_check: {
    id: 'skin_rocky_mountain_check',
    question: 'Do you have fever and headache with a fine rash that appears on your arms and legs and affect the palms of your hands and soles of your feet?',
    yesNext: 'skin_rocky_mountain',
    noNext: 'skin_lupus_check',
  },

  skin_rocky_mountain: {
    id: 'skin_rocky_mountain',
    question: '',
    diagnosis: 'Possible Rocky Mountain Spotted Fever',
    selfCare: [],
    seekHelp: [
      'This could be ROCKY MOUNTAIN SPOTTED FEVER',
      'See your doctor promptly',
    ],
    recommendProviders: true,
  },

  skin_lupus_check: {
    id: 'skin_lupus_check',
    question: 'Do you have a butterfly-shaped rash across your forehead and cheeks?',
    yesNext: 'skin_lupus',
    noNext: 'skin_jaundice_check',
  },

  skin_lupus: {
    id: 'skin_lupus',
    question: '',
    diagnosis: 'Possible Lupus Erythematosus',
    selfCare: [],
    seekHelp: [
      'This could be a symptom of LUPUS ERYTHEMATOSUS, a severe, arthritis-like disease',
      'See your doctor if you have a rash, joint aches or any other peculiar symptoms',
    ],
    recommendProviders: true,
  },

  skin_jaundice_check: {
    id: 'skin_jaundice_check',
    question: 'Does your skin, the inside of your mouth and the whites of your eyes appear yellow?',
    yesNext: 'skin_jaundice',
    noNext: 'skin_bruise_check',
  },

  skin_jaundice: {
    id: 'skin_jaundice',
    question: '',
    diagnosis: 'Possible Jaundice',
    selfCare: [],
    seekHelp: [
      'This could be JAUNDICE',
      'It is common in newborns but can be a sign of something blocking the liver',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  skin_bruise_check: {
    id: 'skin_bruise_check',
    question: 'Does your skin appear blue or black after the area has been hit?',
    yesNext: 'skin_bruise',
    noNext: 'skin_actinic_keratoses_check',
  },

  skin_bruise: {
    id: 'skin_bruise',
    question: '',
    diagnosis: 'Bruise',
    selfCare: [
      'Ice may slow the bleeding under the skin',
      'No treatment is usually necessary',
    ],
    seekHelp: [
      'This is probably a BRUISE',
    ],
    recommendProducts: ['ice'],
    recommendProviders: true,
  },

  skin_actinic_keratoses_check: {
    id: 'skin_actinic_keratoses_check',
    question: 'Do you have scaly, pink, gray or tan patches or bumps on your face, scalp or on the back of your hands?',
    yesNext: 'skin_actinic_keratoses',
    noNext: 'skin_keloid_check',
  },

  skin_actinic_keratoses: {
    id: 'skin_actinic_keratoses',
    question: '',
    diagnosis: 'Possible Actinic Keratoses',
    selfCare: [],
    seekHelp: [
      'This could be ACTINIC KERATOSES, a type of change that mostly affects people with light skin who have been in the sun',
      'See your doctor to have the spots checked',
      'Removal can be done',
    ],
    recommendProviders: true,
  },

  skin_keloid_check: {
    id: 'skin_keloid_check',
    question: 'Do you have a scar that has grown larger than expected?',
    yesNext: 'skin_keloid',
    noNext: 'skin_lipoma_check',
  },

  skin_keloid: {
    id: 'skin_keloid',
    question: '',
    diagnosis: 'Possible Keloid',
    selfCare: [],
    seekHelp: [
      'This may be a KELOID, an overgrown scar',
      'These are not cancerous',
      'See your doctor if you want the keloid removed',
    ],
    recommendProviders: true,
  },

  skin_lipoma_check: {
    id: 'skin_lipoma_check',
    question: 'Do you have soft or rubber-like growth on your skin?',
    yesNext: 'skin_lipoma',
    noNext: 'skin_milia_check',
  },

  skin_lipoma: {
    id: 'skin_lipoma',
    question: '',
    diagnosis: 'Possible Lipoma',
    selfCare: [],
    seekHelp: [
      'This may be a LIPOMA, a growth made up of fat cells',
      'These are not cancerous, but have them checked by your doctor to make sure of the diagnosis',
      'You can have a lipoma removed if it bothers you',
    ],
    recommendProviders: true,
  },

  skin_milia_check: {
    id: 'skin_milia_check',
    question: 'Are you a newborn with tiny white bumps on your face?',
    yesNext: 'skin_milia',
    noNext: 'skin_molluscum_check',
  },

  skin_milia: {
    id: 'skin_milia',
    question: '',
    diagnosis: 'Possible Milia (Baby Acne)',
    selfCare: [
      'This condition usually clears up after the first few weeks of life and does not require treatment',
    ],
    seekHelp: [
      'This may be MILIA, or baby acne',
    ],
    recommendProviders: true,
  },

  skin_molluscum_check: {
    id: 'skin_molluscum_check',
    question: 'Do you have small, firm, round bumps with pits or dimples in the center that may sit on tiny stalks?',
    yesNext: 'skin_molluscum',
    noNext: 'skin_sebaceous_cyst_check',
  },

  skin_molluscum: {
    id: 'skin_molluscum',
    question: '',
    diagnosis: 'Possible Molluscum Contagiosum',
    selfCare: [],
    seekHelp: [
      'This may be MOLLUSCUM CONTAGIOSUM, bumps caused by a virus',
      'These bumps are contagious and most common in children and teens',
      'Early treatment helps prevent the spread, so see your doctor',
    ],
    recommendProviders: true,
  },

  skin_sebaceous_cyst_check: {
    id: 'skin_sebaceous_cyst_check',
    question: 'Do you have a white dome-shaped cyst on your scalp, upper back or back of your neck?',
    yesNext: 'skin_sebaceous_cyst',
    noNext: 'skin_tag_check',
  },

  skin_sebaceous_cyst: {
    id: 'skin_sebaceous_cyst',
    question: '',
    diagnosis: 'Possible Sebaceous Cyst',
    selfCare: [],
    seekHelp: [
      'This may be a SEBACEOUS CYST, or blocked oil gland',
      'These cysts are not cancerous, but have them checked by your doctor to make sure of the diagnosis',
      'Large cysts can be removed with surgery',
    ],
    recommendProviders: true,
  },

  skin_tag_check: {
    id: 'skin_tag_check',
    question: 'Do you have a soft, fleshy bump or lump on your face, neck, armpits or groin?',
    yesNext: 'skin_tag',
    noNext: 'skin_xanthelasma_check',
  },

  skin_tag: {
    id: 'skin_tag',
    question: '',
    diagnosis: 'Possible Skin Tag',
    selfCare: [],
    seekHelp: [
      'This may be a SKIN TAG',
      'These are harmless, but if one gets irritated, you can have it removed',
    ],
    recommendProviders: true,
  },

  skin_xanthelasma_check: {
    id: 'skin_xanthelasma_check',
    question: 'Do you have a yellow plaque under the skin, perhaps near your eyelids?',
    yesNext: 'skin_xanthelasma',
    noNext: 'skin_melanoma_check',
  },

  skin_xanthelasma: {
    id: 'skin_xanthelasma',
    question: '',
    diagnosis: 'Possible Xanthelasma',
    selfCare: [],
    seekHelp: [
      'This may be an XANTHELASMA, a fatty deposit',
      'If it bothers you, see your doctor about having it removed',
    ],
    recommendProviders: true,
  },

  skin_melanoma_check: {
    id: 'skin_melanoma_check',
    question: 'Do you have a dark bump that may have started from a mole or spot?',
    yesNext: 'skin_melanoma',
    noNext: 'skin_basal_cell_check',
  },

  skin_melanoma: {
    id: 'skin_melanoma',
    question: '',
    diagnosis: 'Possible Melanoma (Skin Cancer)',
    selfCare: [],
    seekHelp: [
      'This could be a MELANOMA, a type of skin cancer',
      'See your doctor right away',
    ],
    recommendProviders: true,
  },

  skin_basal_cell_check: {
    id: 'skin_basal_cell_check',
    question: 'Do you have a fleshy mass that is growing on or near your nose or eyes?',
    yesNext: 'skin_basal_cell',
    noNext: 'skin_squamous_cell_check',
  },

  skin_basal_cell: {
    id: 'skin_basal_cell',
    question: '',
    diagnosis: 'Possible Basal Cell Carcinoma (Skin Cancer)',
    selfCare: [],
    seekHelp: [
      'This could be BASAL CELL CARCINOMA, a type of skin cancer',
      'Have this checked by your doctor',
    ],
    recommendProviders: true,
  },

  skin_squamous_cell_check: {
    id: 'skin_squamous_cell_check',
    question: 'Do you have unusual growth on your face, from your lips to your chin?',
    yesNext: 'skin_squamous_cell',
    noNext: 'skin_kaposi_check',
  },

  skin_squamous_cell: {
    id: 'skin_squamous_cell',
    question: '',
    diagnosis: 'Possible Squamous Cell Carcinoma (Skin Cancer)',
    selfCare: [],
    seekHelp: [
      'This could be SQUAMOUS CELL CARCINOMA, a type of skin cancer',
      'Have this checked by your doctor',
    ],
    recommendProviders: true,
  },

  skin_kaposi_check: {
    id: 'skin_kaposi_check',
    question: 'Do you have dark or black raised spots that continue to increase in size?',
    yesNext: 'skin_kaposi',
    noNext: 'skin_monkeypox_check',
  },

  skin_kaposi: {
    id: 'skin_kaposi',
    question: '',
    diagnosis: "Possible Kaposi's Sarcoma (Serious Skin Cancer)",
    selfCare: [],
    seekHelp: [
      "This could be KAPOSI'S SARCOMA, a serious type of skin cancer most common in people who have AIDS or other immune deficiencies",
      'See your doctor right away',
    ],
    recommendProviders: true,
  },

  skin_monkeypox_check: {
    id: 'skin_monkeypox_check',
    question: 'Do you have rashes that form bumps or blisters on face, hands, or genitals?',
    yesNext: 'skin_monkeypox',
    noNext: 'skin_doctor',
  },

  skin_monkeypox: {
    id: 'skin_monkeypox',
    question: '',
    diagnosis: 'Possible Monkeypox',
    selfCare: [
      'Avoid close contact with others',
    ],
    seekHelp: [
      'Monkeypox may be responsible',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  skin_doctor: {
    id: 'skin_doctor',
    question: '',
    diagnosis: 'Skin Rash - Consult Healthcare Provider',
    selfCare: [
      'Monitor your skin condition',
      'Keep the area clean',
      'Avoid irritants',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // FEEDING PROBLEMS GUIDE
  feeding_problems_start: {
    id: 'feeding_problems_start',
    question: 'Are you or the person a child?',
    yesNext: 'feeding_child_hungry',
    noNext: 'feeding_adult_hungry',
  },

  feeding_adult_hungry: {
    id: 'feeding_adult_hungry',
    question: 'Do you often feel very hungry even after eating?',
    yesNext: 'feeding_excessive_hunger',
    noNext: 'feeding_swallowing_difficulty',
  },

  feeding_excessive_hunger: {
    id: 'feeding_excessive_hunger',
    question: '',
    diagnosis: 'Excessive Hunger After Eating',
    selfCare: [
      'Eat balanced meals with enough protein and fiber',
      'Drink enough fluids',
    ],
    seekHelp: [
      'This may be due to increased appetite caused by stress, hormonal imbalance, or conditions such as diabetes or hyperthyroidism',
      'If excessive hunger continues, consult your doctor',
    ],
    recommendProviders: true,
  },

  feeding_swallowing_difficulty: {
    id: 'feeding_swallowing_difficulty',
    question: 'Do you have difficulty swallowing food or liquids?',
    yesNext: 'feeding_dysphagia',
    noNext: 'feeding_mouth_pain',
  },

  feeding_dysphagia: {
    id: 'feeding_dysphagia',
    question: '',
    diagnosis: 'Dysphagia (Difficulty Swallowing)',
    selfCare: [
      'Eat soft foods and take small bites',
      'Avoid hard or dry foods',
    ],
    seekHelp: [
      'This may be dysphagia, which can happen because of throat inflammation, nerve problems, or blockage in the esophagus',
      'If swallowing problems continue, see your doctor',
    ],
    recommendProviders: true,
  },

  feeding_mouth_pain: {
    id: 'feeding_mouth_pain',
    question: 'Do you feel pain in your mouth, teeth, or jaw while eating?',
    yesNext: 'feeding_dental_problems',
    noNext: 'feeding_early_fullness',
  },

  feeding_dental_problems: {
    id: 'feeding_dental_problems',
    question: '',
    diagnosis: 'Oral Pain While Eating',
    selfCare: [
      'Practice good oral hygiene',
      'Avoid very hot or spicy foods',
    ],
    seekHelp: [
      'This may be caused by dental problems, mouth sores, or jaw disorders',
      'Visit a dentist or doctor if pain continues',
    ],
    recommendProviders: true,
  },

  feeding_early_fullness: {
    id: 'feeding_early_fullness',
    question: 'Do you feel full after eating only a small amount of food?',
    yesNext: 'feeding_early_satiety',
    noNext: 'feeding_nausea',
  },

  feeding_early_satiety: {
    id: 'feeding_early_satiety',
    question: '',
    diagnosis: 'Early Satiety',
    selfCare: [
      'Try eating smaller meals more frequently',
      'Avoid heavy or fatty foods',
    ],
    seekHelp: [
      'This may be related to digestive problems or stomach conditions',
      'Consult your doctor if the problem continues',
    ],
    recommendProviders: true,
  },

  feeding_nausea: {
    id: 'feeding_nausea',
    question: 'Do you have nausea or vomiting after eating?',
    yesNext: 'feeding_nausea_vomiting',
    noNext: 'feeding_bloating',
  },

  feeding_nausea_vomiting: {
    id: 'feeding_nausea_vomiting',
    question: '',
    diagnosis: 'Nausea/Vomiting After Eating',
    selfCare: [
      'Drink clear fluids and eat light foods',
    ],
    seekHelp: [
      'This may be caused by gastritis, food poisoning, medication side effects, or digestive disorders',
      'If vomiting becomes severe or continues, seek medical help',
    ],
    recommendProviders: true,
  },

  feeding_bloating: {
    id: 'feeding_bloating',
    question: 'Do you experience gas, bloating, or stomach discomfort after meals?',
    yesNext: 'feeding_indigestion',
    noNext: 'feeding_appetite_loss',
  },

  feeding_indigestion: {
    id: 'feeding_indigestion',
    question: '',
    diagnosis: 'Gas, Bloating, or Indigestion',
    selfCare: [
      'Avoid foods that trigger symptoms',
      'Eat slowly',
      'Consider smaller meals',
    ],
    seekHelp: [
      'This may be due to food intolerance or indigestion',
      'Consult your doctor if symptoms persist',
    ],
    recommendProviders: true,
  },

  feeding_appetite_loss: {
    id: 'feeding_appetite_loss',
    question: 'Have you lost your appetite or interest in food?',
    yesNext: 'feeding_no_appetite',
    noNext: 'feeding_weight_loss',
  },

  feeding_no_appetite: {
    id: 'feeding_no_appetite',
    question: '',
    diagnosis: 'Loss of Appetite',
    selfCare: [
      'Try regular meals and nutritious foods',
    ],
    seekHelp: [
      'This may be linked to stress, depression, infection, or other health conditions',
      'If appetite loss continues, see your doctor',
    ],
    recommendProviders: true,
  },

  feeding_weight_loss: {
    id: 'feeding_weight_loss',
    question: 'Have you experienced unexplained weight loss?',
    yesNext: 'feeding_unexplained_weight_loss',
    noNext: 'feeding_adult_no_specific',
  },

  feeding_unexplained_weight_loss: {
    id: 'feeding_unexplained_weight_loss',
    question: '',
    diagnosis: 'Unexplained Weight Loss',
    selfCare: [],
    seekHelp: [
      'This may indicate a serious underlying medical condition affecting digestion or metabolism',
      'Contact your doctor as soon as possible for evaluation',
    ],
    recommendProviders: true,
  },

  feeding_adult_no_specific: {
    id: 'feeding_adult_no_specific',
    question: '',
    diagnosis: 'Feeding Problems - Consult Healthcare Provider',
    selfCare: [
      'Monitor eating patterns',
      'Maintain balanced nutrition',
    ],
    seekHelp: [
      'Please go to your doctor for help',
    ],
    recommendProviders: true,
  },

  // Child feeding problems
  feeding_child_hungry: {
    id: 'feeding_child_hungry',
    question: 'Is the child always showing signs of hunger?',
    yesNext: 'feeding_child_breastfed',
    noNext: 'feeding_child_cry_after',
  },

  feeding_child_breastfed: {
    id: 'feeding_child_breastfed',
    question: 'Is the child being breastfed?',
    yesNext: 'feeding_insufficient_milk',
    noNext: 'feeding_bottle_check',
  },

  feeding_insufficient_milk: {
    id: 'feeding_insufficient_milk',
    question: '',
    diagnosis: 'Possibly Insufficient Breast Milk',
    selfCare: [
      'Try more frequent breast feeding',
      'Make sure the mother is drinking enough fluids',
    ],
    seekHelp: [
      "The mother's BREAST MILK MAY BE INSUFFICIENT for the baby or the baby's mouth may be sore",
      'Discuss this problem with your doctor and keep a close watch on the baby\'s growth',
      'If there are sores or white patches in the baby\'s mouth, see the doctor',
    ],
    recommendProviders: true,
  },

  feeding_bottle_check: {
    id: 'feeding_bottle_check',
    question: 'Is the child fed from a bottle or having sore in the mouth?',
    yesNext: 'feeding_bottle_nipple_issue',
    noNext: 'feeding_child_sleeps',
  },

  feeding_bottle_nipple_issue: {
    id: 'feeding_bottle_nipple_issue',
    question: '',
    diagnosis: 'Bottle Nipple or Mouth Sore Issue',
    selfCare: [
      'Check if the nipple is clogged or too small',
      'Try correcting the nipple problem',
    ],
    seekHelp: [
      "The bottle's nipple may be CLOGGED or TOO SMALL, or the baby's mouth may be SORE",
      "If the baby's mouth is sore, see the doctor",
    ],
    recommendProviders: true,
  },

  feeding_child_sleeps: {
    id: 'feeding_child_sleeps',
    question: 'Does the child fall asleep soon after starting to feed?',
    yesNext: 'feeding_falls_asleep',
    noNext: 'feeding_child_cry_after',
  },

  feeding_falls_asleep: {
    id: 'feeding_falls_asleep',
    question: '',
    diagnosis: 'Falls Asleep During Feeding',
    selfCare: [
      'This is common for younger infants',
      'Should decrease as the baby grows',
    ],
    seekHelp: [
      'Have your baby examined by your doctor to make sure there are no other contributing causes',
      'Check for growth and weight gain',
    ],
    recommendProviders: true,
  },

  feeding_child_cry_after: {
    id: 'feeding_child_cry_after',
    question: 'Does the child cry after feeding?',
    yesNext: 'feeding_forceful_vomit',
    noNext: 'feeding_child_interest_check',
  },

  feeding_forceful_vomit: {
    id: 'feeding_forceful_vomit',
    question: 'Does the child vomit large amounts of milk with strong, forceful vomiting?',
    yesNext: 'feeding_pyloric_stenosis',
    noNext: 'feeding_gas_check',
  },

  feeding_pyloric_stenosis: {
    id: 'feeding_pyloric_stenosis',
    question: '',
    diagnosis: 'Possible Pyloric Stenosis',
    selfCare: [],
    seekHelp: [
      'This may be from a blockage of the stomach in young infants called PYLORIC STENOSIS',
      'Contact your doctor right away',
    ],
    recommendProviders: true,
  },

  feeding_gas_check: {
    id: 'feeding_gas_check',
    question: 'Does the child have stomach discomfort and lots of gas?',
    yesNext: 'feeding_lactose_intolerance',
    noNext: 'feeding_intense_cry',
  },

  feeding_lactose_intolerance: {
    id: 'feeding_lactose_intolerance',
    question: '',
    diagnosis: 'Possible Lactose Intolerance',
    selfCare: [
      'You may want to switch to a non-cow\'s-milk-based formula',
    ],
    seekHelp: [
      'These symptoms may be from an intolerance to the formula or to cow\'s milk',
      'This is called a LACTOSE INTOLERANCE',
      'Discuss this with your doctor',
    ],
    recommendProviders: true,
  },

  feeding_intense_cry: {
    id: 'feeding_intense_cry',
    question: 'Does the child cry intensely after meals and sometimes for hours?',
    yesNext: 'feeding_colic',
    noNext: 'feeding_child_interest_check',
  },

  feeding_colic: {
    id: 'feeding_colic',
    question: '',
    diagnosis: 'Possible Colic',
    selfCare: [],
    seekHelp: [
      'This may be COLIC',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  feeding_child_interest_check: {
    id: 'feeding_child_interest_check',
    question: 'Does the child show little interest in eating or gain weight slowly?',
    yesNext: 'feeding_developmental_problem',
    noNext: 'feeding_loose_bowel',
  },

  feeding_developmental_problem: {
    id: 'feeding_developmental_problem',
    question: '',
    diagnosis: 'Possible Developmental Problem',
    selfCare: [],
    seekHelp: [
      'This may be from a DEVELOPMENTAL PROBLEM',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  feeding_loose_bowel: {
    id: 'feeding_loose_bowel',
    question: 'Does the child have loose and foul-smelling bowel movements after feeding?',
    yesNext: 'feeding_allergy_intolerance',
    noNext: 'feeding_child_no_specific',
  },

  feeding_allergy_intolerance: {
    id: 'feeding_allergy_intolerance',
    question: '',
    diagnosis: 'Possible Lactose Intolerance or Celiac Disease',
    selfCare: [],
    seekHelp: [
      'If you are feeding the child formula or cereal, these symptoms may represent an allergy or more severe intolerance to cow\'s milk (LACTOSE INTOLERANCE) or wheat (CELIAC DISEASE)',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  feeding_child_no_specific: {
    id: 'feeding_child_no_specific',
    question: '',
    diagnosis: 'Child Feeding Problems - Consult Healthcare Provider',
    selfCare: [
      'Monitor feeding patterns',
      'Track growth and development',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // BODY WEIGHT AND NUTRITIONAL PROBLEMS GUIDE
  weight_concerns_start: {
    id: 'weight_concerns_start',
    question: 'Are you under 5 years of age?',
    yesNext: 'weight_muac_moderate',
    noNext: 'weight_overweight_check',
  },

  weight_muac_moderate: {
    id: 'weight_muac_moderate',
    question: 'Are you under 5 years of age with Mid–Upper Arm Circumference (MUAC) between 11.5 cm and 12.4 cm (115–124 mm)?',
    yesNext: 'weight_moderate_malnutrition',
    noNext: 'weight_muac_severe',
  },

  weight_moderate_malnutrition: {
    id: 'weight_moderate_malnutrition',
    question: '',
    diagnosis: 'Moderate Acute Malnutrition (MAM)',
    selfCare: [],
    seekHelp: [
      'You have Moderate Acute Malnutrition (MAM)',
      'The child is undernourished and needs nutritional support and follow-up',
    ],
    recommendProviders: true,
  },

  weight_muac_severe: {
    id: 'weight_muac_severe',
    question: 'Are you under 5 years of age with Mid–Upper Arm Circumference (MUAC) less than 11.5 cm (115 mm)?',
    yesNext: 'weight_severe_malnutrition',
    noNext: 'weight_overweight_check',
  },

  weight_severe_malnutrition: {
    id: 'weight_severe_malnutrition',
    question: '',
    diagnosis: 'Severe Acute Malnutrition (SAM)',
    selfCare: [],
    seekHelp: [
      'You have Severe Acute Malnutrition (SAM)',
      'High risk. The child needs urgent medical/nutrition treatment',
    ],
    recommendProviders: true,
  },

  weight_overweight_check: {
    id: 'weight_overweight_check',
    question: 'Do you have a body weight that is too high for your age and height or a body mass index of 25 and above?',
    yesNext: 'weight_overweight',
    noNext: 'weight_underweight_check',
  },

  weight_overweight: {
    id: 'weight_overweight',
    question: '',
    diagnosis: 'Overweight or Obesity',
    selfCare: [
      'Reduce sugary and fatty foods',
      'Increase physical activity',
      'Monitor your weight weekly',
    ],
    seekHelp: [
      'You may be overweight or have obesity',
      'Consider consulting with a healthcare provider or nutritionist',
    ],
    recommendProviders: true,
  },

  weight_underweight_check: {
    id: 'weight_underweight_check',
    question: 'Do you have a body weight that is too low for your age and height or a body mass index below 18.5?',
    yesNext: 'weight_underweight',
    noNext: 'weight_no_specific',
  },

  weight_underweight: {
    id: 'weight_underweight',
    question: '',
    diagnosis: 'Underweight or Malnourished',
    selfCare: [
      'Increase nutrient-rich foods (protein, healthy fats)',
      'Eat more frequent meals/snacks',
      'Consider nutritional supplements if advised',
    ],
    seekHelp: [
      'You may be underweight or malnourished',
      'Consult your healthcare provider for evaluation',
    ],
    recommendProviders: true,
  },

  weight_no_specific: {
    id: 'weight_no_specific',
    question: '',
    diagnosis: 'Weight/Nutrition Concerns - Consult Healthcare Provider',
    selfCare: [
      'Maintain balanced diet',
      'Monitor weight changes',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // HAIR LOSS GUIDE
  hair_loss_start: {
    id: 'hair_loss_start',
    question: 'Are your hair falling out in small patches?',
    yesNext: 'hair_patches_check',
    noNext: 'hair_male_pattern',
  },

  hair_patches_check: {
    id: 'hair_patches_check',
    question: 'Are these patches red, greasy, or itchy?',
    yesNext: 'hair_seborrhea_ringworm',
    noNext: 'hair_alopecia_areata',
  },

  hair_seborrhea_ringworm: {
    id: 'hair_seborrhea_ringworm',
    question: '',
    diagnosis: 'Possible Seborrhea, Lichen Planus, or Ringworm',
    selfCare: [],
    seekHelp: [
      'This type of hair loss can be caused by SEBORRHEA, LICHEN PLANUS or RINGWORM',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  hair_alopecia_areata: {
    id: 'hair_alopecia_areata',
    question: '',
    diagnosis: 'Possible Alopecia Areata',
    selfCare: [],
    seekHelp: [
      'Small, coin-sized bald areas may be from ALOPECIA AREATA',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  hair_male_pattern: {
    id: 'hair_male_pattern',
    question: 'Are you a man losing hair at your hairline or crown, and has relatives that have baldness?',
    yesNext: 'hair_male_pattern_baldness',
    noNext: 'hair_tight_hairstyles',
  },

  hair_male_pattern_baldness: {
    id: 'hair_male_pattern_baldness',
    question: '',
    diagnosis: 'Male-Pattern Baldness',
    selfCare: [
      'Many shampoos and treatments claim to reverse or slow balding',
      'One prescription medicine, called minoxidil, is available, but it is expensive and effective for only one-third of patients',
    ],
    seekHelp: [
      'You probably have classic MALE-PATTERN BALDNESS',
    ],
    recommendProviders: true,
  },

  hair_tight_hairstyles: {
    id: 'hair_tight_hairstyles',
    question: 'Have you worn tight hairstyles like braids or cornrows, or used any chemicals on your hair?',
    yesNext: 'hair_follicular_damage',
    noNext: 'hair_medications',
  },

  hair_follicular_damage: {
    id: 'hair_follicular_damage',
    question: '',
    diagnosis: 'Follicular Damage',
    selfCare: [
      'Do not use these hair treatments or wear these styles again',
      'Hair will usually regrow by itself',
    ],
    seekHelp: [
      'Your loss is probably due to FOLLICULAR DAMAGE',
    ],
    recommendProviders: false,
  },

  hair_medications: {
    id: 'hair_medications',
    question: 'Are you taking new medications or treatment for cancer?',
    yesNext: 'hair_medication_related',
    noNext: 'hair_tiredness',
  },

  hair_medication_related: {
    id: 'hair_medication_related',
    question: '',
    diagnosis: 'Medication-Related Hair Loss',
    selfCare: [],
    seekHelp: [
      'Your hair loss is probably related to your MEDICINES, STEROIDS or CHEMOTHERAPY',
      'Discuss these medicines with your doctor',
    ],
    recommendProviders: true,
  },

  hair_tiredness: {
    id: 'hair_tiredness',
    question: 'Do you have tiredness, weakness or anxiety?',
    yesNext: 'hair_deficiency_stress',
    noNext: 'hair_hormonal',
  },

  hair_deficiency_stress: {
    id: 'hair_deficiency_stress',
    question: '',
    diagnosis: 'Possible Iron/Zinc Deficiency, Thyroid Disease, or Stress',
    selfCare: [],
    seekHelp: [
      'You may have IRON or ZINC DEFICIENCY, THYROID DISEASE or excess STRESS',
      'Discuss these conditions with your doctor',
    ],
    recommendProviders: true,
  },

  hair_hormonal: {
    id: 'hair_hormonal',
    question: 'Are you a woman over the age of 50, or have you given birth within the past three months?',
    yesNext: 'hair_hormone_changes',
    noNext: 'hair_no_specific',
  },

  hair_hormone_changes: {
    id: 'hair_hormone_changes',
    question: '',
    diagnosis: 'Hormone-Related Hair Loss',
    selfCare: [
      'Most of these hormone changes will reverse themselves without any treatment',
      'Gentle hair care may prolong the life of some degenerating follicles',
    ],
    seekHelp: [
      'HORMONE CHANGES may cause hair loss in women',
      'If it has occurred gradually with advancing age, FOLLICULAR DEGENERATION may be the cause',
      'While aging follicles cannot be reversed, gentle hair care may help',
    ],
    recommendProviders: true,
  },

  hair_no_specific: {
    id: 'hair_no_specific',
    question: '',
    diagnosis: 'Hair Loss - Consult Healthcare Provider',
    selfCare: [
      'Gentle hair care practices',
      'Maintain balanced nutrition',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },
};
