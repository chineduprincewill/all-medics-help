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

export const injuriesFlow: Record<string, DiagnosisStep> = {
  // ENTRY POINT
  injuries: {
    id: 'injuries',
    question: 'Do you have wounds such as cuts, scrapes, or punctures that break your skin?',
    yesNext: 'wound_cause_check',
    noNext: 'no_open_wound',
  },

  // Question 1 - NO path
  no_open_wound: {
    id: 'no_open_wound',
    question: 'Did you fall or experience a strong impact causing severe pain, swelling, or inability to move a limb?',
    yesNext: 'fall_impact_injury',
    noNext: 'no_injury_identified',
  },

  fall_impact_injury: {
    id: 'fall_impact_injury',
    question: '',
    diagnosis: 'Possible Fracture, Sprain, or Internal Injury',
    selfCare: [
      'Keep the injured area still',
      'Apply a cold pack to reduce swelling',
      'Avoid putting weight on the injured limb',
    ],
    seekHelp: [
      'Seek medical evaluation as soon as possible',
      'Possible fracture, sprain, or internal injury',
      'Professional assessment needed',
      'X-rays or imaging may be required',
    ],
    recommendProviders: true,
  },

  no_injury_identified: {
    id: 'no_injury_identified',
    question: '',
    diagnosis: 'No Specific Injury Identified',
    selfCare: [
      'Monitor for any symptoms',
      'Practice injury prevention',
      'Maintain safe environment',
    ],
    seekHelp: [
      'Contact your doctor if you develop symptoms',
      'Describe your concern in detail',
      'Seek care for any new or worsening problems',
    ],
    recommendProviders: true,
  },

  // Question 2 - Know cause of wound
  wound_cause_check: {
    id: 'wound_cause_check',
    question: 'Do you know the cause of your wound?',
    yesNext: 'snake_bite_check',
    noNext: 'unknown_wound_cause',
  },

  unknown_wound_cause: {
    id: 'unknown_wound_cause',
    question: '',
    diagnosis: 'Wound of Unknown Cause - Medical Evaluation Needed',
    selfCare: [
      'Clean the wound gently with clean water and mild soap if available',
      'Cover with a clean dry cloth',
      'Watch for signs of infection',
    ],
    seekHelp: [
      'URGENT: See your doctor',
      'Puncture marks may indicate animal or insect bite or sting',
      'Itching, redness, pain, blisters, burns, or bleeding may be caused by heat, sharp objects, toxins, or chemicals',
      'Professional evaluation needed to determine cause and proper treatment',
      'Risk of infection or venom requires medical assessment',
    ],
    recommendProviders: true,
  },

  // Question 3 - Snake bite
  snake_bite_check: {
    id: 'snake_bite_check',
    question: 'Have you been bitten by a snake?',
    yesNext: 'venomous_snake_bite',
    noNext: 'scorpion_sting_check',
  },

  venomous_snake_bite: {
    id: 'venomous_snake_bite',
    question: '',
    diagnosis: 'EMERGENCY: Possible Venomous Snake Bite',
    selfCare: [
      'Keep calm and still to slow the spread of venom',
      'Clean the bite area gently with clean water and mild soap if available',
      'Cover slightly with a clean dry cloth',
      'Use a splint or cloth to limit movement of affected body part',
      'Remove tight items near the bite site to prevent complication from swelling',
      'Keep the affected body part at heart level or slightly lower',
    ],
    seekHelp: [
      'URGENTLY see your doctor or go to the EMERGENCY room right away',
      'This may be a venomous snake bite requiring immediate treatment',
      'Antivenom may be needed',
      'Time is critical for proper treatment',
    ],
    recommendProviders: true,
  },

  // Question 4 - Scorpion sting
  scorpion_sting_check: {
    id: 'scorpion_sting_check',
    question: 'Have you been stung by a scorpion?',
    yesNext: 'scorpion_sting',
    noNext: 'insect_bite_check',
  },

  scorpion_sting: {
    id: 'scorpion_sting',
    question: '',
    diagnosis: 'Scorpion Sting - Immediate Medical Care Required',
    selfCare: [
      'Clean the area with soap and water',
      'Apply a cool compress to reduce pain and swelling',
      'Keep the affected area still',
    ],
    seekHelp: [
      'Seek medical care immediately',
      'Scorpion sting may cause severe pain, numbness, or other symptoms depending on the species',
      'Especially urgent for children',
      'Medical attention needed if symptoms worsen',
    ],
    recommendProviders: true,
  },

  // Question 5 - Insect bite/sting
  insect_bite_check: {
    id: 'insect_bite_check',
    question: 'Have you been stung or bitten by an insect (bee, wasp, ant, spider, etc.)?',
    yesNext: 'insect_bite',
    noNext: 'marine_sting_check',
  },

  insect_bite: {
    id: 'insect_bite',
    question: '',
    diagnosis: 'Insect Bite or Sting',
    selfCare: [
      'Wash the area with soap and water',
      'Remove the stinger if visible',
      'Apply a cold compress to reduce swelling',
      'Take antihistamine for itching if needed',
      'Apply hydrocortisone cream to reduce itching',
    ],
    seekHelp: [
      'Monitor for severe allergic reactions such as difficulty breathing or swelling of the face',
      'Seek emergency care immediately if you have difficulty breathing, throat swelling, dizziness, or rapid pulse',
      'Contact provider if severe pain, extensive swelling, or signs of infection develop',
      'Most insect bites and stings can be managed at home unless allergic reaction occurs',
    ],
    recommendProducts: ['Antihistamine', 'Hydrocortisone cream', 'Ice packs'],
    recommendProviders: true,
  },

  // Question 6 - Marine animal sting
  marine_sting_check: {
    id: 'marine_sting_check',
    question: 'Have you been stung by a fish or other marine animal?',
    yesNext: 'marine_sting',
    noNext: 'gunshot_check',
  },

  marine_sting: {
    id: 'marine_sting',
    question: '',
    diagnosis: 'Marine Animal Sting or Injury',
    selfCare: [
      'Rinse the area with clean water',
      'Remove visible spines carefully if possible',
      'Immerse the area in warm (not hot) water if recommended for marine stings',
    ],
    seekHelp: [
      'Seek medical care',
      'Marine animal stings may cause severe pain, swelling, or skin irritation',
      'Especially important if pain is severe or symptoms worsen',
      'Some marine stings require specific antivenom or treatment',
    ],
    recommendProviders: true,
  },

  // Question 7 - Gunshot wound
  gunshot_check: {
    id: 'gunshot_check',
    question: 'Have you been hit by a bullet?',
    yesNext: 'gunshot_wound',
    noNext: 'sharp_object_check',
  },

  gunshot_wound: {
    id: 'gunshot_wound',
    question: '',
    diagnosis: 'EMERGENCY: GUNSHOT WOUND - Life-Threatening Injury',
    selfCare: [
      'Apply firm pressure with a clean cloth to control bleeding if possible',
      'Do not remove any object stuck in the body',
      'Keep calm, still, and warm',
    ],
    seekHelp: [
      'URGENTLY see your doctor or go to the EMERGENCY room right away',
      'Call 911 immediately',
      'This is a serious and life-threatening injury',
      'Immediate emergency medical care required',
    ],
    recommendProviders: true,
  },

  // Question 8 - Sharp object/tool
  sharp_object_check: {
    id: 'sharp_object_check',
    question: 'Have you been pierced or hit by the sharp part of a tool or object?',
    yesNext: 'sharp_object_injury',
    noNext: 'animal_bite_check',
  },

  sharp_object_injury: {
    id: 'sharp_object_injury',
    question: '',
    diagnosis: 'Needle-Stick, Cut, or Laceration',
    selfCare: [
      'Immediately clean the wound gently with clean water and mild soap',
      'Do not squeeze the wound excessively',
      'Apply pressure to stop bleeding',
      'Cover with a clean, dry dressing',
    ],
    seekHelp: [
      'Seek medical care immediately if bleeding does not stop, the wound is deep, or infection is suspected',
      'Cuts and lacerations can cause bleeding and infection',
      'Tetanus shot may be needed',
      'Deep wounds may require stitches or other closure',
    ],
    recommendProviders: true,
  },

  // Question 9 - Animal or human bite
  animal_bite_check: {
    id: 'animal_bite_check',
    question: 'Have you been bitten by a dog, human, or other animal?',
    yesNext: 'animal_bite',
    noNext: 'crush_injury_check',
  },

  animal_bite: {
    id: 'animal_bite',
    question: '',
    diagnosis: 'Animal or Human Bite - Urgent Medical Attention Required',
    selfCare: [
      'Wash the bite thoroughly with soap and clean running water for at least 15 minutes',
      'Apply gentle pressure if bleeding',
      'Cover with a clean, dry dressing',
    ],
    seekHelp: [
      'URGENTLY see your doctor or go to a health facility right away',
      'Animal or human bite can cause infection and may carry a risk of rabies',
      'Assessment needed for tetanus vaccination',
      'Rabies prevention may be required',
      'Early medical treatment is critical',
    ],
    recommendProviders: true,
  },

  // Question 10 - Crush injury
  crush_injury_check: {
    id: 'crush_injury_check',
    question: 'Has any part of your body been compressed by a heavy object?',
    yesNext: 'crush_injury',
    noNext: 'chemical_exposure_check',
  },

  crush_injury: {
    id: 'crush_injury',
    question: '',
    diagnosis: 'Crush Injury - Urgent Medical Care Needed',
    selfCare: [
      'Remove the person from the crushing force if safe',
      'Keep the injured area still',
      'Apply a cold compress for swelling',
    ],
    seekHelp: [
      'Seek urgent medical care',
      'Crush injury may damage muscles, bones, or internal tissues',
      'Especially important if severe pain, swelling, or numbness occurs',
      'Complications can develop even if injury seems minor initially',
    ],
    recommendProviders: true,
  },

  // Question 11 - Chemical exposure
  chemical_exposure_check: {
    id: 'chemical_exposure_check',
    question: 'Have chemicals, pesticides, or toxic substances touched your skin?',
    yesNext: 'chemical_exposure',
    noNext: 'burn_check',
  },

  chemical_exposure: {
    id: 'chemical_exposure',
    question: '',
    diagnosis: 'Chemical Exposure - Poisoning Through Skin',
    selfCare: [
      'Immediately remove contaminated clothing',
      'Rinse the skin with plenty of clean running water for several minutes',
      'Avoid further contact with the chemical',
    ],
    seekHelp: [
      'Seek medical advice immediately',
      'Chemical exposure can cause serious injury or poisoning',
      'Bring information about the chemical if possible',
      'Do not delay - immediate medical attention needed',
    ],
    recommendProviders: true,
  },

  // Question 12 - Thermal burn
  burn_check: {
    id: 'burn_check',
    question: 'Have you been burned by heat, hot liquids, or fire?',
    yesNext: 'thermal_burn',
    noNext: 'electric_shock_check',
  },

  thermal_burn: {
    id: 'thermal_burn',
    question: '',
    diagnosis: 'Thermal Burn Injury',
    selfCare: [
      'Cool the burn with clean running water for several minutes',
      'Do not apply oils or creams immediately',
      'Cover loosely with a clean cloth or sterile dressing',
    ],
    seekHelp: [
      'Seek medical care for severe burns, large burns, or burns on the face, hands, or genitals',
      'Burn injury may require professional treatment',
      'Risk of infection and scarring',
      'Pain management and wound care important',
    ],
    recommendProducts: ['Sterile dressing', 'Burn gel', 'Pain relievers'],
    recommendProviders: true,
  },

  // Question 13 - Electric shock
  electric_shock_check: {
    id: 'electric_shock_check',
    question: 'Did an electric current from electrical equipment pass through your body?',
    yesNext: 'electric_shock',
    noNext: 'consult_doctor',
  },

  electric_shock: {
    id: 'electric_shock',
    question: '',
    diagnosis: 'EMERGENCY: Electric Shock Injury',
    selfCare: [
      'Turn off the power source if safe to do so',
      'Do not touch the person if still in contact with electricity',
      'Check breathing and consciousness once safe',
    ],
    seekHelp: [
      'Seek emergency medical care immediately',
      'Electric shock injury may affect the heart, nerves, and skin',
      'Even if the person seems well, medical evaluation is essential',
      'Cardiac monitoring may be needed',
      'Internal injuries may not be immediately visible',
    ],
    recommendProviders: true,
  },

  // Final fallback
  consult_doctor: {
    id: 'consult_doctor',
    question: '',
    diagnosis: 'Please Consult Your Doctor',
    selfCare: [
      'Monitor your symptoms',
      'Keep any wounds clean and covered',
      'Watch for signs of infection (redness, warmth, swelling, pus)',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Describe your symptoms and injury in detail',
      'Better to seek evaluation than to delay care',
      'Your healthcare provider can assess and treat your condition',
    ],
    recommendProviders: true,
  },
};
