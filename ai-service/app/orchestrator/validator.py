"""Step 4: cheap structural checks before spending a critique call on obviously-bad output."""


def is_valid_output(output: str) -> tuple[bool, str | None]:
    if not output or not output.strip():
        return False, "Output was empty."
    if len(output.strip()) < 2:
        return False, "Output was too short to be useful."
    return True, None
