import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.dummy import DummyClassifier
from sklearn.metrics import accuracy_score, f1_score


def load_and_split(path="data/data.csv"):

    # Load dataset
    df = pd.read_csv(path)

    # Remove unnecessary column
    df = df.drop(columns=["customerID"])

    # Convert TotalCharges to numerical data
    df["TotalCharges"] = pd.to_numeric(
        df["TotalCharges"], errors="coerce"
    )

    # Separate features and target
    X = df.drop(columns=["Churn"])
    y = (df["Churn"] == "Yes").astype(int)

    # Display class balance
    print("Class balance:")
    print(y.value_counts(normalize=True))

    # Split dataset
    return train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42,
        stratify=y
    )


def baseline_score(X_train, X_test, y_train, y_test):

    dummy = DummyClassifier(strategy="most_frequent")

    dummy.fit(X_train, y_train)

    y_pred = dummy.predict(X_test)

    accuracy = accuracy_score(y_test, y_pred)
    f1 = f1_score(y_test, y_pred)

    print("Baseline Accuracy:", accuracy)
    print("Baseline F1 Score:", f1)

    return accuracy


if __name__ == "__main__":

    X_train, X_test, y_train, y_test = load_and_split()

    print("\nTraining features:", X_train.shape)
    print("Testing features:", X_test.shape)

    baseline_score(X_train, X_train, y_train, y_train)