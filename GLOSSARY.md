# Healthcare Readmission Intelligence

Domain language for modeling and screening 30-day hospital readmission risk among diabetic inpatient encounters.

## Language

**Patient**:
An individual receiving care across one or more hospital stays.
_Avoid_: User, subject, case

**Encounter**:
A single inpatient hospital admission from intake to discharge.
_Avoid_: Visit, record, row

**Actionable Encounter**:
An encounter eligible for discharge readmission screening—excluding terminal discharges (death or hospice) and stays outside the modeled length-of-stay bounds.
_Avoid_: Valid row, clean sample

**30-Day Readmission Risk Score**:
The model-estimated probability that an actionable encounter will be followed by an unplanned hospital readmission within 30 days of discharge; a screening and ranking signal, not a clinical diagnosis.
_Avoid_: Diagnosis, prediction certainty, patient risk

**Prior Utilization**:
A patient's historical count of inpatient, emergency, and outpatient healthcare encounters prior to the current admission.
_Avoid_: Visit history, usage count

**High Utilizer**:
An encounter whose prior utilization exceeds the cohort's 85th percentile threshold established on the training population.
_Avoid_: Frequent flyer, heavy user
