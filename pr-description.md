## Problem

- Manual creation of `config.local.json` is tedious and error-prone for new developers.
- Lack of a standardized, automated way to configure the required Google API key.

## Solution

- Implement `google-api-key.sh` to automate the creation and updating of `config.local.json`.
- Ensure the configuration file is created with restricted permissions (0600).
