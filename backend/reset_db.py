import os

DATABASE_FILE = "road_damage.db"

# =========================================================
# DELETE DATABASE
# =========================================================

if os.path.exists(DATABASE_FILE):

    os.remove(DATABASE_FILE)

    print("\n===================================")
    print("Database deleted successfully")
    print("===================================\n")

else:

    print("\n===================================")
    print("Database file not found")
    print("===================================\n")

# =========================================================
# DELETE PYTHON CACHE
# =========================================================

for root, dirs, files in os.walk("."):

    for dir_name in dirs:

        if dir_name == "__pycache__":

            cache_path = os.path.join(
                root,
                dir_name
            )

            try:

                for file in os.listdir(cache_path):

                    os.remove(
                        os.path.join(
                            cache_path,
                            file
                        )
                    )

                os.rmdir(cache_path)

                print(f"Removed: {cache_path}")

            except Exception as e:

                print(f"Error: {e}")

print("\n===================================")
print("Reset Complete")
print("===================================\n")