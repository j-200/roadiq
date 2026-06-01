import os
import zipfile


def create_zip(
    source_folder: str,
    output_zip: str
):

    with zipfile.ZipFile(
        output_zip,
        "w",
        zipfile.ZIP_STORED
    ) as zipf:

        for root, _, files in os.walk(source_folder):

            for file in files:

                file_path = os.path.join(root, file)

                arcname = os.path.relpath(
                    file_path,
                    source_folder
                )

                zipf.write(file_path, arcname)

    return output_zip