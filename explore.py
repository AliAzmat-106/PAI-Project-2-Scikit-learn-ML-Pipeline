import pandas as pd

df = pd.read_csv("data/data.csv")

print("Dataset shape:", df.shape)

print("\nFirst 5 rows:")
print(df.head())

print("\nColumn names:")
print(df.columns.tolist())

print("\nDataset information:")
df.info()

print("\nMissing values:")
print(df.isna().sum())

print("\nChurn distribution:")
print(df["Churn"].value_counts())