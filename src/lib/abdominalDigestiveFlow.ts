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

export const abdominalDigestiveFlow: Record<string, DiagnosisStep> = {
  // ENTRY POINT
  'abdominal-digestive': {
    id: 'abdominal-digestive',
    question: 'Do you have abdominal pain?',
    yesNext: 'abdominal_pain_q1',
    noNext: 'abdominal_digestive_nausea_check',
  },

  abdominal_digestive_nausea_check: {
    id: 'abdominal_digestive_nausea_check',
    question: 'Do you have nausea and vomiting?',
    yesNext: 'nausea_vomiting_start',
    noNext: 'abdominal_digestive_diarrhea_check',
  },

  abdominal_digestive_diarrhea_check: {
    id: 'abdominal_digestive_diarrhea_check',
    question: 'Do you have diarrhea and elimination problems?',
    yesNext: 'diarrhea_start',
    noNext: 'abdominal_digestive_no_match',
  },

  abdominal_digestive_no_match: {
    id: 'abdominal_digestive_no_match',
    question: '',
    diagnosis: 'No Specific Abdominal/Digestive Problem Identified',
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

  // ========================================
  // ABDOMINAL PAIN GUIDE (29 Questions)
  // ========================================

  abdominal_pain_q1: {
    id: 'abdominal_pain_q1',
    question: 'Do you have pain in your stomach that does not go away within a short time?',
    yesNext: 'abdominal_pain_q14',
    noNext: 'abdominal_pain_q2',
  },

  abdominal_pain_q2: {
    id: 'abdominal_pain_q2',
    question: 'Do you have severe dull pain in your stomach that is constant, stabbing or cramping?',
    yesNext: 'abdominal_pain_q3',
    noNext: 'abdominal_pain_q7',
  },

  abdominal_pain_q3: {
    id: 'abdominal_pain_q3',
    question: 'Are you vomiting blood, passing black, sticky, foul-smelling stools, having tenderness in your stomach, passing loose watery stools mixed with blood, having a temperature above 101°F (38.3°C), having a history of diverticulosis or previous abdominal surgery, or are you pregnant or think you might be pregnant?',
    yesNext: 'abdominal_pain_emergency',
    noNext: 'abdominal_pain_q4',
  },

  abdominal_pain_emergency: {
    id: 'abdominal_pain_emergency',
    question: '',
    diagnosis: 'EMERGENCY: Serious Abdominal Problem',
    selfCare: [
      'CALL YOUR DOCTOR RIGHT AWAY OR GO TO THE HOSPITAL',
      'Do not eat or drink anything',
      'Rest in comfortable position',
    ],
    seekHelp: [
      'You probably have a serious problem',
      'May have APPENDICITIS',
      'May have INFECTIOUS DIARRHEA',
      'May have BLEEDING FROM THE BOWELS',
      'May have PERFORATED APPENDIX, DIVERTICULA or ULCER',
      'May have MISCARRIAGE or ECTOPIC PREGNANCY',
      'May have PANCREATITIS',
      'May have BOWEL BLOCKAGE',
      'Immediate medical attention required',
    ],
  },

  abdominal_pain_q4: {
    id: 'abdominal_pain_q4',
    question: 'Do you have stomach pain that starts on the right upper abdomen or after you eat a fatty or greasy meal and go through to your back?',
    yesNext: 'abdominal_pain_gallstones',
    noNext: 'abdominal_pain_q5',
  },

  abdominal_pain_gallstones: {
    id: 'abdominal_pain_gallstones',
    question: '',
    diagnosis: 'Possible Gallstones or Gallbladder Infection',
    selfCare: [
      'See your doctor promptly',
      'Avoid fatty and greasy meals',
      'Rest',
    ],
    seekHelp: [
      'You may have GALLSTONES or an INFECTION of the gallbladder',
      'Medical evaluation needed',
      'May require treatment or surgery',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q5: {
    id: 'abdominal_pain_q5',
    question: 'Do you have blood in your urine or sharp, stabbing pain with a burning sensation that starts in your back near the ribs and moves down toward the groin, with episodes of severe pain that come and go?',
    yesNext: 'abdominal_pain_kidney',
    noNext: 'abdominal_pain_q6',
  },

  abdominal_pain_kidney: {
    id: 'abdominal_pain_kidney',
    question: '',
    diagnosis: 'Possible Kidney Stone, Tumor, or Infection',
    selfCare: [
      'See your doctor promptly',
      'Drink plenty of water',
      'Use pain relievers',
    ],
    seekHelp: [
      'Your pain may be from a KIDNEY STONE or TUMOR',
      'If you have a fever, you may also have a KIDNEY or BLADDER INFECTION',
      'Medical evaluation needed',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q6: {
    id: 'abdominal_pain_q6',
    question: 'Have you ever had blood or mucus in your stool?',
    yesNext: 'abdominal_pain_inflammatory_bowel',
    noNext: 'abdominal_pain_q7',
  },

  abdominal_pain_inflammatory_bowel: {
    id: 'abdominal_pain_inflammatory_bowel',
    question: '',
    diagnosis: 'Possible Ulcerative Colitis, Crohn\'s Disease, or Infection',
    selfCare: [
      'See your doctor',
      'Keep hydrated',
      'Monitor symptoms',
    ],
    seekHelp: [
      'This may be from ULCERATIVE COLITIS or from CROHN\'S DISEASE',
      'Inflammatory diseases of the colon or large intestine',
      'An INFECTION can also cause bloody diarrhea',
      'Medical evaluation needed',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q7: {
    id: 'abdominal_pain_q7',
    question: 'Do you have a mild ache or burning pain in your upper abdomen, or cramping pain that comes and goes?',
    yesNext: 'abdominal_pain_q8',
    noNext: 'abdominal_pain_q11',
  },

  abdominal_pain_q8: {
    id: 'abdominal_pain_q8',
    question: 'Do you have a fever, diarrhea, body aches, chills, nausea or vomiting?',
    yesNext: 'abdominal_pain_gastroenteritis',
    noNext: 'abdominal_pain_q9',
  },

  abdominal_pain_gastroenteritis: {
    id: 'abdominal_pain_gastroenteritis',
    question: '',
    diagnosis: 'Gastroenteritis (Stomach Flu)',
    selfCare: [
      'Use fever-reducing medicines',
      'Do not give children aspirin without consulting your doctor',
      'Stay hydrated',
      'Rest',
    ],
    seekHelp: [
      'Call your doctor if you see any blood or mucus in the diarrhea',
      'Call your doctor if you have excessive diarrhea',
      'Call your doctor if your child has signs of dehydration: lethargy, dry mouth, decreased urination',
      'Severe cases can lead to dehydration in infants and young children',
    ],
    recommendProducts: ['fever reducers', 'oral rehydration solution'],
    recommendProviders: true,
  },

  abdominal_pain_q9: {
    id: 'abdominal_pain_q9',
    question: 'Has it been several days or more since you last passed stool?',
    yesNext: 'abdominal_pain_constipation',
    noNext: 'abdominal_pain_q10',
  },

  abdominal_pain_constipation: {
    id: 'abdominal_pain_constipation',
    question: '',
    diagnosis: 'Constipation',
    selfCare: [
      'Try a bulk-forming laxative',
      'Children should be given a glycerin suppository for a laxative',
      'Increase fiber and water intake',
      'Exercise regularly',
    ],
    seekHelp: [
      'CONSTIPATION may be the source of your discomfort',
      'Occasionally a child will hold a bowel movement because of pain from a HEMORRHOID or an ANAL FISSURE',
      'See your doctor if the pain or constipation continues',
    ],
    recommendProducts: ['bulk-forming laxative', 'glycerin suppository'],
    recommendProviders: true,
  },

  abdominal_pain_q10: {
    id: 'abdominal_pain_q10',
    question: 'Do you have a pain or burning sensation in your stomach that goes away when you eat?',
    yesNext: 'abdominal_pain_gastritis_ulcer',
    noNext: 'abdominal_pain_q11',
  },

  abdominal_pain_gastritis_ulcer: {
    id: 'abdominal_pain_gastritis_ulcer',
    question: '',
    diagnosis: 'Possible Gastritis or Ulcer',
    selfCare: [
      'Try an antacid on a regular basis',
      'Avoid spicy and acidic foods',
      'Eat smaller meals',
      'Avoid NSAIDs if possible',
    ],
    seekHelp: [
      'This may be from simple GASTRITIS, an irritation of the stomach, or from an ULCER',
      'See your doctor if this is ineffective or if the pain comes back quickly',
    ],
    recommendProducts: ['antacids'],
    recommendProviders: true,
  },

  abdominal_pain_q11: {
    id: 'abdominal_pain_q11',
    question: 'Are you a woman with a vaginal discharge and constant pain in the lower abdomen?',
    yesNext: 'abdominal_pain_pelvic_infection',
    noNext: 'abdominal_pain_q12',
  },

  abdominal_pain_pelvic_infection: {
    id: 'abdominal_pain_pelvic_infection',
    question: '',
    diagnosis: 'Possible Pelvic Infection',
    selfCare: [
      'See your doctor',
      'Do not delay treatment',
    ],
    seekHelp: [
      'A dull, constant pain accompanied by a discharge may be from an INFECTION around your ovaries, uterus and fallopian tubes',
      'This condition requires an antibiotic',
      'Medical evaluation needed',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q12: {
    id: 'abdominal_pain_q12',
    question: 'Do you have pain in your lower abdomen that gets worse when you urinate?',
    yesNext: 'abdominal_pain_cystitis',
    noNext: 'abdominal_pain_q13',
  },

  abdominal_pain_cystitis: {
    id: 'abdominal_pain_cystitis',
    question: '',
    diagnosis: 'Possible Urinary Tract Infection (Cystitis)',
    selfCare: [
      'See your doctor promptly',
      'Drink plenty of water',
      'Urinate frequently',
    ],
    seekHelp: [
      'Infection of the urinary tract, CYSTITIS, can be painful and cause abdominal discomfort',
      'Medical evaluation and treatment needed',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q13: {
    id: 'abdominal_pain_q13',
    question: 'Are you a child under 2 years of age with constipation who passes large amounts of stool?',
    yesNext: 'abdominal_pain_hirschsprung',
    noNext: 'abdominal_pain_doctor',
  },

  abdominal_pain_hirschsprung: {
    id: 'abdominal_pain_hirschsprung',
    question: '',
    diagnosis: 'Possible Hirschsprung\'s Disease',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'This could be due to a problem with the wall of the large intestine, called HIRSCHSPRUNG\'S DISEASE',
      'Medical evaluation needed',
    ],
    recommendProviders: true,
  },

  abdominal_pain_doctor: {
    id: 'abdominal_pain_doctor',
    question: '',
    diagnosis: 'Abdominal Pain - Consult Healthcare Provider',
    selfCare: [
      'Monitor your symptoms',
      'Rest',
      'Avoid heavy meals',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q14: {
    id: 'abdominal_pain_q14',
    question: 'Does your pain become worse with eating?',
    yesNext: 'abdominal_pain_q15',
    noNext: 'abdominal_pain_q23',
  },

  abdominal_pain_q15: {
    id: 'abdominal_pain_q15',
    question: 'Do you feel pressure in your upper abdomen, especially when you lie down at night?',
    yesNext: 'abdominal_pain_hiatal_hernia',
    noNext: 'abdominal_pain_q16',
  },

  abdominal_pain_hiatal_hernia: {
    id: 'abdominal_pain_hiatal_hernia',
    question: '',
    diagnosis: 'Possible Hiatal Hernia',
    selfCare: [
      'Make an appointment with your doctor',
      'Eat smaller meals, especially at night',
      'Use two or three pillows, a foam wedge, or raise the head of your bed',
      'Avoid lying down after eating',
    ],
    seekHelp: [
      'Your problem may be a HIATAL HERNIA',
      'Medical evaluation recommended',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q16: {
    id: 'abdominal_pain_q16',
    question: 'Do you have stomach pain that goes away when you eat or take antacids?',
    yesNext: 'abdominal_pain_heartburn',
    noNext: 'abdominal_pain_q17',
  },

  abdominal_pain_heartburn: {
    id: 'abdominal_pain_heartburn',
    question: '',
    diagnosis: 'Possible Gastritis, Ulcer, or Heartburn',
    selfCare: [
      'Use antacids',
      'Eat smaller meals',
      'Avoid spicy, fatty, and acidic foods',
    ],
    seekHelp: [
      'Your pain may be from GASTRITIS, an ULCER or HEARTBURN',
      'All are irritations of the stomach and esophagus',
      'If these do not take care of the problem, see your doctor',
    ],
    recommendProducts: ['antacids'],
    recommendProviders: true,
  },

  abdominal_pain_q17: {
    id: 'abdominal_pain_q17',
    question: 'Do you have sharp stomach pain that is severe or after you eat a fatty or greasy meal?',
    yesNext: 'abdominal_pain_gallbladder',
    noNext: 'abdominal_pain_q18',
  },

  abdominal_pain_gallbladder: {
    id: 'abdominal_pain_gallbladder',
    question: '',
    diagnosis: 'Possible Gallstones or Cholecystitis',
    selfCare: [
      'See your doctor',
      'Avoid fatty and greasy foods',
    ],
    seekHelp: [
      'Your pain may be from GALLSTONES or CHOLECYSTITIS (infection of the gallbladder)',
      'Medical evaluation needed',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q18: {
    id: 'abdominal_pain_q18',
    question: 'Do you have stomach pain that gets worse with eating, or alternating episodes of loose and hard stools?',
    yesNext: 'abdominal_pain_ibs',
    noNext: 'abdominal_pain_q19',
  },

  abdominal_pain_ibs: {
    id: 'abdominal_pain_ibs',
    question: '',
    diagnosis: 'Possible Irritable Bowel Syndrome (Spastic Colon)',
    selfCare: [
      'Try a diet high in soluble fiber for one to two weeks',
      'Reduce your stress',
      'Start to exercise',
      'Avoid trigger foods',
    ],
    seekHelp: [
      'Your pain may be from IRRITABLE BOWEL SYNDROME, also known as SPASTIC COLON',
      'If you do not improve, check with your doctor',
    ],
    recommendProducts: ['fiber supplements'],
    recommendProviders: true,
  },

  abdominal_pain_q19: {
    id: 'abdominal_pain_q19',
    question: 'Do you have multiple soft or diarrhea-like stools each day that are mixed with mucus or blood?',
    yesNext: 'abdominal_pain_crohns_colitis',
    noNext: 'abdominal_pain_q20',
  },

  abdominal_pain_crohns_colitis: {
    id: 'abdominal_pain_crohns_colitis',
    question: '',
    diagnosis: 'Possible Crohn\'s Disease or Ulcerative Colitis',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'You may have a more serious bowel problem causing ulcers to form in the colon',
      'CROHN\'S DISEASE or ULCERATIVE COLITIS',
      'All of these problems are treatable',
      'Medical evaluation needed',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q20: {
    id: 'abdominal_pain_q20',
    question: 'Do you have episodes of recurrent intense stomach pain with fever?',
    yesNext: 'abdominal_pain_diverticulitis',
    noNext: 'abdominal_pain_q21',
  },

  abdominal_pain_diverticulitis: {
    id: 'abdominal_pain_diverticulitis',
    question: '',
    diagnosis: 'URGENT: Possible Diverticulitis',
    selfCare: [
      'Call your doctor right away',
    ],
    seekHelp: [
      'You may have DIVERTICULITIS, an infection of small pockets in the colon',
      'URGENT: Any infection of the abdomen can be serious',
      'Immediate medical attention required',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q21: {
    id: 'abdominal_pain_q21',
    question: 'Have you ever noticed blood in or on your stool?',
    yesNext: 'abdominal_pain_rectal_bleeding',
    noNext: 'abdominal_pain_q22',
  },

  abdominal_pain_rectal_bleeding: {
    id: 'abdominal_pain_rectal_bleeding',
    question: '',
    diagnosis: 'Rectal Bleeding - Medical Evaluation Needed',
    selfCare: [
      'Check with your doctor as soon as possible',
    ],
    seekHelp: [
      'The blood you see may be from a bleeding HEMORRHOID',
      'Or from a bleeding POLYP',
      'Or from CANCER of the colon',
      'Medical evaluation needed',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q22: {
    id: 'abdominal_pain_q22',
    question: 'Do you have discomfort in your stomach and notice that you must strain when stooling?',
    yesNext: 'abdominal_pain_constipation_strain',
    noNext: 'abdominal_pain_q23',
  },

  abdominal_pain_constipation_strain: {
    id: 'abdominal_pain_constipation_strain',
    question: '',
    diagnosis: 'Constipation',
    selfCare: [
      'Use a simple bulk-forming laxative',
      'An enema may be helpful when you are uncomfortable',
      'Use no more than two to three times per week',
      'Increase fiber and water',
    ],
    seekHelp: [
      'Your discomfort is probably from CONSTIPATION',
      'See doctor if symptoms persist',
    ],
    recommendProducts: ['bulk-forming laxative'],
    recommendProviders: true,
  },

  abdominal_pain_q23: {
    id: 'abdominal_pain_q23',
    question: 'Do you have a low appetite and weight loss (between 10 and 15 pounds or 4.5-6.8kg) over the past few months?',
    yesNext: 'abdominal_pain_weight_loss',
    noNext: 'abdominal_pain_q24',
  },

  abdominal_pain_weight_loss: {
    id: 'abdominal_pain_weight_loss',
    question: '',
    diagnosis: 'Unexplained Weight Loss - See Doctor',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'Weight loss can be a sign of a serious condition, such as CANCER',
      'Medical evaluation needed',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q24: {
    id: 'abdominal_pain_q24',
    question: 'Does your skin or the whites of your eyes appear yellow, or is your urine dark?',
    yesNext: 'abdominal_pain_jaundice',
    noNext: 'abdominal_pain_q25',
  },

  abdominal_pain_jaundice: {
    id: 'abdominal_pain_jaundice',
    question: '',
    diagnosis: 'Possible Hepatitis or Liver Infection',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'You may have a serious infection of the liver such as VIRAL HEPATITIS',
      'Medical evaluation needed',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q25: {
    id: 'abdominal_pain_q25',
    question: 'Have you had stomach pain together with extreme tiredness, fever or a sore throat?',
    yesNext: 'abdominal_pain_mono',
    noNext: 'abdominal_pain_q26',
  },

  abdominal_pain_mono: {
    id: 'abdominal_pain_mono',
    question: '',
    diagnosis: 'Possible Mononucleosis or Viral Infection',
    selfCare: [
      'See your doctor',
      'Rest',
      'Take medicine to treat the symptoms',
    ],
    seekHelp: [
      'You may have MONONUCLEOSIS ("MONO") or a similar VIRAL INFECTION',
      'Medical evaluation needed',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q26: {
    id: 'abdominal_pain_q26',
    question: 'Do you have abdominal discomfort and bloating that get worse when you take milk or wheat products?',
    yesNext: 'abdominal_pain_intolerance',
    noNext: 'abdominal_pain_q27',
  },

  abdominal_pain_intolerance: {
    id: 'abdominal_pain_intolerance',
    question: '',
    diagnosis: 'Possible Food Intolerance (Lactose or Celiac Disease)',
    selfCare: [
      'Do not eat the foods that cause these symptoms',
      'Medicine is available to "pre-digest" milk so people with lactose intolerance can still drink milk',
    ],
    seekHelp: [
      'Your problem may be an inability to absorb some foods, MALABSORPTION',
      'Or a LACTOSE or WHEAT INTOLERANCE (CELIAC DISEASE)',
    ],
    recommendProducts: ['lactase enzyme supplements'],
    recommendProviders: true,
  },

  abdominal_pain_q27: {
    id: 'abdominal_pain_q27',
    question: 'Do you pass yellow and greasy stools that float in the toilet?',
    yesNext: 'abdominal_pain_pancreatic',
    noNext: 'abdominal_pain_q28',
  },

  abdominal_pain_pancreatic: {
    id: 'abdominal_pain_pancreatic',
    question: '',
    diagnosis: 'Possible Pancreatic Insufficiency',
    selfCare: [
      'Call your doctor',
    ],
    seekHelp: [
      'Your pancreas may not be producing enzymes, a condition called PANCREATIC INSUFFICIENCY',
      'Your doctor may ask for a sample of your bowel movements to confirm pancreatic insufficiency',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q28: {
    id: 'abdominal_pain_q28',
    question: 'Do you pass excessive, very foul-smelling gas and sometimes pass loose stools?',
    yesNext: 'abdominal_pain_parasitic',
    noNext: 'abdominal_pain_q29',
  },

  abdominal_pain_parasitic: {
    id: 'abdominal_pain_parasitic',
    question: '',
    diagnosis: 'Possible Parasitic Infection or Malabsorption',
    selfCare: [
      'See your doctor',
      'Do not drink directly out of mountain streams',
      'Make sure chicken is well cooked to prevent salmonella contamination',
    ],
    seekHelp: [
      'You might have a parasitic infection called GIARDIASIS',
      'Other BOWEL INFECTIONS are possible as well',
      'MALABSORPTION may also cause these symptoms',
    ],
    recommendProviders: true,
  },

  abdominal_pain_q29: {
    id: 'abdominal_pain_q29',
    question: 'Do you have unexplained headaches, stomach pain, reduced working memory, or weakness, and exposure to old paint, batteries?',
    yesNext: 'abdominal_pain_lead_poisoning',
    noNext: 'abdominal_pain_final_doctor',
  },

  abdominal_pain_lead_poisoning: {
    id: 'abdominal_pain_lead_poisoning',
    question: '',
    diagnosis: 'Possible Lead Poisoning',
    selfCare: [
      'Seek medical evaluation as soon as possible',
    ],
    seekHelp: [
      'Lead poisoning may be responsible',
      'Blood lead testing and exposure assessment needed',
    ],
    recommendProviders: true,
  },

  abdominal_pain_final_doctor: {
    id: 'abdominal_pain_final_doctor',
    question: '',
    diagnosis: 'Abdominal Pain - Consult Healthcare Provider',
    selfCare: [
      'Monitor your symptoms',
      'Keep symptom diary',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },

  // ========================================
  // NAUSEA AND VOMITING GUIDE (21 Questions)
  // ========================================

  nausea_vomiting_start: {
    id: 'nausea_vomiting_start',
    question: 'Are you or the person a child?',
    yesNext: 'nausea_child_q17',
    noNext: 'nausea_adult_q2',
  },

  // ADULT NAUSEA/VOMITING
  nausea_adult_q2: {
    id: 'nausea_adult_q2',
    question: 'Do you have a fever?',
    yesNext: 'nausea_adult_q3',
    noNext: 'nausea_adult_q9',
  },

  nausea_adult_q3: {
    id: 'nausea_adult_q3',
    question: 'Do you have fever, nausea, vomiting and cold symptoms?',
    yesNext: 'nausea_adult_viral_gastro',
    noNext: 'nausea_adult_q4',
  },

  nausea_adult_viral_gastro: {
    id: 'nausea_adult_viral_gastro',
    question: '',
    diagnosis: 'Viral Gastroenteritis (Stomach Flu)',
    selfCare: [
      'Use medicine, such as an antidiarrheal, to help relieve your symptoms',
      'Stay hydrated',
      'Rest',
    ],
    seekHelp: [
      'If symptoms worsen or persist',
      'If unable to keep fluids down',
    ],
    recommendProducts: ['antidiarrheal medication', 'oral rehydration solution'],
    recommendProviders: true,
  },

  nausea_adult_q4: {
    id: 'nausea_adult_q4',
    question: 'Do you have vomiting, loose watery stools, severe weakness, or unexplained bleeding or have recently traveled to another country or been in contact with a sick person?',
    yesNext: 'nausea_adult_ebola',
    noNext: 'nausea_adult_q5',
  },

  nausea_adult_ebola: {
    id: 'nausea_adult_ebola',
    question: '',
    diagnosis: 'EMERGENCY: Possible Ebola Virus Disease',
    selfCare: [
      'EMERGENCY: Isolate and seek immediate medical care',
    ],
    seekHelp: [
      'Ebola Virus Disease may be responsible',
      'Isolate immediately',
      'Seek immediate medical care',
    ],
  },

  nausea_adult_q5: {
    id: 'nausea_adult_q5',
    question: 'Do you have sudden severe watery stools with vomiting and signs of dehydration?',
    yesNext: 'nausea_adult_cholera',
    noNext: 'nausea_adult_q6',
  },

  nausea_adult_cholera: {
    id: 'nausea_adult_cholera',
    question: '',
    diagnosis: 'URGENT: Possible Cholera',
    selfCare: [
      'Start oral rehydration immediately',
      'Seek urgent medical care',
    ],
    seekHelp: [
      'Cholera may be responsible',
      'Urgent medical care needed',
    ],
    recommendProducts: ['oral rehydration solution'],
  },

  nausea_adult_q6: {
    id: 'nausea_adult_q6',
    question: 'Do you have pain in the middle or lower right side of your abdomen?',
    yesNext: 'nausea_adult_appendicitis',
    noNext: 'nausea_adult_q7',
  },

  nausea_adult_appendicitis: {
    id: 'nausea_adult_appendicitis',
    question: '',
    diagnosis: 'URGENT: Possible Appendicitis or Bowel Obstruction',
    selfCare: [
      'URGENT: See your doctor or be seen in the emergency room right away',
    ],
    seekHelp: [
      'You may have APPENDICITIS or a BOWEL OBSTRUCTION',
      'If the pain continues to get worse, immediate medical attention needed',
      'An infected appendix could rupture within 24 hours if left unattended',
    ],
  },

  nausea_adult_q7: {
    id: 'nausea_adult_q7',
    question: 'Do you have a headache or stiff neck, and sensitivity to light (that is normal light hurts your eyes)?',
    yesNext: 'nausea_adult_meningitis',
    noNext: 'nausea_adult_q8',
  },

  nausea_adult_meningitis: {
    id: 'nausea_adult_meningitis',
    question: '',
    diagnosis: 'EMERGENCY: Possible Meningitis',
    selfCare: [
      'EMERGENCY: Contact your doctor right away or go to the nearest hospital',
    ],
    seekHelp: [
      'You may have MENINGITIS, a serious infection around the brain',
      'Immediate medical attention required',
      'Delay could result in serious injury or death',
    ],
  },

  nausea_adult_q8: {
    id: 'nausea_adult_q8',
    question: 'Do you have pain in the right upper abdomen that gets worse when you eat greasy or fatty meals?',
    yesNext: 'nausea_adult_gallbladder',
    noNext: 'nausea_adult_q9',
  },

  nausea_adult_gallbladder: {
    id: 'nausea_adult_gallbladder',
    question: '',
    diagnosis: 'Possible Gallstones, Cholecystitis, or Pancreatitis',
    selfCare: [
      'See your doctor if the pain is intense or your fever persists',
      'Avoid fatty and greasy meals',
    ],
    seekHelp: [
      'You may have GALLSTONES or CHOLECYSTITIS, an infection of the gallbladder',
      'This may also be due to PANCREATITIS, inflammation of the pancreas',
      'Often, gallbladder symptoms come and go',
      'You may need medicine or surgery to take care of the problem',
    ],
    recommendProviders: true,
  },

  nausea_adult_q9: {
    id: 'nausea_adult_q9',
    question: 'Do you have stomach pain with a burning sensation that goes away when you eat bland foods and gets worse when you eat spicy foods?',
    yesNext: 'nausea_adult_ulcer',
    noNext: 'nausea_adult_q10',
  },

  nausea_adult_ulcer: {
    id: 'nausea_adult_ulcer',
    question: '',
    diagnosis: 'Possible Ulcers, Heartburn, or Gastritis',
    selfCare: [
      'Use a simple antacid',
      'Avoid spicy foods',
      'Eat smaller meals',
    ],
    seekHelp: [
      'You may have ULCERS or simple HEARTBURN or GASTRITIS',
      'If it takes care of the problem, your irritation was mild',
      'If the pain or burning continue, see your doctor',
    ],
    recommendProducts: ['antacids'],
    recommendProviders: true,
  },

  nausea_adult_q10: {
    id: 'nausea_adult_q10',
    question: 'Have you vomited blood?',
    yesNext: 'nausea_adult_bleeding',
    noNext: 'nausea_adult_q11',
  },

  nausea_adult_bleeding: {
    id: 'nausea_adult_bleeding',
    question: '',
    diagnosis: 'URGENT: Vomiting Blood',
    selfCare: [
      'URGENT: Seek medical help right away',
      'If you are actively vomiting blood, go to the emergency room now!',
    ],
    seekHelp: [
      'You may have a bleeding ULCER',
      'A RUPTURE or TEAR in the lining of the esophagus',
      'Or a severe NOSEBLEED that may need packing',
      'Immediate medical attention required',
    ],
  },

  nausea_adult_q11: {
    id: 'nausea_adult_q11',
    question: 'Did you become sick soon after you ate food that might have gone bad?',
    yesNext: 'nausea_adult_food_poisoning',
    noNext: 'nausea_adult_q12',
  },

  nausea_adult_food_poisoning: {
    id: 'nausea_adult_food_poisoning',
    question: '',
    diagnosis: 'Possible Food Poisoning',
    selfCare: [
      'Most episodes will clear up by themselves in six to 12 hours',
      'Stay hydrated',
      'Rest',
    ],
    seekHelp: [
      'You may have FOOD POISONING caused by a toxin or bacteria from contaminated food',
      'This is likely if someone else who ate the same food also became ill',
      'If you are uncomfortable or if the symptoms are severe, call your doctor',
    ],
    recommendProviders: true,
  },

  nausea_adult_q12: {
    id: 'nausea_adult_q12',
    question: 'Do you have weight loss and nausea, yellowing of the whites of your eyes, unusual taste in your mouth, or very dark urine?',
    yesNext: 'nausea_adult_hepatitis',
    noNext: 'nausea_adult_q13',
  },

  nausea_adult_hepatitis: {
    id: 'nausea_adult_hepatitis',
    question: '',
    diagnosis: 'Possible Hepatitis',
    selfCare: [
      'Make an appointment to see your doctor',
    ],
    seekHelp: [
      'You may have HEPATITIS from a viral illness, a drug or exposure to a chemical',
      'The source of your hepatitis needs to be discovered to help prevent further damage to your liver',
    ],
    recommendProviders: true,
  },

  nausea_adult_q13: {
    id: 'nausea_adult_q13',
    question: 'Are you taking medication?',
    yesNext: 'nausea_adult_medication',
    noNext: 'nausea_adult_q14',
  },

  nausea_adult_medication: {
    id: 'nausea_adult_medication',
    question: '',
    diagnosis: 'Medication Side Effect',
    selfCare: [
      'Discuss this with your doctor',
      'Do not stop medication without medical advice',
    ],
    seekHelp: [
      'Your medicine could be causing the problem',
    ],
    recommendProviders: true,
  },

  nausea_adult_q14: {
    id: 'nausea_adult_q14',
    question: 'Are you a woman who has missed her period or thinks she might be pregnant?',
    yesNext: 'nausea_adult_pregnancy',
    noNext: 'nausea_adult_q15',
  },

  nausea_adult_pregnancy: {
    id: 'nausea_adult_pregnancy',
    question: '',
    diagnosis: 'Possible Pregnancy',
    selfCare: [
      'Use an in-home pregnancy test',
      'If it is positive, confirm it with your doctor',
    ],
    seekHelp: [
      'You may be PREGNANT',
      'Medical confirmation recommended',
    ],
    recommendProviders: true,
  },

  nausea_adult_q15: {
    id: 'nausea_adult_q15',
    question: 'Do you have diabetes and are you vomiting?',
    yesNext: 'nausea_adult_diabetes',
    noNext: 'nausea_adult_q16',
  },

  nausea_adult_diabetes: {
    id: 'nausea_adult_diabetes',
    question: '',
    diagnosis: 'Possible Ketoacidosis',
    selfCare: [
      'Monitor your blood sugar closely',
      'Check your urine for ketones',
      'Do not stop taking your medicine',
    ],
    seekHelp: [
      'You may develop KETOACIDOSIS, even with mild symptoms',
      'See your doctor if symptoms last more than 24 hours or are severe',
    ],
    recommendProviders: true,
  },

  nausea_adult_q16: {
    id: 'nausea_adult_q16',
    question: 'Did you recently hit your head and have a headache, blurred vision, or numbness or tingling in your arms or legs?',
    yesNext: 'nausea_adult_head_injury',
    noNext: 'nausea_adult_doctor',
  },

  nausea_adult_head_injury: {
    id: 'nausea_adult_head_injury',
    question: '',
    diagnosis: 'EMERGENCY: Possible Serious Head Injury',
    selfCare: [
      'EMERGENCY: After calling your doctor, go to the nearest emergency room',
    ],
    seekHelp: [
      'You may have a serious HEAD INJURY',
      'Immediate medical attention required',
    ],
  },

  nausea_adult_doctor: {
    id: 'nausea_adult_doctor',
    question: '',
    diagnosis: 'Nausea/Vomiting - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
      'Stay hydrated',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // CHILD NAUSEA/VOMITING
  nausea_child_q17: {
    id: 'nausea_child_q17',
    question: 'Is the child under 2 years of age and throws up small amounts of formula after a feeding?',
    yesNext: 'nausea_child_spitting',
    noNext: 'nausea_child_q18',
  },

  nausea_child_spitting: {
    id: 'nausea_child_spitting',
    question: '',
    diagnosis: 'Spitting Up or Possible Lactose Intolerance',
    selfCare: [
      'This is probably "SPITTING UP," a common occurrence for infants on formula',
      'The baby may be gulping air or may have taken too much formula',
      'Discuss this with your doctor at the next visit, sooner if it increases',
    ],
    seekHelp: [
      'Less common is a LACTOSE INTOLERANCE or MILK ALLERGY',
      'If spitting up increases, contact doctor',
    ],
    recommendProviders: true,
  },

  nausea_child_q18: {
    id: 'nausea_child_q18',
    question: 'Is the child under 10 weeks of age appearing dehydrated, or forcefully vomiting large amounts of fluid or formula?',
    yesNext: 'nausea_child_pyloric',
    noNext: 'nausea_child_q19',
  },

  nausea_child_pyloric: {
    id: 'nausea_child_pyloric',
    question: '',
    diagnosis: 'Possible Pyloric Stenosis',
    selfCare: [
      'The baby should be seen by your doctor right away',
    ],
    seekHelp: [
      'This type of vomiting may be from a blockage at the end of the stomach called PYLORIC STENOSIS',
      'May require surgery',
      'Immediate medical evaluation needed',
    ],
    recommendProviders: true,
  },

  nausea_child_q19: {
    id: 'nausea_child_q19',
    question: 'Does the child pass loose watery stools (diarrhea)?',
    yesNext: 'nausea_child_viral',
    noNext: 'nausea_child_q20',
  },

  nausea_child_viral: {
    id: 'nausea_child_viral',
    question: '',
    diagnosis: 'Viral Gastroenteritis or Formula Problem',
    selfCare: [
      'Have the child checked by the doctor if there are more than a few episodes',
      'Watch carefully for fever',
      'Make sure the child is drinking fluids',
    ],
    seekHelp: [
      'Vomiting and diarrhea may be from VIRAL GASTROENTERITIS or possibly from a formula problem',
      'Severe cases can lead to dehydration',
    ],
    recommendProviders: true,
  },

  nausea_child_q20: {
    id: 'nausea_child_q20',
    question: 'Is the child under 2 years of age and vomiting continuously for six to 12 hours, or 2 years of age or older and vomiting continuously for 12 to 24 hours?',
    yesNext: 'nausea_child_dehydration',
    noNext: 'nausea_child_q21',
  },

  nausea_child_dehydration: {
    id: 'nausea_child_dehydration',
    question: '',
    diagnosis: 'Risk of Dehydration',
    selfCare: [
      'Contact your doctor right away for instructions',
    ],
    seekHelp: [
      'Your infant or child may be on the verge of DEHYDRATION',
      'Immediate medical guidance needed',
    ],
    recommendProviders: true,
  },

  nausea_child_q21: {
    id: 'nausea_child_q21',
    question: 'Is the child under 2 years old with cranberry-colored diarrhea, vomiting all liquids, and crying uncontrollably?',
    yesNext: 'nausea_child_obstruction',
    noNext: 'nausea_child_doctor',
  },

  nausea_child_obstruction: {
    id: 'nausea_child_obstruction',
    question: '',
    diagnosis: 'Possible Intestinal Obstruction',
    selfCare: [
      'Contact your doctor right away for instructions',
    ],
    seekHelp: [
      'Your child may have an OBSTRUCTION of the intestines',
      'Immediate medical attention needed',
    ],
    recommendProviders: true,
  },

  nausea_child_doctor: {
    id: 'nausea_child_doctor',
    question: '',
    diagnosis: 'Child Nausea/Vomiting - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
      'Keep child hydrated',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // ========================================
  // DIARRHEA AND ELIMINATION PROBLEMS GUIDE (31 Questions)
  // ========================================

  diarrhea_start: {
    id: 'diarrhea_start',
    question: 'Are you or the person a child?',
    yesNext: 'diarrhea_child_q27',
    noNext: 'diarrhea_adult_q2',
  },

  // ADULT DIARRHEA/ELIMINATION
  diarrhea_adult_q2: {
    id: 'diarrhea_adult_q2',
    question: 'Do you have a fever?',
    yesNext: 'diarrhea_adult_q3',
    noNext: 'diarrhea_adult_q7',
  },

  diarrhea_adult_q3: {
    id: 'diarrhea_adult_q3',
    question: 'Do you have cold symptoms, body aches, chills, nausea or vomiting?',
    yesNext: 'diarrhea_adult_viral_gastro',
    noNext: 'diarrhea_adult_q4',
  },

  diarrhea_adult_viral_gastro: {
    id: 'diarrhea_adult_viral_gastro',
    question: '',
    diagnosis: 'Viral Gastroenteritis',
    selfCare: [
      'Treat yourself with simple medicines for cold or flu symptoms or for nausea',
      'Stay hydrated',
      'Rest',
    ],
    seekHelp: [
      'You probably have viral GASTROENTERITIS',
      'Contact your doctor if you have a high fever or your symptoms persist',
    ],
    recommendProducts: ['antidiarrheal medication', 'oral rehydration solution'],
    recommendProviders: true,
  },

  diarrhea_adult_q4: {
    id: 'diarrhea_adult_q4',
    question: 'Do you have severe stomach pain, nausea, vomiting, and loose watery stools?',
    yesNext: 'diarrhea_adult_obstruction',
    noNext: 'diarrhea_adult_q5',
  },

  diarrhea_adult_obstruction: {
    id: 'diarrhea_adult_obstruction',
    question: '',
    diagnosis: 'URGENT: Possible Intestinal Obstruction',
    selfCare: [
      'See your doctor right away or be seen in the nearest emergency room',
    ],
    seekHelp: [
      'This could represent a severe problem such as an INTESTINAL OBSTRUCTION or blockage',
      'Immediate medical attention required',
    ],
  },

  diarrhea_adult_q5: {
    id: 'diarrhea_adult_q5',
    question: 'Does your stool appear gray, white or greasy?',
    yesNext: 'diarrhea_adult_gallbladder_pancreas',
    noNext: 'diarrhea_adult_q6',
  },

  diarrhea_adult_gallbladder_pancreas: {
    id: 'diarrhea_adult_gallbladder_pancreas',
    question: '',
    diagnosis: 'Possible Gallbladder or Pancreas Problem',
    selfCare: [
      'Call your doctor',
    ],
    seekHelp: [
      'GALLBLADDER PROBLEMS or PANCREAS PROBLEMS could cause this change in bowel movements',
    ],
    recommendProviders: true,
  },

  diarrhea_adult_q6: {
    id: 'diarrhea_adult_q6',
    question: 'Do you have vomiting, loose watery stools, severe weakness, or unexplained bleeding or have recently traveled to another country or been in contact with a sick person?',
    yesNext: 'diarrhea_adult_ebola',
    noNext: 'diarrhea_adult_q7',
  },

  diarrhea_adult_ebola: {
    id: 'diarrhea_adult_ebola',
    question: '',
    diagnosis: 'EMERGENCY: Possible Ebola Virus Disease',
    selfCare: [
      'EMERGENCY: Isolate and seek immediate medical care',
    ],
    seekHelp: [
      'Ebola Virus Disease may be responsible',
    ],
  },

  diarrhea_adult_q7: {
    id: 'diarrhea_adult_q7',
    question: 'Did you eat food that might have gone bad or did someone else become sick after eating the same food?',
    yesNext: 'diarrhea_adult_food_poisoning',
    noNext: 'diarrhea_adult_q8',
  },

  diarrhea_adult_food_poisoning: {
    id: 'diarrhea_adult_food_poisoning',
    question: '',
    diagnosis: 'Possible Food Poisoning',
    selfCare: [
      'Most episodes will disappear within six to 12 hours',
      'Stay hydrated',
    ],
    seekHelp: [
      'You may have FOOD POISONING',
      'If symptoms last longer or you are very uncomfortable, call your doctor',
    ],
    recommendProviders: true,
  },

  diarrhea_adult_q8: {
    id: 'diarrhea_adult_q8',
    question: 'Do you have loose, watery, or soft yellow stools with persistent severe stomach cramps, or is your stool watery and mixed with blood?',
    yesNext: 'diarrhea_adult_bacterial',
    noNext: 'diarrhea_adult_q9',
  },

  diarrhea_adult_bacterial: {
    id: 'diarrhea_adult_bacterial',
    question: '',
    diagnosis: 'Possible Bacterial Diarrhea or Parasite',
    selfCare: [
      'Call your doctor',
    ],
    seekHelp: [
      'You may have a form of BACTERIAL DIARRHEA or a parasite (GIARDIA)',
    ],
    recommendProviders: true,
  },

  diarrhea_adult_q9: {
    id: 'diarrhea_adult_q9',
    question: 'Did you travel to another country recently?',
    yesNext: 'diarrhea_adult_travelers',
    noNext: 'diarrhea_adult_q10',
  },

  diarrhea_adult_travelers: {
    id: 'diarrhea_adult_travelers',
    question: '',
    diagnosis: 'Traveler\'s Diarrhea',
    selfCare: [
      'Stay hydrated',
      'Rest',
    ],
    seekHelp: [
      'You may have acquired TRAVELER\'S DIARRHEA caused by contaminated food or drink',
      'If symptoms persist, call your doctor',
    ],
    recommendProducts: ['antidiarrheal medication', 'oral rehydration solution'],
    recommendProviders: true,
  },

  diarrhea_adult_q10: {
    id: 'diarrhea_adult_q10',
    question: 'Are you on any antibiotics or other new medicines?',
    yesNext: 'diarrhea_adult_medication',
    noNext: 'diarrhea_adult_q11',
  },

  diarrhea_adult_medication: {
    id: 'diarrhea_adult_medication',
    question: '',
    diagnosis: 'Medication-Related Diarrhea',
    selfCare: [
      'Call your doctor about the antibiotic or medicine you are taking',
    ],
    seekHelp: [
      'Your diarrhea may be caused by the MEDICINE',
    ],
    recommendProviders: true,
  },

  diarrhea_adult_q11: {
    id: 'diarrhea_adult_q11',
    question: 'Do you have loose, watery stools, gas, bloating, and stomach pain when you eat certain foods?',
    yesNext: 'diarrhea_adult_malabsorption',
    noNext: 'diarrhea_adult_q12',
  },

  diarrhea_adult_malabsorption: {
    id: 'diarrhea_adult_malabsorption',
    question: '',
    diagnosis: 'Possible Malabsorption or Celiac Disease',
    selfCare: [
      'Avoid the offending food',
      'Intolerance of milk and dairy products can be treated with lactase enzyme, available in stores',
      'Discuss the problem with your doctor',
    ],
    seekHelp: [
      'MALABSORPTION, such as CELIAC DISEASE, can cause food-related diarrhea',
    ],
    recommendProducts: ['lactase enzyme'],
    recommendProviders: true,
  },

  diarrhea_adult_q12: {
    id: 'diarrhea_adult_q12',
    question: 'Do you have frequent loose, watery stools mixed with blood or mucus?',
    yesNext: 'diarrhea_adult_inflammatory',
    noNext: 'diarrhea_adult_q13',
  },

  diarrhea_adult_inflammatory: {
    id: 'diarrhea_adult_inflammatory',
    question: '',
    diagnosis: 'Possible Inflammatory Bowel Disease',
    selfCare: [
      'Make an appointment with your doctor',
    ],
    seekHelp: [
      'You may have INFLAMMATORY BOWEL DISEASE',
    ],
    recommendProviders: true,
  },

  diarrhea_adult_q13: {
    id: 'diarrhea_adult_q13',
    question: 'Do you have sudden severe watery stools with vomiting and signs of dehydration?',
    yesNext: 'diarrhea_adult_cholera',
    noNext: 'diarrhea_adult_q14',
  },

  diarrhea_adult_cholera: {
    id: 'diarrhea_adult_cholera',
    question: '',
    diagnosis: 'URGENT: Possible Cholera',
    selfCare: [
      'Start oral rehydration immediately',
      'Seek urgent medical care',
    ],
    seekHelp: [
      'Cholera may be responsible',
    ],
    recommendProducts: ['oral rehydration solution'],
  },

  diarrhea_adult_q14: {
    id: 'diarrhea_adult_q14',
    question: 'Do you have loose, watery stools and hard, dry and difficult-to-pass stools that occur in turn?',
    yesNext: 'diarrhea_adult_ibs',
    noNext: 'diarrhea_adult_q15',
  },

  diarrhea_adult_ibs: {
    id: 'diarrhea_adult_ibs',
    question: '',
    diagnosis: 'Possible Irritable Bowel Syndrome',
    selfCare: [
      'Try a high-fiber diet for a few weeks',
    ],
    seekHelp: [
      'IRRITABLE BOWEL SYNDROME or SPASTIC COLON may be the source of your diarrhea',
      'If you see blood in your bowel movements, call your doctor for an appointment',
    ],
    recommendProducts: ['fiber supplements'],
    recommendProviders: true,
  },

  diarrhea_adult_q15: {
    id: 'diarrhea_adult_q15',
    question: 'Do you have stomach pain after eating foods that are difficult to digest?',
    yesNext: 'diarrhea_adult_diverticulosis',
    noNext: 'diarrhea_adult_q16',
  },

  diarrhea_adult_diverticulosis: {
    id: 'diarrhea_adult_diverticulosis',
    question: '',
    diagnosis: 'Possible Diverticulosis or Diverticulitis',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'You may have a problem of the large bowel such as DIVERTICULOSIS or DIVERTICULITIS',
    ],
    recommendProviders: true,
  },

  diarrhea_adult_q16: {
    id: 'diarrhea_adult_q16',
    question: 'Do you have loose, watery stools after a long period of having hard, dry and difficult-to-pass stools?',
    yesNext: 'diarrhea_adult_impaction',
    noNext: 'diarrhea_adult_q17',
  },

  diarrhea_adult_impaction: {
    id: 'diarrhea_adult_impaction',
    question: '',
    diagnosis: 'Possible Fecal Impaction',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'You may have a FECAL IMPACTION or other blockage',
    ],
    recommendProviders: true,
  },

  diarrhea_adult_q17: {
    id: 'diarrhea_adult_q17',
    question: 'Do you have pain when you pass stool?',
    yesNext: 'diarrhea_adult_q18',
    noNext: 'diarrhea_adult_q21',
  },

  diarrhea_adult_q18: {
    id: 'diarrhea_adult_q18',
    question: 'Do you have intense pain near your anus even when you are not passing stool?',
    yesNext: 'diarrhea_adult_abscess',
    noNext: 'diarrhea_adult_q19',
  },

  diarrhea_adult_abscess: {
    id: 'diarrhea_adult_abscess',
    question: '',
    diagnosis: 'Possible Perirectal Abscess',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'You may have a PERIRECTAL ABSCESS',
    ],
    recommendProviders: true,
  },

  diarrhea_adult_q19: {
    id: 'diarrhea_adult_q19',
    question: 'Does your anus itch and sometimes bleed when you pass stool?',
    yesNext: 'diarrhea_adult_q20',
    noNext: 'diarrhea_adult_q21',
  },

  diarrhea_adult_q20: {
    id: 'diarrhea_adult_q20',
    question: 'Do you have a small, tender lump near your anus?',
    yesNext: 'diarrhea_adult_hemorrhoid_external',
    noNext: 'diarrhea_adult_fissure',
  },

  diarrhea_adult_hemorrhoid_external: {
    id: 'diarrhea_adult_hemorrhoid_external',
    question: '',
    diagnosis: 'External or Thrombosed Hemorrhoid',
    selfCare: [
      'Treat yourself with hemorrhoidal cream or suppositories',
      'Soak the area two or three times a day in warm water',
    ],
    seekHelp: [
      'You probably have an external or thrombosed HEMORRHOID',
      'If there is no improvement in one to two weeks or if the bleeding continues, see your doctor',
    ],
    recommendProducts: ['hemorrhoidal cream', 'hemorrhoidal suppositories'],
    recommendProviders: true,
  },

  diarrhea_adult_fissure: {
    id: 'diarrhea_adult_fissure',
    question: '',
    diagnosis: 'Possible Anal Fissure',
    selfCare: [
      'Treat yourself with hemorrhoidal cream or suppositories',
      'Soak the area two or three times a day in warm water',
    ],
    seekHelp: [
      'You may have an ANAL FISSURE',
      'If there is no improvement in one to two weeks or if the bleeding continues, see your doctor',
    ],
    recommendProducts: ['hemorrhoidal cream', 'hemorrhoidal suppositories'],
    recommendProviders: true,
  },

  diarrhea_adult_q21: {
    id: 'diarrhea_adult_q21',
    question: 'Do you have blood on or mixed in your stool?',
    yesNext: 'diarrhea_adult_rectal_bleeding',
    noNext: 'diarrhea_adult_q22',
  },

  diarrhea_adult_rectal_bleeding: {
    id: 'diarrhea_adult_rectal_bleeding',
    question: '',
    diagnosis: 'Rectal Bleeding - See Doctor',
    selfCare: [
      'A hemorrhoid medicine can help',
      'See your doctor',
    ],
    seekHelp: [
      'The blood may be from simple internal HEMORRHOIDS',
      'But RECTAL CANCER is another possibility, especially if you are over age 40',
    ],
    recommendProducts: ['hemorrhoidal medicine'],
    recommendProviders: true,
  },

  diarrhea_adult_q22: {
    id: 'diarrhea_adult_q22',
    question: 'Do you have a hard, dry and difficult-to-pass stool?',
    yesNext: 'diarrhea_adult_constipation',
    noNext: 'diarrhea_adult_q23',
  },

  diarrhea_adult_constipation: {
    id: 'diarrhea_adult_constipation',
    question: '',
    diagnosis: 'Constipation',
    selfCare: [
      'Increase the fiber in your diet',
      'Use bulk-forming laxatives',
      'Drink lots of fluid',
      'Check to see if any medicine could be causing constipation',
    ],
    seekHelp: [
      'CONSTIPATION can cause these symptoms',
    ],
    recommendProducts: ['bulk-forming laxatives', 'fiber supplements'],
    recommendProviders: true,
  },

  diarrhea_adult_q23: {
    id: 'diarrhea_adult_q23',
    question: 'Does your stool appear gray or whitish?',
    yesNext: 'diarrhea_adult_liver_blockage',
    noNext: 'diarrhea_adult_q24',
  },

  diarrhea_adult_liver_blockage: {
    id: 'diarrhea_adult_liver_blockage',
    question: '',
    diagnosis: 'Possible Gallbladder Blockage or Liver Disease',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'You may have a BLOCKAGE in or near your gallbladder',
      'Or you may have a LIVER DISEASE or INFECTION',
    ],
    recommendProviders: true,
  },

  diarrhea_adult_q24: {
    id: 'diarrhea_adult_q24',
    question: 'Do you have itching around your anus?',
    yesNext: 'diarrhea_adult_anal_itch',
    noNext: 'diarrhea_adult_q25',
  },

  diarrhea_adult_anal_itch: {
    id: 'diarrhea_adult_anal_itch',
    question: '',
    diagnosis: 'Anal Itching',
    selfCare: [
      'Try a hemorrhoid ointment or hydrocortisone cream',
      'If there is no improvement, use white, unscented toilet paper',
    ],
    seekHelp: [
      'Itching can be caused by a YEAST INFECTION, ALLERGY to toilet paper, PINWORMS or HEMORRHOIDS',
      'See your doctor if your symptoms do not improve',
    ],
    recommendProducts: ['hemorrhoid ointment', 'hydrocortisone cream'],
    recommendProviders: true,
  },

  diarrhea_adult_q25: {
    id: 'diarrhea_adult_q25',
    question: 'Do you find it difficult to pass stool when you do not use laxative or enema?',
    yesNext: 'diarrhea_adult_laxative_dependence',
    noNext: 'diarrhea_adult_q26',
  },

  diarrhea_adult_laxative_dependence: {
    id: 'diarrhea_adult_laxative_dependence',
    question: '',
    diagnosis: 'Laxative Dependence',
    selfCare: [
      'It is normal to have bowel movements two to three times weekly',
      'Do not use laxatives just to have a daily bowel movement',
      'Gradually reduce laxative use',
    ],
    seekHelp: [
      'Overuse of laxatives can cause dependence on them',
    ],
    recommendProviders: true,
  },

  diarrhea_adult_q26: {
    id: 'diarrhea_adult_q26',
    question: 'Do you feel that your stool is not completely emptied or that something remains in your anus after passing stool?',
    yesNext: 'diarrhea_adult_prolapse',
    noNext: 'diarrhea_adult_doctor',
  },

  diarrhea_adult_prolapse: {
    id: 'diarrhea_adult_prolapse',
    question: '',
    diagnosis: 'Possible Rectal Prolapse or Prolapsed Hemorrhoid',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'You may have a RECTAL PROLAPSE or a PROLAPSED HEMORRHOID',
    ],
    recommendProviders: true,
  },

  diarrhea_adult_doctor: {
    id: 'diarrhea_adult_doctor',
    question: '',
    diagnosis: 'Elimination Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // CHILD DIARRHEA/ELIMINATION
  diarrhea_child_q27: {
    id: 'diarrhea_child_q27',
    question: 'Does the child have loose, runny, watery, mostly yellow stools all the time?',
    yesNext: 'diarrhea_child_normal_breast',
    noNext: 'diarrhea_child_q28',
  },

  diarrhea_child_normal_breast: {
    id: 'diarrhea_child_normal_breast',
    question: '',
    diagnosis: 'Normal for Breastfed Infants',
    selfCare: [
      'BREAST FEEDING will normally cause this type of bowel movement',
      'Many small infants will also have runny bowel movements until they build up enough bacteria',
      'Do not let your baby drink too many juices, as this may also cause diarrhea',
    ],
    seekHelp: [
      'If concerned about hydration or other symptoms develop',
    ],
    recommendProviders: true,
  },

  diarrhea_child_q28: {
    id: 'diarrhea_child_q28',
    question: 'Does the child have very hard, dry and difficult-to-pass stools?',
    yesNext: 'diarrhea_child_constipation',
    noNext: 'diarrhea_child_q29',
  },

  diarrhea_child_constipation: {
    id: 'diarrhea_child_constipation',
    question: '',
    diagnosis: 'Child Constipation',
    selfCare: [
      'Add fluid to the diet',
      'Push the infant to take more formula or breast milk',
      'Change from a high-iron formula to a low-iron formula',
    ],
    seekHelp: [
      'Hard, pellet-like bowel movements are considered CONSTIPATION',
    ],
    recommendProviders: true,
  },

  diarrhea_child_q29: {
    id: 'diarrhea_child_q29',
    question: 'Does the child have fewer stools than usual?',
    yesNext: 'diarrhea_child_hirschsprung',
    noNext: 'diarrhea_child_q30',
  },

  diarrhea_child_hirschsprung: {
    id: 'diarrhea_child_hirschsprung',
    question: '',
    diagnosis: 'Possible Hirschsprung\'s Disease',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'Weakness in the wall of the large intestine can cause the stool to collect',
      'This is called HIRSCHSPRUNG\'S DISEASE',
    ],
    recommendProviders: true,
  },

  diarrhea_child_q30: {
    id: 'diarrhea_child_q30',
    question: 'Does the child have loose, watery stool, gas and bloating after eating wheat meal or taking more cow milk?',
    yesNext: 'diarrhea_child_intolerance',
    noNext: 'diarrhea_child_q31',
  },

  diarrhea_child_intolerance: {
    id: 'diarrhea_child_intolerance',
    question: '',
    diagnosis: 'Possible Celiac Disease or Lactose Intolerance',
    selfCare: [
      'Eliminate the offending food or foods from the diet',
      'Intolerance of milk and dairy products can be treated with lactose enzyme, available in grocery and drug stores',
    ],
    seekHelp: [
      'The inability to digest wheat (CELIAC DISEASE) or milk (LACTOSE INTOLERANCE) can cause a great deal of discomfort',
    ],
    recommendProducts: ['lactose enzyme'],
    recommendProviders: true,
  },

  diarrhea_child_q31: {
    id: 'diarrhea_child_q31',
    question: 'Does the child have pain when passing stool, or appear to hold back stools to avoid pain?',
    yesNext: 'diarrhea_child_painful',
    noNext: 'diarrhea_child_doctor',
  },

  diarrhea_child_painful: {
    id: 'diarrhea_child_painful',
    question: '',
    diagnosis: 'Hemorrhoid or Anal Fissure Pain',
    selfCare: [
      'Use hemorrhoidal or glycerine suppositories on a regular basis to help heal the problem and reduce or cure the pain',
    ],
    seekHelp: [
      'HEMORRHOID or ANAL FISSURE pain can cause a child to hold his or her bowel movement for many days',
      'See your doctor if the pain is not better in a few days',
    ],
    recommendProducts: ['hemorrhoidal suppositories', 'glycerine suppositories'],
    recommendProviders: true,
  },

  diarrhea_child_doctor: {
    id: 'diarrhea_child_doctor',
    question: '',
    diagnosis: 'Child Elimination Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },
};
