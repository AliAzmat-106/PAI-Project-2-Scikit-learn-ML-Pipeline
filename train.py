from src.data_split import load_and_split, baseline_score
from src.pipeline import build_pipeline
from src.search import run_search
from src.evaluate_save import evaluate_and_save


def main():

    print("===== CUSTOMER CHURN PREDICTION =====")

    # Step 1: Load, clean and split dataset
    X_train, X_test, y_train, y_test = load_and_split()

    print("\nTraining shape:", X_train.shape)
    print("Testing shape:", X_test.shape)

    # Step 2: Build preprocessing and model Pipeline
    pipe = build_pipeline(X_train)

    # Step 3: Perform hyperparameter tuning
    search = run_search(pipe, X_train, y_train)

    # Step 4: Get best trained Pipeline
    best_model = search.best_estimator_

    # Step 5: Evaluate baseline
    print("\n===== TEST BASELINE =====")
    baseline_score(X_train, X_test, y_train, y_test)

    # Step 6: Evaluate, save and reload best model
    evaluate_and_save(best_model, X_test, y_test)

    print("\n===== TRAINING COMPLETED =====")


if __name__ == "__main__":
    main()
