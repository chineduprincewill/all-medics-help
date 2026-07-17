# General Symptoms Decision Tree - Implementation Summary

## Overview
Comprehensive decision-tree logic for general symptoms category including all branches and emergency pathways.

## Main Categories Covered

### 1. **Hair Loss**
- Patchy hair loss (Alopecia Areata)
- Hair loss with scalp conditions (Seborrhea, Ringworm)
- Gradual hair thinning

### 2. **Headache**
- **Emergency**: Sudden severe headache (worst ever)
- **Serious**: Headache with stiff neck/high fever (Meningitis)
- **Urgent**: Recent head injury (Concussion)
- **Emergency**: Vision changes/weakness (Stroke)
- Sinus headaches
- Migraine headaches
- Tension headaches

### 3. **Fever**
- **Emergency**: High fever (>103°F) with severe symptoms
- **Urgent**: Breathing difficulty/chest pain (Pneumonia, Bronchiolitis)
- Prolonged fever (>3 days)
- Localized infections (Ear, Throat)
- General viral infections

### 4. **Cold and Flu**
- **Emergency**: Difficulty breathing or severe chest pain
- Influenza (Flu)
- Common Cold

### 5. **Rash and Skin Changes**
- **Emergency**: Anaphylaxis (breathing difficulty, swelling)
- **Urgent**: Purple rash that doesn't fade (serious infection)
- Viral rashes (Chickenpox, Fifth Disease, Measles, Scarlet Fever)
- Bacterial infections (Cellulitis)
- Allergic reactions and hives
- Fungal infections (Ringworm)
- Eczema

### 6. **Weight Changes**
- Unexplained weight loss (>10 lbs)
- Rapid weight gain with swelling
- Gradual weight changes

### 7. **Feeding/Appetite Changes**
- Severe appetite loss
- Appetite loss with digestive symptoms
- Gradual appetite changes

## Decision Tree Flow

```
General Symptoms
├── Hair Loss? → Hair Loss Flow
├── Headache? → Headache Flow
│   ├── Sudden/Worst Ever? → EMERGENCY
│   ├── Stiff Neck/Fever? → URGENT
│   ├── Recent Injury? → Concussion Eval
│   ├── Vision/Speech Changes? → EMERGENCY (Stroke)
│   ├── Sinus Pressure? → Sinus Headache
│   ├── Throbbing/Nausea? → Migraine
│   └── Other → Tension Headache
├── Fever? → Fever Flow
│   ├── >103°F + Severe Symptoms? → EMERGENCY
│   ├── Breathing Difficulty? → URGENT
│   ├── >3 Days? → Medical Eval
│   ├── Localized Symptoms? → Specific Infection
│   └── General → Viral Infection
├── Cold/Flu? → Cold/Flu Flow
│   ├── Breathing Problems? → EMERGENCY
│   ├── High Fever + Body Aches? → Influenza
│   └── Mild Symptoms → Common Cold
├── Rash? → Rash Flow
│   ├── Face/Tongue Swelling? → EMERGENCY
│   ├── Fever + Purple Rash? → URGENT
│   ├── Fever + Other Rash? → Viral/Bacterial
│   ├── Itchy/Raised? → Allergic Reaction
│   └── Dry/Scaly → Fungal/Eczema
├── Weight Changes? → Weight Flow
├── Appetite Changes? → Feeding Flow
└── None Match → Suggest Other Categories
```

## Emergency Conditions (Immediate Medical Attention)

1. Sudden severe "worst headache ever"
2. Headache with stiff neck and fever (Meningitis)
3. Vision changes, weakness, speech difficulty (Stroke)
4. High fever (>103°F) with confusion or severe symptoms
5. Difficulty breathing with fever
6. Anaphylaxis (breathing difficulty, face/tongue swelling with rash)
7. Purple rash that doesn't fade when pressed

## Self-Care Recommendations

Each pathway includes:
- Specific home care instructions
- Over-the-counter medication recommendations
- When to seek medical help
- Product recommendations for symptom relief
- Links to healthcare provider search

## Key Features

✓ Comprehensive coverage of all general symptoms
✓ Clear emergency vs. non-emergency pathways
✓ Step-by-step decision points
✓ Medical term tooltips for patient education
✓ Product recommendations for self-care
✓ Provider search integration
✓ Mobile-responsive design with visual enhancements

## File Structure

- **Main Component**: `/src/components/InteractiveSelfDiagnosis.tsx`
- **General Symptoms Flow**: `/src/lib/generalSymptomsFlow.ts`
- **Medical Terms Dictionary**: Integrated in main component

## Visual Design Updates

- Gradient backgrounds for better visual hierarchy
- Color-coded category icons:
  - Orange-Red: General symptoms (fever)
  - Blue-Cyan: Head and neck
  - Red-Pink: Chest/breathing
  - Purple-Indigo: Upper limbs
  - Green-Emerald: Digestive
  - Cyan-Blue: Urinary/genital
  - Yellow-Orange: Back/lower limbs
  - Rose-Pink: Injuries

- Smooth hover animations
- Card-based layout with shadows
- Responsive grid system
- Icon indicators for each category
