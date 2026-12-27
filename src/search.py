from sklearn.model_selection import GridSearchCV


def run_search(pipe, X_train, y_train):

    # Define hyperparameter search space
    param_grid = {
        "model__alpha": [100, 10, 1, 0.1],
        "model__class_weight": [None, "balanced"]
    }

    # Create GridSearchCV
    search = GridSearchCV(
        estimator=pipe,
        param_grid=param_grid,
        cv=5,
        scoring="f1",
        n_jobs=-1,
        verbose=1
    )

    # Perform hyperparameter search
    print("\nStarting hyperparameter search...")

    search.fit(X_train, y_train)

    # Display best results
    print("\nBest Parameters:", search.best_params_)
    print("Best CV F1 Score:", search.best_score_)

    return search


# Test GridSearchCV independently
if __name__ == "__main__":

    from src.data_split import load_and_split
    from src.pipeline import build_pipeline

    X_train, X_test, y_train, y_test = load_and_split()

    pipe = build_pipeline(X_train)

    search = run_search(pipe, X_train, y_train)

    print("\nHyperparameter search completed!")

    print("\nTotal combinations:",
          len(search.cv_results_["params"]))

    print("\nResults of all combinations:")

    for params, score in zip(
        search.cv_results_["params"],
        search.cv_results_["mean_test_score"]
    ):
        print(params, "F1:", round(score, 4))
