"""
Runs short Python snippets in an isolated subprocess with a hard timeout,
for the Coding Agent's self-check step and the Data Agent's calculations.

SECURITY NOTE: subprocess isolation is a *baseline* safeguard only. For a
production deployment, run this inside a locked-down container/microVM
(e.g. gVisor, Firecracker, Docker with no network + read-only fs + strict
resource limits) rather than a bare subprocess on the host.
"""
import asyncio
import sys
import tempfile

DEFAULT_TIMEOUT_SECONDS = 10


class CodeExecutionError(RuntimeError):
    pass


async def run_python(code: str, timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS) -> str:
    with tempfile.NamedTemporaryFile(mode="w", suffix=".py", delete=False) as tmp:
        tmp.write(code)
        tmp_path = tmp.name

    try:
        process = await asyncio.create_subprocess_exec(
            sys.executable, "-I", tmp_path,  # -I: isolated mode, ignores env/site customizations
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        try:
            stdout, stderr = await asyncio.wait_for(process.communicate(), timeout=timeout_seconds)
        except asyncio.TimeoutError as exc:
            process.kill()
            raise CodeExecutionError(f"Execution timed out after {timeout_seconds}s") from exc

        if process.returncode != 0:
            raise CodeExecutionError(stderr.decode(errors="ignore") or "Unknown execution error")
        return stdout.decode(errors="ignore")
    finally:
        import os

        os.unlink(tmp_path)
