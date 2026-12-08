
import random
from pathlib import Path

import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report

# Keep the sample data reproducible
random.seed(42)

# Generate demonstration academic records
records = []

for _ in range(300):
    attendance = random.randint(35, 100)
    marks = random.randint(20, 100)

    # Demonstration labels only.
    # Replace these rules with properly labelled historical data later.
    if attendance < 60 or marks < 40:
        risk = "High"
    elif attendance < 75 or marks < 60:
        risk = "Medium"
    else:
        risk = "Low"

    records.append({
        "attendance_percentage": attendance,
        "average_marks": marks,
        "risk_level": risk
    })

# Convert records into a DataFrame
df = pd.DataFrame(records)

# Separate inputs and target
X = df[["attendance_percentage", "average_marks"]]
y = df["risk_level"]

# Split data into training and testing sets
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# Train the machine-learning model
model = RandomForestClassifier(
    n_estimators=100,
    random_state=42
)

model.fit(X_train, y_train)

# Evaluate the model
predictions = model.predict(X_test)

print("Model training completed!")
print("Accuracy:", accuracy_score(y_test, predictions))
print("\nClassification Report:")
print(classification_report(y_test, predictions))

# Save the trained model
model_path = Path(__file__).parent / "student_risk_model.joblib"
joblib.dump(model, model_path)

print("\nModel saved successfully at:", model_path)
