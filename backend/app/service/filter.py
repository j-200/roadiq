import pandas as pd


REQUIRED_COLUMNS = [
    "confidence",
    "track_id",
    "timestamp_seconds",
]


def process_csv(
    input_csv: str,
    output_csv: str,
    confidence_threshold: float = 0.5,
    sample_step: int = 11
):

    df = pd.read_csv(input_csv)

    missing_columns = [
        col for col in REQUIRED_COLUMNS
        if col not in df.columns
    ]

    if missing_columns:
        raise Exception(
            f"Missing columns: {missing_columns}"
        )

    df["confidence"] = pd.to_numeric(
        df["confidence"],
        errors="coerce"
    )

    df = df.dropna(subset=["confidence"])

    # ==========================================
    # CONFIDENCE FILTER
    # ==========================================

    df = df[
        df["confidence"] >= confidence_threshold
    ]

    # ==========================================
    # GROUPING
    # ==========================================

    final_dfs = []

    grouped = df.groupby("track_id")

    for _, group in grouped:

        sampled_group = group.iloc[::sample_step]

        final_dfs.append(sampled_group)

    if not final_dfs:
        raise Exception("No valid rows found")

    final_df = pd.concat(final_dfs)

    final_df = final_df.reset_index(drop=True)

    # ==========================================
    # UNIQUE ID
    # ==========================================

    final_df["u_id"] = range(
        1,
        len(final_df) + 1
    )

    # ==========================================
    # SAVE
    # ==========================================

    final_df.to_csv(
        output_csv,
        index=False
    )

    return {
        "total_rows": len(df),
        "final_rows": len(final_df),
        "output_csv": output_csv
    }