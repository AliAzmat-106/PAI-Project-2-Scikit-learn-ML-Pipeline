import joblib
import numpy as np

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report,
    roc_auc_score
)


def evaluate_and_save(model, X_test, y_test,
                      path="model.joblib"):

    # Generate predictions
    y_pred = model.predict(X_test)

    # Generate churn probabilities
    y_prob = model.predict_proba(X_test)[:, 1]

    # Calculate evaluation metrics
    print("\n===== TEST SET RESULTS =====")

    print("Accuracy:", accuracy_score(y_test, y_pred))
    print("Precision:", precision_score(y_test, y_pred))
    print("Recall:", recall_score(y_test, y_pred))
    print("F1 Score:", f1_score(y_test, y_pred))
    print("ROC-AUC:", roc_auc_score(y_test, y_prob))

    # Confusion matrix
    print("\nConfusion Matrix:")
    print(confusion_matrix(y_test, y_pred))

    # Classification report
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred))

    # Save the trained Pipeline
    joblib.dump(model, path)

    print("\nModel saved successfully:", path)

    # Reload the saved Pipeline
    loaded_model = joblib.load(path)

    # Verify predictions after reloading
    loaded_predictions = loaded_model.predict(X_test)

    same_predictions = np.array_equal(
        y_pred, loaded_predictions
    )

    print("Model reloaded successfully!")
    print("Predictions match:", same_predictions)

    return loaded_model


# Test this module independently
if __name__ == "__main__":

    from src.data_split import load_and_split
    from src.data_split import baseline_score
    from src.pipeline import build_pipeline
    from src.search import run_search

    X_train, X_test, y_train, y_test = load_and_split()

    pipe = build_pipeline(X_train)

    search = run_search(pipe, X_train, y_train)

    best_model = search.best_estimator_

    print("\n===== TEST BASELINE =====")
    baseline_score(X_train, X_test, y_train, y_test)

    evaluate_and_save(best_model, X_test, y_test)
    