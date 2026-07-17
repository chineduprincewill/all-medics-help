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

export const chestBreathingFlow: Record<string, DiagnosisStep> = {
  // ENTRY POINT - Match exact document structure
  'chest-breathing': {
    id: 'chest-breathing',
    question: 'Do you have breast problems?',
    yesNext: 'breast_q1',
    noNext: 'chest_breathing_sob_check',
  },

  chest_breathing_sob_check: {
    id: 'chest_breathing_sob_check',
    question: 'Do you have shortness of breath?',
    yesNext: 'sob_q1',
    noNext: 'chest_breathing_pain_check',
  },

  chest_breathing_pain_check: {
    id: 'chest_breathing_pain_check',
    question: 'Do you have chest pain?',
    yesNext: 'chest_pain_q1',
    noNext: 'chest_breathing_no_match',
  },

  chest_breathing_no_match: {
    id: 'chest_breathing_no_match',
    question: '',
    diagnosis: 'No Specific Chest/Breathing Problem Identified',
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

  // ========== BREAST PROBLEMS FLOW ==========
  // Question 1
  breast_q1: {
    id: 'breast_q1',
    question: 'Are you a boy or man?',
    yesNext: 'breast_q11',
    noNext: 'breast_q2',
  },

  // Question 2
  breast_q2: {
    id: 'breast_q2',
    question: 'Are you a woman with tenderness and swelling in your breast?',
    yesNext: 'breast_q3',
    noNext: 'breast_q5',
  },

  // Question 3
  breast_q3: {
    id: 'breast_q3',
    question: 'Is the tenderness and swelling of your breast something new?',
    yesNext: 'breast_pregnancy',
    noNext: 'breast_q4',
  },

  breast_pregnancy: {
    id: 'breast_pregnancy',
    question: '',
    diagnosis: 'Possible Pregnancy',
    selfCare: [
      'Check an at-home pregnancy test',
    ],
    seekHelp: [
      'If the test is positive, see your doctor',
    ],
    recommendProviders: true,
  },

  // Question 4
  breast_q4: {
    id: 'breast_q4',
    question: 'Is the tenderness and swelling of your breast appearing in the period before your menstrual flow begins?',
    yesNext: 'breast_pms',
    noNext: 'breast_ask_doctor_1',
  },

  breast_pms: {
    id: 'breast_pms',
    question: '',
    diagnosis: 'Hormonal Changes / Premenstrual Syndrome (PMS)',
    selfCare: [
      'This may be a result of hormonal changes during your cycle',
      'If you also have irritability, trouble sleeping and mood changes, you may have PMS',
      'Use over-the-counter medicines to relieve bloating and tenderness',
      'Avoid caffeine',
      'Ibuprofen or naproxen may be helpful for painful periods',
    ],
    seekHelp: [],
    recommendProducts: ['ibuprofen', 'naproxen'],
    recommendProviders: false,
  },

  breast_ask_doctor_1: {
    id: 'breast_ask_doctor_1',
    question: '',
    diagnosis: 'Breast Tenderness and Swelling',
    selfCare: [],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // Question 5
  breast_q5: {
    id: 'breast_q5',
    question: 'Are you a woman with a small tender lump in your breast that recently appeared?',
    yesNext: 'breast_cyst',
    noNext: 'breast_q6',
  },

  breast_cyst: {
    id: 'breast_cyst',
    question: '',
    diagnosis: 'Possible Noncancerous Growth or Cyst',
    selfCare: [
      'This lump probably represents a noncancerous growth or cyst',
      'Carefully check this lump for a month',
    ],
    seekHelp: [
      'See your doctor if it does not go away',
    ],
    recommendProviders: true,
  },

  // Question 6
  breast_q6: {
    id: 'breast_q6',
    question: 'Have you felt a painless lump deep in your breast that may feel attached to your ribs?',
    yesNext: 'breast_cancer_concern',
    noNext: 'breast_q7',
  },

  breast_cancer_concern: {
    id: 'breast_cancer_concern',
    question: '',
    diagnosis: 'Serious Concern - Possible Breast Cancer',
    selfCare: [],
    seekHelp: [
      'This may represent a more serious problem, such as breast cancer',
      'Make an appointment to see your doctor as soon as possible',
    ],
    recommendProviders: true,
  },

  // Question 7
  breast_q7: {
    id: 'breast_q7',
    question: 'Do your two breasts feel tender and swollen or have you missed a period or noticed irregular periods?',
    yesNext: 'breast_hormonal',
    noNext: 'breast_q8',
  },

  breast_hormonal: {
    id: 'breast_hormonal',
    question: '',
    diagnosis: 'Hormonal Problem / Fibrocystic Disease',
    selfCare: [],
    seekHelp: [
      'Your problem may be related to hormones or pregnancy',
      'You may also have fibrocystic disease in both breasts',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  // Question 8
  breast_q8: {
    id: 'breast_q8',
    question: 'Are you breastfeeding and having nipple pain or cracking?',
    yesNext: 'breast_breastfeeding',
    noNext: 'breast_q9',
  },

  breast_breastfeeding: {
    id: 'breast_breastfeeding',
    question: '',
    diagnosis: 'Possible Breastfeeding Infection',
    selfCare: [
      'Persistent pain and cracking in the nipple with breastfeeding could mean infection',
      'Try a soothing ointment from your pharmacist for the breastfeeding problem',
    ],
    seekHelp: [
      'See your doctor if it does not help',
    ],
    recommendProducts: ['nipple ointment'],
    recommendProviders: true,
  },

  // Question 9
  breast_q9: {
    id: 'breast_q9',
    question: 'Do you have a sore on your breast that is not healing?',
    yesNext: 'breast_nonhealing_sore',
    noNext: 'breast_q10',
  },

  breast_nonhealing_sore: {
    id: 'breast_nonhealing_sore',
    question: '',
    diagnosis: 'Nonhealing Sore - Serious Concern',
    selfCare: [],
    seekHelp: [
      'A nonhealing sore on the breast could represent a serious problem',
      'See your doctor to have it checked',
    ],
    recommendProviders: true,
  },

  // Question 10
  breast_q10: {
    id: 'breast_q10',
    question: 'Do you have a painful swelling, redness or warmth in one of your breasts?',
    yesNext: 'breast_infection',
    noNext: 'breast_ask_doctor_2',
  },

  breast_infection: {
    id: 'breast_infection',
    question: '',
    diagnosis: 'Breast Infection / Blocked Milk Duct',
    selfCare: [
      'These symptoms could represent an infection of the breast or a blocked milk duct',
      'If you are breastfeeding, use heat and gently try to express your milk',
    ],
    seekHelp: [
      'See your doctor if the redness or tenderness is not helped',
    ],
    recommendProviders: true,
  },

  breast_ask_doctor_2: {
    id: 'breast_ask_doctor_2',
    question: '',
    diagnosis: 'Breast Problem',
    selfCare: [],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // Question 11 (Male)
  breast_q11: {
    id: 'breast_q11',
    question: 'Are you a boy above age 9 with swelling under the nipple?',
    yesNext: 'breast_gynecomastia_adolescent',
    noNext: 'breast_q12',
  },

  breast_gynecomastia_adolescent: {
    id: 'breast_gynecomastia_adolescent',
    question: '',
    diagnosis: 'Gynecomastia (Adolescent)',
    selfCare: [
      'Hormone changes of adolescence may bring about gynecomastia, benign swelling of the male breast',
      'Gynecomastia is usually benign and lasts for a few months',
    ],
    seekHelp: [
      'See your doctor if you are concerned or if the mass keeps growing',
    ],
    recommendProviders: true,
  },

  // Question 12
  breast_q12: {
    id: 'breast_q12',
    question: 'Do you have redness, crack, blister or sore on your nipple and do you run or wear loose gym clothing?',
    yesNext: 'breast_runners_nipple',
    noNext: 'breast_q13',
  },

  breast_runners_nipple: {
    id: 'breast_runners_nipple',
    question: '',
    diagnosis: 'Runner\'s Nipple',
    selfCare: [
      'You may have runner\'s nipple, an irritation of the skin caused by clothes that chafe',
      'Use an antibiotic ointment and an adhesive bandage strip when you run',
      'Petroleum jelly may work just as well',
    ],
    seekHelp: [
      'If a growth occurs, have it checked by your doctor',
    ],
    recommendProducts: ['antibiotic ointment', 'petroleum jelly', 'adhesive bandages'],
    recommendProviders: true,
  },

  // Question 13
  breast_q13: {
    id: 'breast_q13',
    question: 'Are you taking hormones or any new medicines and have noticed painless swelling under or around your nipple?',
    yesNext: 'breast_medicine_induced',
    noNext: 'breast_q14',
  },

  breast_medicine_induced: {
    id: 'breast_medicine_induced',
    question: '',
    diagnosis: 'Medicine-Induced Gynecomastia',
    selfCare: [],
    seekHelp: [
      'Your breast swelling, or gynecomastia, may be due to a medicine or a hormone',
      'Discuss this with your doctor',
    ],
    recommendProviders: true,
  },

  // Question 14
  breast_q14: {
    id: 'breast_q14',
    question: 'Do you have a hard, painless lump under your nipple?',
    yesNext: 'breast_male_cancer',
    noNext: 'breast_ask_doctor_3',
  },

  breast_male_cancer: {
    id: 'breast_male_cancer',
    question: '',
    diagnosis: 'Serious Concern - Possible Cancer',
    selfCare: [],
    seekHelp: [
      'This could represent something serious, like cancer',
      'Promptly make an appointment with your doctor for an exam',
    ],
    recommendProviders: true,
  },

  breast_ask_doctor_3: {
    id: 'breast_ask_doctor_3',
    question: '',
    diagnosis: 'Breast Problem',
    selfCare: [],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // ========== SHORTNESS OF BREATH FLOW ==========
  // Question 1
  sob_q1: {
    id: 'sob_q1',
    question: 'Are you or the person a child?',
    yesNext: 'sob_q19',
    noNext: 'sob_q2',
  },

  // Question 2
  sob_q2: {
    id: 'sob_q2',
    question: 'Do you have shortness of breath and increased body temperature (fever)?',
    yesNext: 'sob_q8',
    noNext: 'sob_q3',
  },

  // Question 3
  sob_q3: {
    id: 'sob_q3',
    question: 'Do you have coughs or wheezing and episodes of shortness of breath?',
    yesNext: 'sob_asthma_infection',
    noNext: 'sob_q4',
  },

  sob_asthma_infection: {
    id: 'sob_asthma_infection',
    question: '',
    diagnosis: 'EMERGENCY - Asthma / Infection',
    selfCare: [
      'Serious episodes of shortness of breath and wheezing are emergencies',
    ],
    seekHelp: [
      'See your doctor right away',
      'Your shortness of breath may be from asthma or an infection that causes narrowing of the bronchial tubes',
      'Treating the viral illness with cold medicine and over-the-counter inhalers can help bring comfort after you see your doctor',
    ],
    recommendProducts: ['cold medicine', 'over-the-counter inhalers'],
    recommendProviders: true,
  },

  // Question 4
  sob_q4: {
    id: 'sob_q4',
    question: 'Do you have a shortness of breath that is slowly getting worse and have been inhaling fumes, dust and smoke for a long time?',
    yesNext: 'sob_emphysema_copd',
    noNext: 'sob_q5',
  },

  sob_emphysema_copd: {
    id: 'sob_emphysema_copd',
    question: '',
    diagnosis: 'Emphysema / Chronic Obstructive Lung Disease',
    selfCare: [],
    seekHelp: [
      'Your symptoms suggest a chronic problem such as emphysema or chronic obstructive lung disease',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  // Question 5
  sob_q5: {
    id: 'sob_q5',
    question: 'Do you live or work around asbestos, silos, coal mine, wood dust and industrial fumes?',
    yesNext: 'sob_lung_disease',
    noNext: 'sob_q6',
  },

  sob_lung_disease: {
    id: 'sob_lung_disease',
    question: '',
    diagnosis: 'Lung Disease from Industrial Exposure',
    selfCare: [
      'Stop smoking if you smoke and get away from the industrial fumes or dusts',
    ],
    seekHelp: [
      'Lung disease may be the cause of your symptoms, and it is made worse if you are a smoker',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  // Question 6
  sob_q6: {
    id: 'sob_q6',
    question: 'Does your breathing worsen when you lie down flat and do you have swelling of the feet and ankles?',
    yesNext: 'sob_heart_failure',
    noNext: 'sob_q7',
  },

  sob_heart_failure: {
    id: 'sob_heart_failure',
    question: '',
    diagnosis: 'Congestive Heart Failure',
    selfCare: [],
    seekHelp: [
      'Congestive heart failure may cause fluid to build up in the lungs and feet',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  // Question 7
  sob_q7: {
    id: 'sob_q7',
    question: 'Do you have a pale skin color and feel very tired?',
    yesNext: 'sob_anemia',
    noNext: 'sob_q8',
  },

  sob_anemia: {
    id: 'sob_anemia',
    question: '',
    diagnosis: 'Anemia',
    selfCare: [],
    seekHelp: [
      'You may have anemia, with insufficient red cells to carry oxygen to the body',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  // Question 8
  sob_q8: {
    id: 'sob_q8',
    question: 'Do you have chest discomfort sometimes, dry cough and feel tired all the time?',
    yesNext: 'sob_interstitial_lung',
    noNext: 'sob_q9',
  },

  sob_interstitial_lung: {
    id: 'sob_interstitial_lung',
    question: '',
    diagnosis: 'Interstitial Lung Disease / Sarcoidosis',
    selfCare: [],
    seekHelp: [
      'Interstitial lung disease or sarcoidosis may be your problem',
      'Your immune system may be damaging your lungs and causing your shortness of breath',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  // Question 9
  sob_q9: {
    id: 'sob_q9',
    question: 'Do you feel pressure in your chest and/or numbness or tingling in your hands or around your mouth?',
    yesNext: 'sob_hyperventilation',
    noNext: 'sob_q10',
  },

  sob_hyperventilation: {
    id: 'sob_hyperventilation',
    question: '',
    diagnosis: 'Hyperventilation',
    selfCare: [
      'Relax, breathe into a paper bag held loosely over your face',
    ],
    seekHelp: [
      'These are symptoms of hyperventilation, an episode of over-breathing from exercise or emotional distress',
      'Contact your doctor if you are no better in 15 minutes',
    ],
    recommendProviders: true,
  },

  // Question 10
  sob_q10: {
    id: 'sob_q10',
    question: 'Do you have pain or discomfort in your chest and cough up mucus that may be mixed with blood?',
    yesNext: 'sob_infection_cancer',
    noNext: 'sob_q11',
  },

  sob_infection_cancer: {
    id: 'sob_infection_cancer',
    question: '',
    diagnosis: 'Infection / Lung Cancer Concern',
    selfCare: [],
    seekHelp: [
      'Your symptoms may be from an infection or from a more serious problem, lung cancer',
      'Blood-tinged mucus should always be checked by your doctor',
    ],
    recommendProviders: true,
  },

  // Question 11
  sob_q11: {
    id: 'sob_q11',
    question: 'Do you have a shortness of breath that is sudden and severe?',
    yesNext: 'sob_emergency_pneumothorax',
    noNext: 'sob_q12',
  },

  sob_emergency_pneumothorax: {
    id: 'sob_emergency_pneumothorax',
    question: '',
    diagnosis: 'EMERGENCY - Pneumothorax / Pulmonary Embolism',
    selfCare: [],
    seekHelp: [
      'EMERGENCY - Both of these problems need attention right away at the nearest emergency room',
      'Sudden symptoms like this may mean you have a pneumothorax (air around the lung)',
      'Or a blood clot may have moved from your leg to your lung, a condition called a pulmonary embolism',
    ],
    recommendProviders: true,
  },

  // Question 12
  sob_q12: {
    id: 'sob_q12',
    question: 'Do you have high body temperature between 99.5°F and 100.3°F (37.5°C – 38.3°C), a low-grade fever?',
    yesNext: 'sob_q13',
    noNext: 'sob_q16',
  },

  // Question 13
  sob_q13: {
    id: 'sob_q13',
    question: 'Do you have a dry cough and recently had surgery or a fractured rib?',
    yesNext: 'sob_atelectasis',
    noNext: 'sob_q14',
  },

  sob_atelectasis: {
    id: 'sob_atelectasis',
    question: '',
    diagnosis: 'Atelectasis (Partial Lung Collapse)',
    selfCare: [
      'Use deep breathing exercises or blow up balloons',
    ],
    seekHelp: [
      'You may have a partial lung collapse, called atelectasis',
      'See your doctor if this does not help or if the low-grade fever continues',
    ],
    recommendProviders: true,
  },

  // Question 14
  sob_q14: {
    id: 'sob_q14',
    question: 'Do you have flu or cold symptoms and cough up mucus?',
    yesNext: 'sob_bronchitis',
    noNext: 'sob_q15',
  },

  sob_bronchitis: {
    id: 'sob_bronchitis',
    question: '',
    diagnosis: 'Bronchitis',
    selfCare: [
      'Use cold or flu medicines and analgesics for the discomfort',
    ],
    seekHelp: [
      'Your symptoms may be those of bronchitis',
      'See your doctor if the symptoms last more than 48 hours',
    ],
    recommendProducts: ['cold medicine', 'flu medicine', 'analgesics'],
    recommendProviders: true,
  },

  // Question 15
  sob_q15: {
    id: 'sob_q15',
    question: 'Do you have a shortness of breath, cough and mild fever with enlarged lymph nodes or weight loss?',
    yesNext: 'sob_fungal',
    noNext: 'sob_q16',
  },

  sob_fungal: {
    id: 'sob_fungal',
    question: '',
    diagnosis: 'Fungal Infection (Histoplasmosis)',
    selfCare: [],
    seekHelp: [
      'Your infection may be from a fungus, such as histoplasmosis',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  // Question 16
  sob_q16: {
    id: 'sob_q16',
    question: 'Do you have a body temperature of 104.2°F (39.1°C) or higher and cough up colored mucus?',
    yesNext: 'sob_pneumonia',
    noNext: 'sob_q17',
  },

  sob_pneumonia: {
    id: 'sob_pneumonia',
    question: '',
    diagnosis: 'URGENT - Pneumonia',
    selfCare: [],
    seekHelp: [
      'URGENT - See your doctor right away',
      'You may have pneumonia, a serious lung infection',
    ],
    recommendProviders: true,
  },

  // Question 17
  sob_q17: {
    id: 'sob_q17',
    question: 'Do you have pain in your chest, a body temperature of 104.2°F (39.1°C) or higher, chills and you cough up pus-like material?',
    yesNext: 'sob_lung_abscess',
    noNext: 'sob_q18',
  },

  sob_lung_abscess: {
    id: 'sob_lung_abscess',
    question: '',
    diagnosis: 'URGENT - Lung Abscess',
    selfCare: [],
    seekHelp: [
      'URGENT - See your doctor promptly',
      'You may have a lung abscess',
    ],
    recommendProviders: true,
  },

  // Question 18
  sob_q18: {
    id: 'sob_q18',
    question: 'Do you have headaches, fever, cough, sore throat, loss of smell or taste, weakness, or shortness of breath, or have recently traveled to another country or been in contact with a sick person?',
    yesNext: 'sob_covid',
    noNext: 'sob_ask_doctor',
  },

  sob_covid: {
    id: 'sob_covid',
    question: '',
    diagnosis: 'Possible COVID-19',
    selfCare: [
      'Isolate',
      'Wear a mask',
    ],
    seekHelp: [
      'COVID-19 may be responsible',
      'Seek testing or medical advice',
    ],
    recommendProviders: true,
  },

  sob_ask_doctor: {
    id: 'sob_ask_doctor',
    question: '',
    diagnosis: 'Shortness of Breath',
    selfCare: [],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // Question 19 (Child branch)
  sob_q19: {
    id: 'sob_q19',
    question: 'Does the child have fever?',
    yesNext: 'sob_q20',
    noNext: 'sob_q23',
  },

  // Question 20
  sob_q20: {
    id: 'sob_q20',
    question: 'Does the child have cold or flu symptoms, fever and a moist, productive cough?',
    yesNext: 'sob_child_bronchiolitis',
    noNext: 'sob_q21',
  },

  sob_child_bronchiolitis: {
    id: 'sob_child_bronchiolitis',
    question: '',
    diagnosis: 'Bronchiolitis / Bronchitis / Pneumonia',
    selfCare: [],
    seekHelp: [
      'Small children are prone to bronchiolitis, a cough with shortness of breath',
      'Bronchitis and pneumonia may also cause shortness of breath',
      'Take your child to your doctor right away',
    ],
    recommendProviders: true,
  },

  // Question 21
  sob_q21: {
    id: 'sob_q21',
    question: 'Does the child have a dry, barking cough and sore throat or appear to have a very tight throat?',
    yesNext: 'sob_child_croup',
    noNext: 'sob_q22',
  },

  sob_child_croup: {
    id: 'sob_child_croup',
    question: '',
    diagnosis: 'Croup / Epiglottitis / Tonsillar Abscess',
    selfCare: [],
    seekHelp: [
      'Croup, epiglottitis or an abscess in the tonsil could cause these symptoms',
      'Each represents a serious infection',
      'Take your child to your doctor right away',
    ],
    recommendProviders: true,
  },

  // Question 22
  sob_q22: {
    id: 'sob_q22',
    question: 'Does the child have a shortness of breath, fever, cold symptoms and dry cough?',
    yesNext: 'sob_child_viral_bronchitis',
    noNext: 'sob_q23',
  },

  sob_child_viral_bronchitis: {
    id: 'sob_child_viral_bronchitis',
    question: '',
    diagnosis: 'Viral Bronchitis',
    selfCare: [],
    seekHelp: [
      'Occasionally, viral bronchitis will cause bronchial constriction just like asthma and will cause some shortness of breath',
      'Take your child to your doctor right away',
    ],
    recommendProviders: true,
  },

  // Question 23
  sob_q23: {
    id: 'sob_q23',
    question: 'Does the child have a shortness of breath and wheezing?',
    yesNext: 'sob_child_asthma',
    noNext: 'sob_q24',
  },

  sob_child_asthma: {
    id: 'sob_child_asthma',
    question: '',
    diagnosis: 'Asthma',
    selfCare: [],
    seekHelp: [
      'Asthma can cause wheezing and can be serious, but it is very treatable',
      'Take your child to your doctor right away',
    ],
    recommendProviders: true,
  },

  // Question 24
  sob_q24: {
    id: 'sob_q24',
    question: 'Does the child have a shortness of breath after choking or swallowing a small object such as a toy or coin?',
    yesNext: 'sob_child_foreign_body',
    noNext: 'sob_q25',
  },

  sob_child_foreign_body: {
    id: 'sob_child_foreign_body',
    question: '',
    diagnosis: 'Foreign Body Aspiration',
    selfCare: [],
    seekHelp: [
      'Foreign bodies can block an airway and cause shortness of breath',
      'Take your child to your doctor right away',
    ],
    recommendProviders: true,
  },

  // Question 25
  sob_q25: {
    id: 'sob_q25',
    question: 'Has the child ever stopped breathing for some time during sleep?',
    yesNext: 'sob_child_sids',
    noNext: 'sob_child_ask_doctor',
  },

  sob_child_sids: {
    id: 'sob_child_sids',
    question: '',
    diagnosis: 'Possible SIDS Warning',
    selfCare: [],
    seekHelp: [
      'Short episodes of stopping breathing may be normal, while longer episodes may be a warning sign of sudden infant death syndrome (SIDS)',
      'Take your child to your doctor right away',
    ],
    recommendProviders: true,
  },

  sob_child_ask_doctor: {
    id: 'sob_child_ask_doctor',
    question: '',
    diagnosis: 'Child Shortness of Breath',
    selfCare: [],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // ========== CHEST PAIN FLOW ==========
  // Question 1
  chest_pain_q1: {
    id: 'chest_pain_q1',
    question: 'Are you or the person a child?',
    yesNext: 'chest_pain_q29',
    noNext: 'chest_pain_q2',
  },

  // Question 2
  chest_pain_q2: {
    id: 'chest_pain_q2',
    question: 'Do you have pain in your chest that does not go away within a short time?',
    yesNext: 'chest_pain_q16',
    noNext: 'chest_pain_q3',
  },

  // Question 3
  chest_pain_q3: {
    id: 'chest_pain_q3',
    question: 'Do you have severe pain in your chest or a severe shortness of breath?',
    yesNext: 'chest_pain_q9',
    noNext: 'chest_pain_q4',
  },

  // Question 4
  chest_pain_q4: {
    id: 'chest_pain_q4',
    question: 'Do you have cold or flu symptoms such as fever, aches, chills, runny nose and/or cough?',
    yesNext: 'chest_pain_q5',
    noNext: 'chest_pain_q7',
  },

  // Question 5
  chest_pain_q5: {
    id: 'chest_pain_q5',
    question: 'Do you have a fever and cough up greenish, yellowish, or tan mucus?',
    yesNext: 'chest_pain_pneumonia',
    noNext: 'chest_pain_q6',
  },

  chest_pain_pneumonia: {
    id: 'chest_pain_pneumonia',
    question: '',
    diagnosis: 'Pneumonia',
    selfCare: [],
    seekHelp: [
      'Your symptoms may be from an infection such as pneumonia',
      'These infections are serious and should be diagnosed and treated by your doctor',
    ],
    recommendProviders: true,
  },

  // Question 6
  chest_pain_q6: {
    id: 'chest_pain_q6',
    question: 'Do you cough up clear mucus and feel pain in your chest when you take a deep breath?',
    yesNext: 'chest_pain_viral_bronchitis',
    noNext: 'chest_pain_q7',
  },

  chest_pain_viral_bronchitis: {
    id: 'chest_pain_viral_bronchitis',
    question: '',
    diagnosis: 'Viral Bronchitis / Pleurisy',
    selfCare: [
      'Treat yourself with cold medicines and/or anti-inflammatory medicines',
    ],
    seekHelp: [
      'You may have viral bronchitis, and your pain may be from pleurisy, an irritation of the lining of the lung, or from hard coughing that causes pain in the muscles and chest wall',
      'See your doctor if the cough continues for more than a few days or if you develop a fever',
    ],
    recommendProducts: ['cold medicine', 'anti-inflammatory medicine'],
    recommendProviders: true,
  },

  // Question 7
  chest_pain_q7: {
    id: 'chest_pain_q7',
    question: 'Do you feel a sharp pain in one side of your chest when you take a deep breath?',
    yesNext: 'chest_pain_pleurisy',
    noNext: 'chest_pain_q8',
  },

  chest_pain_pleurisy: {
    id: 'chest_pain_pleurisy',
    question: '',
    diagnosis: 'Pleurisy',
    selfCare: [
      'Treat yourself with cold medicines and/or anti-inflammatory medicines',
    ],
    seekHelp: [
      'Your pain may be from pleurisy, an inflammation of the lining of the lung',
      'See your doctor if the cough continues for more than a few days or if you develop a fever',
    ],
    recommendProducts: ['cold medicine', 'anti-inflammatory medicine'],
    recommendProviders: true,
  },

  // Question 8
  chest_pain_q8: {
    id: 'chest_pain_q8',
    question: 'Do you have a shortness of breath, pressure in your chest and numbness in your hands or feet or around your lips?',
    yesNext: 'chest_pain_hyperventilation_1',
    noNext: 'chest_pain_q9',
  },

  chest_pain_hyperventilation_1: {
    id: 'chest_pain_hyperventilation_1',
    question: '',
    diagnosis: 'Hyperventilation',
    selfCare: [
      'Lie down, relax and try to slow your breathing',
      'Some doctors suggest breathing into a paper bag held loosely over your nose and mouth',
    ],
    seekHelp: [
      'These symptoms may be hyperventilation, an episode of over-breathing from exercise or emotions',
      'IF YOU HAVE A HEART PROBLEM, LUNG CONDITION OR ASTHMA, GO DIRECTLY TO THE HOSPITAL',
    ],
    recommendProviders: true,
  },

  // Question 9
  chest_pain_q9: {
    id: 'chest_pain_q9',
    question: 'Do you have a crushing pain in the middle of your chest or a squeezing pain in your chest and left upper arm, or severe shortness of breath or sweating and nausea?',
    yesNext: 'chest_pain_heart_attack',
    noNext: 'chest_pain_q10',
  },

  chest_pain_heart_attack: {
    id: 'chest_pain_heart_attack',
    question: '',
    diagnosis: 'EMERGENCY - Heart Attack',
    selfCare: [],
    seekHelp: [
      'EMERGENCY - CALL AN AMBULANCE RIGHT AWAY',
      'Your pain may be from a heart attack or myocardial infarction',
    ],
    recommendProviders: true,
  },

  // Question 10
  chest_pain_q10: {
    id: 'chest_pain_q10',
    question: 'Do you have a shortness of breath and chest discomfort?',
    yesNext: 'chest_pain_q11',
    noNext: 'chest_pain_q13',
  },

  // Question 11
  chest_pain_q11: {
    id: 'chest_pain_q11',
    question: 'Do you have pressure in your chest, shortness of breath and numbness in your hands or around the lips?',
    yesNext: 'chest_pain_hyperventilation_2',
    noNext: 'chest_pain_q12',
  },

  chest_pain_hyperventilation_2: {
    id: 'chest_pain_hyperventilation_2',
    question: '',
    diagnosis: 'Hyperventilation',
    selfCare: [
      'Lie down, relax and try to slow your breathing',
      'Some doctors suggest breathing into a paper bag held loosely over your nose and mouth',
    ],
    seekHelp: [
      'You may be hyperventilating',
      'IF YOU HAVE A HEART PROBLEM, LUNG CONDITION OR ASTHMA GO DIRECTLY TO THE HOSPITAL',
    ],
    recommendProviders: true,
  },

  // Question 12
  chest_pain_q12: {
    id: 'chest_pain_q12',
    question: 'Do you have a shortness of breath that has been increasing slowly?',
    yesNext: 'chest_pain_serious_problem',
    noNext: 'chest_pain_q13',
  },

  chest_pain_serious_problem: {
    id: 'chest_pain_serious_problem',
    question: '',
    diagnosis: 'Serious Problem - Heart Failure / Asthma / Pneumothorax',
    selfCare: [],
    seekHelp: [
      'You may have a serious problem, such as heart failure, asthma, pulmonary edema or a pneumothorax',
      'See your doctor right away',
    ],
    recommendProviders: true,
  },

  // Question 13
  chest_pain_q13: {
    id: 'chest_pain_q13',
    question: 'Do you have chest pain that occurs only when you swallow?',
    yesNext: 'chest_pain_gastritis',
    noNext: 'chest_pain_q14',
  },

  chest_pain_gastritis: {
    id: 'chest_pain_gastritis',
    question: '',
    diagnosis: 'Gastritis / Esophagitis / Hiatal Hernia',
    selfCare: [
      'Try an antacid, plus smaller, less spicy meals',
    ],
    seekHelp: [
      'Your pain may be irritation of the stomach or esophagus, called gastritis or esophagitis, or a hiatal hernia (a weakness in the diaphragm)',
      'See your doctor if the problem persists',
    ],
    recommendProducts: ['antacid'],
    recommendProviders: true,
  },

  // Question 14
  chest_pain_q14: {
    id: 'chest_pain_q14',
    question: 'Do you have a painful, blistering rash on your chest or back?',
    yesNext: 'chest_pain_shingles',
    noNext: 'chest_pain_q15',
  },

  chest_pain_shingles: {
    id: 'chest_pain_shingles',
    question: '',
    diagnosis: 'Shingles',
    selfCare: [],
    seekHelp: [
      'You may have a viral infection of the nerves and skin called shingles',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  // Question 15
  chest_pain_q15: {
    id: 'chest_pain_q15',
    question: 'Do you have pain in your back and the front of your chest?',
    yesNext: 'chest_pain_compression_fracture',
    noNext: 'chest_pain_ask_doctor_1',
  },

  chest_pain_compression_fracture: {
    id: 'chest_pain_compression_fracture',
    question: '',
    diagnosis: 'Compression Fracture',
    selfCare: [],
    seekHelp: [
      'Your pain may be from a compressed nerve, possibly from a compression fracture',
      'See your doctor promptly',
    ],
    recommendProviders: true,
  },

  chest_pain_ask_doctor_1: {
    id: 'chest_pain_ask_doctor_1',
    question: '',
    diagnosis: 'Chest Pain',
    selfCare: [],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // Question 16 (Persistent pain branch)
  chest_pain_q16: {
    id: 'chest_pain_q16',
    question: 'Do you have a shortness of breath and chest discomfort?',
    yesNext: 'chest_pain_q23',
    noNext: 'chest_pain_q17',
  },

  // Question 17
  chest_pain_q17: {
    id: 'chest_pain_q17',
    question: 'Do you have pain in your chest around the edges of your breastbone?',
    yesNext: 'chest_pain_costochondritis',
    noNext: 'chest_pain_q18',
  },

  chest_pain_costochondritis: {
    id: 'chest_pain_costochondritis',
    question: '',
    diagnosis: 'Costochondritis',
    selfCare: [
      'Use an anti-inflammatory medicine',
      'Heat may help the discomfort, as well',
    ],
    seekHelp: [
      'You may have costochondritis, an inflammation along the edges of your breastbone or sternum',
      'See your doctor if the pain does not improve with these simple treatments',
    ],
    recommendProducts: ['anti-inflammatory medicine'],
    recommendProviders: true,
  },

  // Question 18
  chest_pain_q18: {
    id: 'chest_pain_q18',
    question: 'Do you have episodes of pressure under the breastbone when you are eating or doing something or exposed to cold air?',
    yesNext: 'chest_pain_angina',
    noNext: 'chest_pain_q19',
  },

  chest_pain_angina: {
    id: 'chest_pain_angina',
    question: '',
    diagnosis: 'Angina',
    selfCare: [],
    seekHelp: [
      'Your pain may be from a heart problem called angina',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  // Question 19
  chest_pain_q19: {
    id: 'chest_pain_q19',
    question: 'Do you have a burning or pressure sensation in your chest or upper stomach when you eat large meals at night?',
    yesNext: 'chest_pain_hiatal_hernia',
    noNext: 'chest_pain_q20',
  },

  chest_pain_hiatal_hernia: {
    id: 'chest_pain_hiatal_hernia',
    question: '',
    diagnosis: 'Hiatal Hernia',
    selfCare: [
      'Eat small meals, especially at night, and use a simple antacid to help reduce the discomfort',
      'Sleeping on two or three pillows, a foam wedge, or raising the head of your bed can also help',
    ],
    seekHelp: [
      'You may have a hiatal hernia, a common problem in which the top of the stomach is pushed into the lower chest after eating',
      'See your doctor',
    ],
    recommendProducts: ['antacid'],
    recommendProviders: true,
  },

  // Question 20
  chest_pain_q20: {
    id: 'chest_pain_q20',
    question: 'Do you have a short period of severe pain under your breastbone or near the upper right side of your abdomen, and do you have burning, belching, or bloating of your stomach after you eat a fatty or greasy meal?',
    yesNext: 'chest_pain_gallbladder',
    noNext: 'chest_pain_q21',
  },

  chest_pain_gallbladder: {
    id: 'chest_pain_gallbladder',
    question: '',
    diagnosis: 'Gallbladder Problem',
    selfCare: [
      'Eat fewer fatty meals and stay away from cabbage, onions, broccoli and similar vegetables',
    ],
    seekHelp: [
      'The pain you have may be from your gallbladder',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  // Question 21
  chest_pain_q21: {
    id: 'chest_pain_q21',
    question: 'Does the pain in your chest or the burning sensation go away when you eat?',
    yesNext: 'chest_pain_ulcer',
    noNext: 'chest_pain_q22',
  },

  chest_pain_ulcer: {
    id: 'chest_pain_ulcer',
    question: '',
    diagnosis: 'Ulcer / Esophageal Irritation',
    selfCare: [
      'Eat smaller, less spicy meals',
      'Use an antacid',
    ],
    seekHelp: [
      'You may have an ulcer, irritation of the esophagus or spasm of the muscles of the esophagus',
      'If this does not help, see your doctor',
    ],
    recommendProducts: ['antacid'],
    recommendProviders: true,
  },

  // Question 22
  chest_pain_q22: {
    id: 'chest_pain_q22',
    question: 'Do you have a consistent or sharp, shooting pains after weeks or months of having a painful blistered rash on your chest?',
    yesNext: 'chest_pain_postherpetic',
    noNext: 'chest_pain_q23',
  },

  chest_pain_postherpetic: {
    id: 'chest_pain_postherpetic',
    question: '',
    diagnosis: 'Post-Herpetic Neuralgia',
    selfCare: [],
    seekHelp: [
      'Your pain may be post-herpetic neuralgia, a condition that may remain after the shingles infection',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  // Question 23
  chest_pain_q23: {
    id: 'chest_pain_q23',
    question: 'Do you cough up a lot of mucus and have episodes of wheezing?',
    yesNext: 'chest_pain_asthma',
    noNext: 'chest_pain_q24',
  },

  chest_pain_asthma: {
    id: 'chest_pain_asthma',
    question: '',
    diagnosis: 'Asthma',
    selfCare: [],
    seekHelp: [
      'Your chest discomfort and shortness of breath may be from asthma',
      'See your doctor right away',
      'Asthma can be a serious disorder and cause rapid and extreme changes in breathing',
      'But it is very treatable',
    ],
    recommendProviders: true,
  },

  // Question 24
  chest_pain_q24: {
    id: 'chest_pain_q24',
    question: 'Do you cough up a lot of mucus, and has your cough lasted for a long time?',
    yesNext: 'chest_pain_chronic_bronchitis',
    noNext: 'chest_pain_q25',
  },

  chest_pain_chronic_bronchitis: {
    id: 'chest_pain_chronic_bronchitis',
    question: '',
    diagnosis: 'Chronic Bronchitis',
    selfCare: [
      'STOP SMOKING and protect your lungs from dust and fumes',
    ],
    seekHelp: [
      'Your discomfort and shortness of breath may be from chronic bronchitis, especially if you smoke',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  // Question 25
  chest_pain_q25: {
    id: 'chest_pain_q25',
    question: 'Do you have a shortness of breath that has increased slowly for years, and have you been exposed to years of smoke, dust and fumes?',
    yesNext: 'chest_pain_emphysema',
    noNext: 'chest_pain_q26',
  },

  chest_pain_emphysema: {
    id: 'chest_pain_emphysema',
    question: '',
    diagnosis: 'Emphysema',
    selfCare: [
      'STOP SMOKING and protect your lungs from dust and fumes',
    ],
    seekHelp: [
      'Emphysema may be the cause of your problem',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  // Question 26
  chest_pain_q26: {
    id: 'chest_pain_q26',
    question: 'Do you have fevers, cough, night sweats, or are you coughing up mucus mixed with blood?',
    yesNext: 'chest_pain_tuberculosis_cancer',
    noNext: 'chest_pain_q27',
  },

  chest_pain_tuberculosis_cancer: {
    id: 'chest_pain_tuberculosis_cancer',
    question: '',
    diagnosis: 'Tuberculosis / Fungal Infection / Lung Cancer',
    selfCare: [
      'STOP SMOKING and protect your lungs from dust and fumes',
    ],
    seekHelp: [
      'You may have an infectious illness, such as tuberculosis, or a fungal infection',
      'A more serious problem, such as AIDS or lung cancer, could also be the cause',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  // Question 27
  chest_pain_q27: {
    id: 'chest_pain_q27',
    question: 'Do you have pressure in your chest and episodes of shortness of breath, and numbness in your hands or fingers or around your mouth?',
    yesNext: 'chest_pain_hyperventilation_3',
    noNext: 'chest_pain_q28',
  },

  chest_pain_hyperventilation_3: {
    id: 'chest_pain_hyperventilation_3',
    question: '',
    diagnosis: 'Hyperventilation',
    selfCare: [
      'Relaxing, lying down, and breathing into a paper bag held loosely over your mouth and nose can help reverse the problem',
    ],
    seekHelp: [
      'Hyperventilation can cause these symptoms',
      'Consult your doctor',
    ],
    recommendProviders: true,
  },

  // Question 28
  chest_pain_q28: {
    id: 'chest_pain_q28',
    question: 'Do you have headaches, fever, cough, sore throat, loss of smell or taste, weakness, or shortness of breath, or have recently traveled to another country or been in contact with a sick person?',
    yesNext: 'chest_pain_covid',
    noNext: 'chest_pain_ask_doctor_2',
  },

  chest_pain_covid: {
    id: 'chest_pain_covid',
    question: '',
    diagnosis: 'Possible COVID-19',
    selfCare: [
      'Isolate',
      'Wear a mask',
    ],
    seekHelp: [
      'COVID-19 may be responsible',
      'Seek testing or medical advice',
    ],
    recommendProviders: true,
  },

  chest_pain_ask_doctor_2: {
    id: 'chest_pain_ask_doctor_2',
    question: '',
    diagnosis: 'Chest Pain',
    selfCare: [],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // Question 29 (Child branch)
  chest_pain_q29: {
    id: 'chest_pain_q29',
    question: 'Does the child have fever?',
    yesNext: 'chest_pain_child_fever',
    noNext: 'chest_pain_q30',
  },

  chest_pain_child_fever: {
    id: 'chest_pain_child_fever',
    question: '',
    diagnosis: 'Bronchitis / Pneumonia / Bronchiolitis',
    selfCare: [],
    seekHelp: [
      'These symptoms may represent bronchitis, or if there is a higher fever, pneumonia, or if there is shortness of breath, bronchiolitis',
      'These symptoms may represent pneumonia are serious infections that should be seen by your doctor right away',
    ],
    recommendProviders: true,
  },

  // Question 30
  chest_pain_q30: {
    id: 'chest_pain_q30',
    question: 'Does the child have a sharp pain in the chest when taking a deep breath?',
    yesNext: 'chest_pain_child_pleurisy',
    noNext: 'chest_pain_q31',
  },

  chest_pain_child_pleurisy: {
    id: 'chest_pain_child_pleurisy',
    question: '',
    diagnosis: 'Pleurisy',
    selfCare: [
      'Often, aspirin or ibuprofen will cure the problem',
      'Do NOT give aspirin without consulting your doctor',
    ],
    seekHelp: [
      'This may be from pleurisy, an inflammation of the lining around the lung',
      'Have this checked by your doctor',
    ],
    recommendProducts: ['ibuprofen'],
    recommendProviders: true,
  },

  // Question 31
  chest_pain_q31: {
    id: 'chest_pain_q31',
    question: 'Does the child have a shortness of breath and pain in one side of the chest?',
    yesNext: 'chest_pain_child_pneumothorax',
    noNext: 'chest_pain_q32',
  },

  chest_pain_child_pneumothorax: {
    id: 'chest_pain_child_pneumothorax',
    question: '',
    diagnosis: 'Pneumothorax',
    selfCare: [],
    seekHelp: [
      'Rarely, air will leak from a lung to fill the chest cavity, making it difficult to breathe',
      'This is called a pneumothorax',
      'Have this checked by your doctor right away',
      'Treatment may require hospitalization and a tube placed in the chest to remove the air',
    ],
    recommendProviders: true,
  },

  // Question 32
  chest_pain_q32: {
    id: 'chest_pain_q32',
    question: 'Does the child have shortness of breath, chest discomfort and numbness in the hands, or does the child\'s breathing sound choked or wheezy?',
    yesNext: 'chest_pain_child_hyperventilation_asthma',
    noNext: 'chest_pain_q33',
  },

  chest_pain_child_hyperventilation_asthma: {
    id: 'chest_pain_child_hyperventilation_asthma',
    question: '',
    diagnosis: 'Hyperventilation / Asthma / Epiglottitis',
    selfCare: [],
    seekHelp: [
      'Hyperventilation (over breathing) can cause shortness of breath, numb hands and chest pressure',
      'Asthma or epiglottitis may cause a wheezing or choking sound',
      'Asthma and epiglottitis can be medical emergencies',
      'See your doctor right away',
      'Hyperventilation is not serious. But it may be a result of asthma',
    ],
    recommendProviders: true,
  },

  // Question 33
  chest_pain_q33: {
    id: 'chest_pain_q33',
    question: 'Does the child have a painful blistering rash?',
    yesNext: 'chest_pain_child_chickenpox',
    noNext: 'chest_pain_q34',
  },

  chest_pain_child_chickenpox: {
    id: 'chest_pain_child_chickenpox',
    question: '',
    diagnosis: 'Chickenpox',
    selfCare: [
      'Analgesics, such as acetaminophen or ibuprofen, may help the discomfort',
    ],
    seekHelp: [
      'This rash is often from chickenpox, a viral infection that will affect other areas of skin as well',
      'If the redness seems to be spreading, see your doctor',
    ],
    recommendProducts: ['acetaminophen', 'ibuprofen'],
    recommendProviders: true,
  },

  // Question 34
  chest_pain_q34: {
    id: 'chest_pain_q34',
    question: 'Does the child have pain in the front of the chest, around the border of the ribs and breastbone after doing something?',
    yesNext: 'chest_pain_child_costochondritis',
    noNext: 'chest_pain_child_ask_doctor',
  },

  chest_pain_child_costochondritis: {
    id: 'chest_pain_child_costochondritis',
    question: '',
    diagnosis: 'Costochondritis',
    selfCare: [
      'Heat, aspirin or ibuprofen is the treatment of choice',
      'Do NOT give aspirin without consulting your doctor',
    ],
    seekHelp: [
      'This may be from costochondritis, an inflammation of the joints in the chest',
      'See your doctor if the pain is severe or if it does not improve with these medicines',
    ],
    recommendProducts: ['ibuprofen'],
    recommendProviders: true,
  },

  chest_pain_child_ask_doctor: {
    id: 'chest_pain_child_ask_doctor',
    question: '',
    diagnosis: 'Child Chest Pain',
    selfCare: [],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },
};
