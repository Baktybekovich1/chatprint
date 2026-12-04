from celery import shared_task


@shared_task
def analyze_version(version_id: str) -> None:
    # Placeholder; implemented in Task 4.
    raise NotImplementedError
