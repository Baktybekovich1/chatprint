"""Engine errors."""


class ExportError(Exception):
    """Raised when the uploaded file cannot be analyzed; `code` is machine-readable."""

    def __init__(self, code: str):
        super().__init__(code)
        self.code = code
