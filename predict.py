import joblib
import pandas as pd


def predict_customer(customer, path="model.joblib"):

    # Load the saved Pipeline
    model = joblib.load(path)

    # Convert customer dictionary into DataFrame
    X = pd.DataFrame([customer])

    # Generate prediction
    prediction = model.predict(X)[0]

    # Generate churn probability
    probability = model.predict_proba(X)[0][1]

    return int(prediction), float(probability)


if __name__ == "__main__":

    # Example customer information
    customer = {
        "gender": "Female",
        "SeniorCitizen": 0,
        "Partner": "No",
        "Dependents": "No",
        "tenure": 5,
        "PhoneService": "Yes",
        "MultipleLines": "No",
        "InternetService": "Fiber optic",
        "OnlineSecurity": "No",
        "OnlineBackup": "No",
        "DeviceProtection": "No",
        "TechSupport": "No",
        "StreamingTV": "Yes",
        "StreamingMovies": "Yes",
        "Contract": "Month-to-month",
        "PaperlessBilling": "Yes",
        "PaymentMethod": "Electronic check",
        "MonthlyCharges": 95.50,
        "TotalCharges": 477.50
    }

    prediction, probability = predict_customer(customer)

    print("===== CUSTOMER CHURN PREDICTION =====")

    if prediction == 1:
        print("Prediction: Customer will likely churn")
    else:
        print("Prediction: Customer will likely stay")

    print(f"Estimated Churn Probability: {probability:.2%}")