# Chest or Breathing Problems Decision Tree - Implementation Summary

## Overview
Comprehensive decision-tree logic for chest and breathing problems with critical emergency detection and life-saving pathways.

## Main Categories Covered

### 1. **Breathing Difficulty**
- **EMERGENCY**: Severe shortness of breath
- Respiratory distress requiring immediate intervention

### 2. **Chest Pain**
- **EMERGENCY**: Severe crushing/squeezing chest pain (possible heart attack)
- Pain with breathing (pleurisy, respiratory infection)
- Musculoskeletal chest wall pain
- Heartburn/GERD (acid reflux)
- Unspecified chest pain requiring evaluation

### 3. **Cough**
- **EMERGENCY**: Coughing up blood (hemoptysis)
- Severe coughing fits
- Chronic cough (>3 weeks)
- Cough with infection (bronchitis, pneumonia)
- Dry cough
- Cough from cold/viral infection

### 4. **Wheezing**
- **EMERGENCY**: Severe wheezing with difficulty breathing
- Asthma flare-up
- New onset wheezing

### 5. **Shortness of Breath**
- **EMERGENCY**: Severe sudden shortness of breath with chest pain
- Exertional shortness of breath
- Shortness of breath at rest
- With leg swelling (possible heart failure)
- Lung-related breathing difficulty

### 6. **Rapid Breathing**
- **EMERGENCY**: Rapid breathing with chest pain, confusion, or bluish discoloration
- Hyperventilation/panic attack
- Rapid breathing from illness

### 7. **Chest Congestion**
- Chest infection (bronchitis, pneumonia)
- Congestion from cold/viral infection

## Decision Tree Flow

```
Chest or Breathing Problems
│
├── Severe Breathing Difficulty? → EMERGENCY (911)
│
├── Chest Pain?
│   ├── Severe/Crushing/Spreading? → EMERGENCY (Heart Attack)
│   ├── Pain with Deep Breath?
│   │   ├── Fever/Cough? → Pleurisy/Infection
│   │   └── Tender/After Activity? → Musculoskeletal
│   ├── Burning/After Eating? → GERD/Heartburn
│   └── Other Pain → Medical Evaluation
│
├── Cough?
│   ├── Coughing Blood? → EMERGENCY
│   ├── Severe Fits? → Medical Eval Today
│   ├── >3 Weeks? → Chronic Cough Eval
│   ├── Fever + Colored Mucus? → Infection (Bronchitis/Pneumonia)
│   ├── Dry/Night Cough? → Dry Cough
│   └── With Cold? → Viral Cough
│
├── Wheezing?
│   ├── Severe/First Time? → EMERGENCY
│   ├── Known Asthma? → Asthma Flare
│   └── New Wheezing? → Medical Eval
│
├── Shortness of Breath?
│   ├── Severe/Sudden + Chest Pain? → EMERGENCY
│   ├── Only with Activity? → Exertional SOB
│   ├── At Rest + Leg Swelling? → Possible Heart Failure
│   └── Other → Lung Evaluation
│
├── Rapid Breathing?
│   ├── + Chest Pain/Confusion/Blue Color? → EMERGENCY
│   ├── With Anxiety/Panic? → Hyperventilation
│   └── Other → Medical Eval
│
└── Chest Congestion?
    ├── Fever + Colored Mucus? → Infection
    └── Clear/Mild? → Viral Congestion
```

## Emergency Conditions (Call 911 Immediately)

### CRITICAL - Life-Threatening:
1. **Severe breathing difficulty** - inability to breathe adequately
2. **Crushing chest pain** - spreading to arm, jaw, or back (heart attack)
3. **Coughing up blood** - hemoptysis
4. **Severe wheezing** with significant breathing difficulty
5. **Sudden severe shortness of breath** with chest pain (pulmonary embolism)
6. **Rapid breathing** with chest pain, confusion, or blue discoloration
7. **Chest pain** with severe shortness of breath

### Warning Signs:
- Chest pain or pressure
- Difficulty breathing or shortness of breath
- Bluish lips or fingernails (cyanosis)
- Severe sweating
- Dizziness or confusion
- Rapid or irregular heartbeat

