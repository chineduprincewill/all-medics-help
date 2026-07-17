# Head and Neck Problems Decision Tree - Implementation Summary

## Overview
Comprehensive decision-tree logic for head and neck problems including eyes, ears, nose, throat, mouth, teeth, and neck issues with emergency pathways.

## Main Categories Covered

### 1. **Eye Problems**
- **Emergency**: Sudden vision loss, severe eye pain
- **Urgent**: Eye injury, chemical exposure
- Vision changes (blurred, double vision, flashes)
- Eye infections:
  - Bacterial conjunctivitis (pink eye)
  - Viral conjunctivitis
  - Allergic conjunctivitis
- Dry/irritated eyes

### 2. **Ear Problems**
- **Urgent**: Severe ear infection with complications (mastoiditis)
- Middle ear infection (Otitis Media)
- Swimmer's ear (Otitis Externa)
- Sudden hearing loss
- Ear wax buildup
- Ear drainage/perforated eardrum

### 3. **Nose and Sinus Problems**
- **Emergency**: Severe nosebleeds (won't stop after 20 minutes)
- Nose injuries
- Frequent nosebleeds
- Sinus infections (Sinusitis)
- Allergic rhinitis
- Common cold/viral rhinitis
- Loss of smell

### 4. **Mouth, Teeth, and Throat Problems**
- **Emergency**: Severe throat pain with breathing difficulty
- Strep throat
- Viral pharyngitis/tonsillitis
- Sore throat from cold
- Tooth abscess/dental infection
- Tooth sensitivity/cavities
- Mouth sores/canker sores
- Voice problems/hoarseness

### 5. **Neck Problems**
- **Emergency**: Severe neck pain with meningitis symptoms
- Neck injury
- Swollen lymph nodes (reactive vs. persistent)
- Neck muscle strain/pain

### 6. **Face Problems**
- **Emergency**: Sudden facial weakness (stroke/Bell's palsy)
- **Emergency**: Severe allergic reaction with facial swelling
- Facial pain from sinusitis
- TMJ (Temporomandibular Joint) disorder
- Facial swelling

## Decision Tree Flow

```
Head and Neck Problems
├── Eye Problems
│   ├── Sudden Vision Loss/Severe Pain? → EMERGENCY
│   ├── Eye Injury/Chemical? → URGENT
│   ├── Vision Changes? → Medical Eval
│   ├── Red Eye + Discharge?
│   │   ├── Thick Yellow/Green? → Bacterial Conjunctivitis
│   │   └── Clear/Watery? → Viral/Allergic Conjunctivitis
│   └── Dry/Irritated? → Dry Eyes
│
├── Ear Problems
│   ├── Severe Pain + Fever + Swelling? → URGENT
│   ├── Ear Drainage? → Infection with Perforation
│   ├── Recent Cold? → Middle Ear Infection
│   ├── After Swimming? → Swimmer's Ear
│   ├── Sudden Hearing Loss? → Prompt Eval
│   └── Ear Fullness? → Wax Buildup
│
├── Nose/Sinus Problems
│   ├── Severe Nosebleed (>20 min)? → EMERGENCY
│   ├── Nose Injury? → Medical Eval
│   ├── Frequent Nosebleeds? → Evaluation
│   ├── Fever + Facial Pain? → Sinus Infection
│   ├── Sneezing + Itchy? → Allergies
│   ├── Clear Discharge + Cold? → Viral Rhinitis
│   └── Lost Smell? → Monitor/Eval
│
├── Mouth/Throat Problems
│   ├── Severe Throat + Breathing Issues? → EMERGENCY
│   ├── Fever + No Cough? → Possible Strep
│   ├── Fever + Swollen Tonsils? → Viral Infection
│   ├── Sore Throat + Cold? → Viral
│   ├── Severe Tooth Pain + Swelling? → Dental Abscess
│   ├── Tooth Sensitivity? → Cavity/Sensitivity
│   ├── Mouth Sores? → Canker Sores
│   └── Hoarseness? → Voice Rest/Eval
│
├── Neck Problems
│   ├── Severe + Fever + Stiff? → EMERGENCY (Meningitis)
│   ├── Recent Injury? → Urgent Eval
│   ├── Swollen Lymph Nodes?
│   │   ├── Painful + Infection? → Reactive
│   │   └── Persistent/Growing? → Evaluation
│   └── Pain/Stiffness? → Muscle Strain
│
└── Face Problems
    ├── Sudden Facial Weakness? → EMERGENCY (Stroke)
    ├── Swelling + Breathing Issues? → EMERGENCY (Allergy)
    ├── Pain Around Sinuses? → Sinusitis
    ├── Jaw Pain? → TMJ Disorder
    └── General Swelling? → Medical Eval
```

## Emergency Conditions (Immediate Medical Attention)

1. **Eyes**: Sudden vision loss, severe eye pain
2. **Nose**: Severe nosebleed not stopping after 20 minutes
3. **Throat**: Severe throat pain with breathing difficulty or drooling
4. **Neck**: Severe neck pain with fever, headache, stiff neck (meningitis)
5. **Face**: Sudden facial weakness/drooping (stroke/Bell's palsy)
6. **Face**: Facial swelling with breathing/swallowing difficulty (anaphylaxis)

## Urgent Conditions (Same-Day Medical Care)

1. Eye injury or chemical exposure
2. Severe ear infection with complications
3. Nose injury with severe pain/deformity
4. Dental abscess with facial swelling
5. Neck injury
6. Sudden hearing loss

## Self-Care Recommendations by Category

### Eye Care
- Artificial tears for dry eyes
- Warm compresses for bacterial infections
- Cool compresses for allergies
- Good hand hygiene
- Avoid rubbing eyes

### Ear Care
- Pain relievers for ear pain
- Warm compresses
- Keep ears dry
- Avoid inserting objects in ears
- Ear wax softening drops

### Nose/Sinus Care
- Saline rinses
- Humidifiers
- Decongestants
- Warm compresses for sinuses
- Hydration

### Throat/Mouth Care
- Warm salt water gargles
- Throat lozenges
- Pain relievers
- Good oral hygiene
- Soft foods for dental issues

### Neck Care
- Ice then heat for strains
- Pain relievers
- Gentle stretches
- Good posture
- Supportive pillow

## Key Features

✓ Comprehensive coverage of all head and neck problems
✓ Clear emergency vs. urgent vs. routine pathways
✓ Step-by-step decision points for each area
✓ Specific self-care instructions
✓ Product recommendations
✓ When to seek professional help
✓ Integration with provider search

## File Structure

- **Head/Neck Flow**: `/src/lib/headNeckFlow.ts`
- **Main Component**: `/src/components/InteractiveSelfDiagnosis.tsx`
- **Medical Terms**: Integrated in main component

## Common Conditions Covered

### Eyes
- Conjunctivitis (pink eye) - bacterial, viral, allergic
- Dry eye syndrome
- Eye injuries

### Ears
- Otitis media (middle ear infection)
- Otitis externa (swimmer's ear)
- Ear wax impaction
- Hearing loss

### Nose/Sinuses
- Sinusitis (acute and chronic)
- Allergic rhinitis
- Viral rhinitis (common cold)
- Nosebleeds (epistaxis)

### Throat/Mouth
- Strep throat
- Viral pharyngitis
- Tonsillitis
- Dental abscess
- Canker sores
- Laryngitis

### Neck
- Muscle strain
- Lymphadenopathy (swollen lymph nodes)
- Meningitis (emergency)

### Face
- TMJ disorder
- Sinusitis-related facial pain
- Bell's palsy
- Allergic reactions