## Urgent Conditions (Same-Day Medical Care)

1. Severe coughing fits
2. Chest pain with fever and cough (possible pneumonia)
3. New onset wheezing
4. Shortness of breath at rest
5. Asthma not responding to rescue inhaler
6. High fever with respiratory symptoms

## Self-Care Recommendations by Category

### Chest Pain (Musculoskeletal)
- Pain relievers (ibuprofen, acetaminophen)
- Ice first 48 hours, then heat
- Rest affected area
- Gentle stretching

### Chest Pain (GERD/Heartburn)
- Antacids
- Avoid trigger foods
- Elevate head of bed
- Small frequent meals
- No eating before bed

### Cough
- Humidifier
- Honey (adults/children >1 year)
- Throat lozenges
- Expectorant for productive cough
- Cough suppressant for dry cough
- Stay hydrated

### Wheezing (Asthma)
- Use rescue inhaler as prescribed
- Avoid triggers
- Follow asthma action plan
- Monitor peak flow

### Chest Congestion
- Humidifier/steam
- Expectorant
- Hydration
- Rest
- Warm compresses

### Breathing Issues
- Sit upright
- Slow, deep breaths
- Avoid irritants
- Maintain healthy weight

## Product Recommendations

### Pain/Fever Management:
- Acetaminophen (Tylenol)
- Ibuprofen (Advil, Motrin)
- Aspirin (for heart attack if not allergic)

### Respiratory Support:
- Humidifier
- Expectorant (guaifenesin)
- Cough suppressant (dextromethorphan)
- Rescue inhaler (for asthma patients)

### Digestive:
- Antacids
- Acid reducers (H2 blockers, PPIs)

### Comfort Measures:
- Ice packs
- Heating pads
- Throat lozenges
- Honey

## When to Seek Medical Help

### Immediate (911):
- Severe chest pain
- Severe breathing difficulty
- Coughing up blood
- Signs of heart attack
- Severe wheezing

### Urgent (Same Day):
- Severe cough
- High fever with respiratory symptoms
- Chest pain with breathing
- New wheezing
- Shortness of breath at rest

### Soon (Within Days):
- Persistent cough >3 weeks
- Recurring chest pain
- Breathing difficulty with activity
- Frequent asthma symptoms

## Key Features

✓ Life-saving emergency detection for cardiac and respiratory emergencies
✓ Clear differentiation between heart, lung, and musculoskeletal chest pain
✓ Comprehensive cough evaluation pathways
✓ Asthma management guidance
✓ GERD/heartburn recognition
✓ Integration with healthcare provider search
✓ Product recommendations for symptom relief
✓ Medical term tooltips for education

## File Structure

- **Chest/Breathing Flow**: `/src/lib/chestBreathingFlow.ts`
- **Main Component**: `/src/components/InteractiveSelfDiagnosis.tsx`
- **Medical Terms**: Integrated in main component

## Common Conditions Covered

### Cardiac:
- Myocardial infarction (heart attack)
- Angina
- Heart failure

### Respiratory:
- Pneumonia
- Bronchitis
- Asthma
- Pleurisy
- Pulmonary embolism
- Upper respiratory infections

### Musculoskeletal:
- Costochondritis
- Chest wall strain
- Rib injuries

### Digestive:
- GERD (acid reflux)
- Heartburn
- Esophageal issues

### Psychological:
- Panic attacks
- Hyperventilation syndrome
- Anxiety-related breathing

## Safety Features

### Triple-Layer Emergency Detection:
1. **First Question**: Screens for severe breathing difficulty
2. **Chest Pain Screen**: Identifies heart attack symptoms
3. **Specific Symptom Screens**: Blood in cough, severe wheezing, etc.

### Patient Safety Measures:
- Clear instructions to call 911 for emergencies
- Guidance on when to use aspirin
- Instructions to sit upright for breathing issues
- Warnings against self-driving during emergencies
- Appropriate use of rescue inhalers

### Clinical Accuracy:
- Based on evidence-based emergency criteria
- Appropriate triage for different severity levels
- Recognition of high-risk populations
- Time-sensitive treatment guidance
